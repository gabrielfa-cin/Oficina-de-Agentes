"""🛠️ ALUNOS — as ferramentas (tools) que o modelo pode chamar.

Cada tool é uma função com @tool. O modelo decide quando usá-la lendo o NOME, a DOCSTRING
e os PARÂMETROS — escreva-os pensando em quem vai ler: o modelo.

As tools NÃO acessam o banco: elas chamam a API da loja, que já está pronta.
Use o cliente pronto:
    from app.api_client import api_get, api_post

Endpoints (detalhes e exemplos em http://localhost:3000/docs):
    GET  /api/estoque?produto=&marca=&cor=&tamanho=&estampa=&disponivel=
    GET  /api/pedidos/{numero}
    POST /api/pedidos/boleto/pagar   {"boleto_codigo": "...", "data_pagamento": "AAAA-MM-DD"}   (extra)

Regras:
    - Só leitura, exceto a tool do boleto (extra).
    - Poucas tools, bem descritas, funcionam melhor que muitas.

Dica:
    from langchain.tools import tool
"""

# TODO: tool para consultar o estoque

# TODO: tool para consultar um pedido pelo número

# TODO (extra): tool para marcar um boleto como pago
