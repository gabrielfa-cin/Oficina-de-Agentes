"""✅ PRONTO — configuração lida do .env na raiz do repositório."""
import os
from pathlib import Path

from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parents[2]  # agent/app/config.py → raiz do repo
load_dotenv(RAIZ / ".env")


def _caminho(valor: str) -> Path:
    p = Path(valor)
    return p if p.is_absolute() else RAIZ / p


MODEL_PROVIDER = os.getenv("MODEL_PROVIDER", "")
MODEL_NAME = os.getenv("MODEL_NAME", "")
MODEL_API_KEY = os.getenv("MODEL_API_KEY", "")

API_URL = os.getenv("API_URL", "http://localhost:3000").rstrip("/")
AGENT_PORT = int(os.getenv("AGENT_PORT", "8000"))
FAQ_DIR = _caminho(os.getenv("FAQ_DIR", "data/faq"))
