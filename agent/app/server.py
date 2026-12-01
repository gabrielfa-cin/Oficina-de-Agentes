"""✅ PRONTO — expõe o agente para a API em POST /invoke.

Rodar (dentro de agent/, com o venv ativo):
    uvicorn app.server:app --reload --port 8000

Enquanto app/graph.py não estiver implementado, o chat responde uma mensagem
de "ainda não implementado" — assim o sistema inteiro já roda desde o começo.
"""
import logging

from fastapi import FastAPI

from app.graph import responder
from app.schemas import ChatRequest, ChatResponse

log = logging.getLogger("agente")
app = FastAPI(title="Maga's Store — agente")


@app.get("/health")
def health() -> dict:
    return {"ok": True}


@app.post("/invoke", response_model=ChatResponse)
def invoke(req: ChatRequest) -> ChatResponse:
    try:
        return responder(req)
    except NotImplementedError:
        return ChatResponse(
            resposta="Oi! O assistente da Maga's Store ainda está sendo construído. Volte daqui a pouco 🙂",
            fontes=[],
            rota="nao_implementado",
        )
    except Exception:  # erro no seu grafo: aparece no terminal, o cliente recebe uma resposta educada
        log.exception("Erro ao responder")
        return ChatResponse(
            resposta="Desculpe, tive um problema para responder agora. Pode tentar de novo?",
            fontes=[],
            rota="indisponivel",
        )
