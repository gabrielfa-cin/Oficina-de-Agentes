"""🛠️ ALUNOS — o grafo do agente (LangGraph).

O servidor (app/server.py) chama `responder(req)` a cada mensagem do chat.
Seu trabalho: montar um grafo que recebe a mensagem, decide a rota e devolve um ChatResponse.

Rotas que o roteador deve escolher (os nomes são o contrato com o front e com os testes):
    "faq"             → dúvida de trocas, reclamações ou horários  → RAG na FAQ, citando a fonte
    "pedido_estoque"  → pergunta de estoque ou status de pedido    → tools que chamam a API
    "fora_de_escopo"  → qualquer outra coisa                       → recusa curta e educada
    "humano"          → (extra) cliente mandou foto da peça        → encaminha a um atendente
    "boleto"          → (extra) cliente mandou o PDF do boleto     → marca o pedido como pago

Roteiro sugerido:
    1. Defina o estado em app/state.py.
    2. Escreva o system prompt em app/prompts/system.md.
    3. Implemente o nó roteador (app/nodes/router.py).
    4. Implemente um nó por rota (app/nodes/*.py).
    5. Monte o grafo aqui: StateGraph(Estado), add_node, add_conditional_edges a partir do roteador, compile().
    6. Em responder(): converta o ChatRequest em estado inicial, rode o grafo e converta o estado final em ChatResponse.

Dicas:
    from langgraph.graph import StateGraph, START, END
    from app.llm import modelo          # modelo já configurado pelo .env
    from app.schemas import ChatResponse
"""
from app.schemas import ChatRequest, ChatResponse


def construir_grafo():
    # TODO: montar e compilar o StateGraph
    raise NotImplementedError


def responder(req: ChatRequest) -> ChatResponse:
    # TODO: rodar o grafo e devolver ChatResponse(resposta=..., fontes=[...], rota=...)
    raise NotImplementedError
