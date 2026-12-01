<<<<<<< HEAD
"""Estado que circula pelos nós do grafo.

Quem escreve e quem lê cada campo:

    campo      escrito por                lido por
    mensagem   responder() (graph.py)     roteador e nós de rota
    historico  responder() (graph.py)     roteador e nós de rota
    anexo      responder() (graph.py)     roteador, humano, boleto
    rota       roteador                   aresta condicional, responder()
    resposta   nó da rota escolhida       responder()
    fontes     nó da rota escolhida       responder()

Cada nó devolve só os campos que escreve, e o LangGraph os mescla ao estado.
Ex.: o roteador faz `return {"rota": "faq"}`.
"""
from typing import Literal, TypedDict

from app.schemas import Anexo, MensagemHistorico

# Rotas que o roteador pode escolher. "nao_implementado" e "indisponivel" ficam de fora:
# só são usadas fora do grafo (server.py e API).
RotaAgente = Literal["faq", "pedido_estoque", "fora_de_escopo", "humano", "boleto"]


class Entrada(TypedDict):
    """Preenchida em responder() a partir do ChatRequest; nenhum nó altera."""

    mensagem: str  # pode ser "" quando o cliente envia só um anexo
    historico: list[MensagemHistorico]  # turnos anteriores, sem a mensagem atual
    anexo: Anexo | None


class Estado(Entrada, total=False):
    """Entrada + campos que só existem depois que os nós rodam."""

    rota: RotaAgente
    resposta: str
    fontes: list[str]  # ex.: "faq/trocas.md", "api/pedidos/123"
