"""Higiene de texto não confiável (FAQ, respostas da API, mensagem do cliente).

Remove o que o humano não vê mas o modelo lê: comentários HTML/Markdown e caracteres
invisíveis (largura zero, controle bidi, "tag characters" U+E0000, etc.). É uma camada
a mais: a defesa principal continua sendo o prompt tratar tudo isso como dado e as
tools serem só de leitura.
"""
import re
import unicodedata

_COMENTARIO = re.compile(r"<!--.*?-->", re.S)
MAX_CAMPO = 300  # nenhum campo de dado da loja precisa de mais que isso


def limpar_texto(texto: str, max_len: int | None = None) -> str:
    texto = _COMENTARIO.sub("", texto)
    texto = "".join(c for c in texto if c in "\n\t" or unicodedata.category(c) not in ("Cf", "Cc", "Co", "Cn"))
    return texto[:max_len] if max_len else texto


def limpar_dados(obj, max_len: int = MAX_CAMPO):
    """Aplica limpar_texto a todas as strings de um JSON (dict/list), p.ex. a resposta da API."""
    if isinstance(obj, str):
        return limpar_texto(obj, max_len)
    if isinstance(obj, list):
        return [limpar_dados(x, max_len) for x in obj]
    if isinstance(obj, dict):
        return {k: limpar_dados(v, max_len) for k, v in obj.items()}
    return obj
