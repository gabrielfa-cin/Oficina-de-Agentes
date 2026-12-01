"""(extra) Foto da peça → atendente humano.

O agente NÃO analisa a imagem: só avisa que uma pessoa vai responder.
Também atende quando o cliente pede para falar com uma pessoa.
Texto fixo, sem modelo: nada para um ataque de prompt injection manipular.
"""
from app.state import Estado


def humano(estado: Estado) -> dict:
    anexo = estado.get("anexo")
    if anexo is not None and anexo.tipo == "imagem":
        resposta = (
            "Recebi a sua foto! 📸 Fotos de peças são analisadas pela nossa equipe, "
            "então vou encaminhar para um atendente, que vai te responder por aqui. "
            "Enquanto isso, posso ajudar com trocas, horários, estoque ou status de pedido."
        )
    else:
        resposta = (
            "Certo, vou encaminhar a sua conversa para um atendente da Maga's Store, "
            "que vai te responder por aqui. Enquanto isso, posso ajudar com trocas, "
            "horários, estoque ou status de pedido."
        )
    return {"resposta": resposta, "fontes": [], "rota": "humano"}
