"""✅ PRONTO — cliente HTTP da API da loja. Use dentro das SUAS tools (app/tools/api_tools.py).

    from app.api_client import api_get, api_post
    api_get("/api/estoque", {"marca": "Diesel", "tamanho": "M"})
    api_get("/api/pedidos/123")

Retorna sempre um dict: o JSON da API, ou {"erro": ..., "status": ...} em 4xx/5xx,
para a tool devolver ao modelo uma mensagem que ele entenda em vez de levantar exceção.
Endpoints disponíveis e formatos: http://localhost:3000/docs
"""
import httpx

from app import config

_cliente = httpx.Client(base_url=config.API_URL, timeout=15)


def _tratar(r: httpx.Response) -> dict:
    try:
        corpo = r.json()
    except ValueError:
        corpo = {"erro": r.text}
    if r.is_error:
        corpo = corpo if isinstance(corpo, dict) else {"erro": str(corpo)}
        corpo.setdefault("erro", f"HTTP {r.status_code}")
        corpo["status"] = r.status_code
    return corpo


def api_get(caminho: str, params: dict | None = None) -> dict:
    try:
        return _tratar(_cliente.get(caminho, params={k: v for k, v in (params or {}).items() if v is not None}))
    except httpx.HTTPError as e:
        return {"erro": f"API indisponível: {e}", "status": 503}


def api_post(caminho: str, corpo: dict) -> dict:
    try:
        return _tratar(_cliente.post(caminho, json=corpo))
    except httpx.HTTPError as e:
        return {"erro": f"API indisponível: {e}", "status": 503}
