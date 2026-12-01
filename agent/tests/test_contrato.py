"""✅ Já passa: o servidor do agente cumpre o contrato com a API, implementado ou não."""
from fastapi.testclient import TestClient

from app.schemas import ChatResponse
from app.server import app

cliente = TestClient(app)


def test_health():
    assert cliente.get("/health").json() == {"ok": True}


def test_invoke_respeita_o_contrato():
    r = cliente.post("/invoke", json={"mensagem": "oi", "historico": []})
    assert r.status_code == 200
    ChatResponse.model_validate(r.json())  # resposta, fontes, rota válidas


def test_invoke_rejeita_corpo_invalido():
    r = cliente.post("/invoke", json={"historico": "não é lista"})
    assert r.status_code == 422
