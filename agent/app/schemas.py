"""✅ PRONTO — contrato entre a API e o agente. Não altere: a API e o front dependem dele.

Entrada  (POST /invoke): {mensagem, historico, anexo?}
Saída:                   {resposta, fontes, rota}
"""
from typing import Literal

from pydantic import BaseModel, Field

Rota = Literal["faq", "pedido_estoque", "fora_de_escopo", "humano", "boleto", "nao_implementado", "indisponivel"]


class MensagemHistorico(BaseModel):
    papel: Literal["usuario", "assistente"]
    conteudo: str


class Anexo(BaseModel):
    tipo: Literal["imagem", "pdf"]
    nome: str
    mime: str
    base64: str  # conteúdo do arquivo em base64


class ChatRequest(BaseModel):
    mensagem: str = ""
    historico: list[MensagemHistorico] = Field(default_factory=list)
    anexo: Anexo | None = None


class ChatResponse(BaseModel):
    resposta: str
    fontes: list[str] = Field(default_factory=list)  # ex.: "faq/trocas.md", "api/pedidos/123"
    rota: Rota
