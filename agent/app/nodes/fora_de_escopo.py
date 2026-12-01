"""Task 6 — recusa curta e educada para assuntos fora do escopo.

Texto fixo, sem LLM: não há o que um ataque de prompt injection manipular aqui
e a resposta é instantânea e sem custo.
"""

RECUSA = (
    "Desculpe, só consigo ajudar com assuntos da Maga's Store. "
    "Posso tirar dúvidas sobre trocas, reclamações e horários de atendimento, "
    "consultar o estoque de peças ou ver o status de um pedido. Como posso ajudar? 🙂"
)


def fora_de_escopo(estado: dict) -> dict:
    return {"resposta": RECUSA, "fontes": [], "rota": "fora_de_escopo"}
