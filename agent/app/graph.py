"""O grafo do agente (LangGraph).

    START ──▶ roteador ─┬─ faq ─────────────┐
                        ├─ pedido_estoque ──┤
                        ├─ fora_de_escopo ──┼──▶ END
                        ├─ humano ──────────┤   (foto, ou cliente pede uma pessoa)
                        └─ boleto ──────────┘   (só com PDF anexado; texto nunca chega aqui)

O roteador decide anexo sem modelo (imagem → humano, pdf → boleto) e classifica texto com o modelo.
Se a rota vier inválida, cai em fora_de_escopo, a opção mais segura.
"""
from functools import lru_cache

from langgraph.graph import END, START, StateGraph

from app.schemas import ChatRequest, ChatResponse
from app.state import Estado

ROTAS = ("faq", "pedido_estoque", "fora_de_escopo", "humano", "boleto")


def _com_rota(nome: str, no):
    """Garante que o estado final diga qual nó de fato respondeu."""
    def _no(estado: Estado) -> dict:
        saida = dict(no(estado) or {})
        saida["rota"] = nome
        return saida
    return _no


def _proxima_rota(estado: Estado) -> str:
    rota = str(estado.get("rota") or "").strip().lower()
    return rota if rota in ROTAS else "fora_de_escopo"


@lru_cache(maxsize=1)
def construir_grafo():
    # Imports aqui dentro: se algum nó ainda não existir, o chat responde
    # "ainda está sendo construído" em vez de derrubar o servidor.
    try:
        from app.nodes.boleto import boleto
        from app.nodes.faq_rag import faq_rag
        from app.nodes.fora_de_escopo import fora_de_escopo
        from app.nodes.humano import humano
        from app.nodes.pedido_estoque import pedido_estoque
        from app.nodes.router import roteador
    except ImportError as e:
        raise NotImplementedError(f"Nó ainda não implementado: {e}") from e

    nos = {
        "faq": faq_rag,
        "pedido_estoque": pedido_estoque,
        "fora_de_escopo": fora_de_escopo,
        "humano": humano,
        "boleto": boleto,
    }

    g = StateGraph(Estado)
    g.add_node("roteador", roteador)
    for nome, no in nos.items():
        g.add_node(nome, _com_rota(nome, no))
        g.add_edge(nome, END)
    g.add_edge(START, "roteador")
    g.add_conditional_edges("roteador", _proxima_rota, list(ROTAS))
    return g.compile()


def responder(req: ChatRequest) -> ChatResponse:
    estado_inicial: Estado = {
        "mensagem": req.mensagem,
        "historico": [m.model_dump() for m in req.historico],  # dicts: {"papel", "conteudo"}
        "anexo": req.anexo,                                      # Anexo (pydantic) ou None
    }
    final = construir_grafo().invoke(estado_inicial)
    return ChatResponse(
        resposta=final.get("resposta") or "Desculpe, não consegui responder agora. Pode reformular?",
        fontes=final.get("fontes") or [],
        rota=final.get("rota") or "fora_de_escopo",
    )
