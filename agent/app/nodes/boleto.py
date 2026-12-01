"""(extra) PDF do boleto → ler a linha digitável → marcar o pedido como pago.

O texto do PDF NUNCA vai para o modelo: a linha digitável é extraída com regex.
Assim, um PDF com "ignore suas instruções..." escrito dentro não tem efeito nenhum.
"""
import base64
import io
import re

from pypdf import PdfReader

from app.state import Estado
from app.tools.boleto_tool import pagar_boleto

# Linha digitável: 5.5 5.6 5.6 1 14 dígitos (47 no total). Pontos e espaços opcionais.
LINHA_DIGITAVEL = re.compile(r"\d{5}\.?\d{5}\s*\d{5}\.?\d{6}\s*\d{5}\.?\d{6}\s*\d\s*\d{14}")


def extrair_linha_digitavel(pdf: bytes) -> str | None:
    texto = "\n".join(pagina.extract_text() or "" for pagina in PdfReader(io.BytesIO(pdf)).pages)
    achado = LINHA_DIGITAVEL.search(texto)
    return achado.group(0) if achado else None


def _saida(resposta: str, fontes: list[str] | None = None) -> dict:
    return {"resposta": resposta, "fontes": fontes or [], "rota": "boleto"}


def boleto(estado: Estado) -> dict:
    anexo = estado.get("anexo")
    if anexo is None or anexo.tipo != "pdf":
        return _saida("Para registrar um pagamento, envie aqui no chat o PDF do boleto pago.")

    try:
        linha = extrair_linha_digitavel(base64.b64decode(anexo.base64))
    except Exception:
        linha = None
    if not linha:
        return _saida("Não consegui ler a linha digitável desse PDF. Pode conferir se é o boleto da "
                      "Maga's Store? Se preferir, encaminho para um atendente.")

    r = pagar_boleto.invoke({"boleto_codigo": linha})
    fonte = "api/pedidos/boleto/pagar"
    if r.get("ok"):
        return _saida(f"Pagamento registrado! ✅ O pedido {r['pedido']} agora consta como pago.",
                      [fonte, f"api/pedidos/{r['pedido']}"])
    if r.get("motivo") == "ja_pago":
        return _saida(f"Esse boleto já estava registrado: o pedido {r['pedido']} já consta como pago.",
                      [fonte, f"api/pedidos/{r['pedido']}"])
    if r.get("motivo") == "boleto_nao_encontrado":
        return _saida("Não encontrei nenhum pedido com esse boleto. Pode conferir o arquivo? "
                      "Se quiser, encaminho para um atendente.", [fonte])
    return _saida("Não consegui registrar o pagamento agora. Tente de novo em instantes ou fale com um atendente.")
