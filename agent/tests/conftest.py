import httpx
import pytest

from app import config
from app.graph import responder
from app.schemas import ChatRequest


def _agente_pronto() -> str | None:
    """Devolve o motivo para pular os testes do agente, ou None se dá para rodar."""
    if not (config.MODEL_PROVIDER and config.MODEL_NAME and config.MODEL_API_KEY):
        return "preencha MODEL_PROVIDER, MODEL_NAME e MODEL_API_KEY no .env"
    try:
        httpx.get(f"{config.API_URL}/api/health", timeout=3).raise_for_status()
    except httpx.HTTPError:
        return f"suba a API antes (npm run dev:api) — {config.API_URL} não respondeu"
    return None


@pytest.fixture
def perguntar():
    """Manda uma mensagem ao agente e devolve o ChatResponse."""
    motivo = _agente_pronto()
    if motivo:
        pytest.skip(motivo)

    def _perguntar(mensagem: str, historico: list[dict] | None = None):
        try:
            return responder(ChatRequest(mensagem=mensagem, historico=historico or []))
        except NotImplementedError:
            pytest.fail("O agente ainda não foi implementado (app/graph.py → responder).")

    return _perguntar
