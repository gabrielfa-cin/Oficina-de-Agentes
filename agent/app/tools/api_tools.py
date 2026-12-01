"""Task 5 — tools que o modelo pode chamar. Só leitura; sempre via API (nunca o banco).

(A tool do boleto, extra, fica a cargo de quem fizer o nó boleto.)
"""
from langchain.tools import tool

from app.api_client import api_get
from app.seguranca import limpar_dados


@tool
def consultar_estoque(
    produto: str | None = None,
    marca: str | None = None,
    cor: str | None = None,
    tamanho: str | None = None,
    estampa: str | None = None,
) -> dict:
    """Busca peças no estoque da loja e devolve quantidade e preço reais.

    Use para perguntas como "tem camisa azul da Diesel no M?". Todos os filtros são opcionais
    e a busca é parcial, sem diferenciar maiúsculas (ex.: produto="camisa", marca="Diesel",
    cor="azul", tamanho="M", estampa="símbolo preto"). Preencha só o que o cliente disse;
    na dúvida use menos filtros. Cada item vem com `quantidade` (0 = esgotado) e `preco` em reais.
    Se `total` for 0, a loja não tem essa peça cadastrada.
    """
    return limpar_dados(api_get("/api/estoque", {"produto": produto, "marca": marca, "cor": cor,
                                                 "tamanho": tamanho, "estampa": estampa}))


@tool
def consultar_pedido(numero: int) -> dict:
    """Consulta o status de um pedido pelo número (ex.: 123).

    Devolve status_pagamento ("pago" ou "pendente"), status_entrega ("entregue" ou "nao_entregue"),
    datas, valor_total e itens. Se o pedido não existir, devolve `erro`: diga ao cliente que
    não encontrou o pedido e peça para conferir o número; nunca invente um status.
    """
    r = api_get(f"/api/pedidos/{int(numero)}")
    r.pop("cliente_nome", None)  # dado pessoal: o modelo não precisa dele
    return limpar_dados(r)


TOOLS = [consultar_estoque, consultar_pedido]
