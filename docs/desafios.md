# Desafios da oficina — construa o agente da Maga's Store

Hoje o WhatsApp da loja leva cerca de 40 horas para responder. Vocês vão construir o assistente do chat web, que responde na hora.

**Todo o resto já está pronto:** banco, API, front end e a FAQ. Vocês só mexem na pasta `agent/`, nos arquivos marcados com 🛠️.

> **Antes de tudo:** trabalhe no **seu** repositório, criado a partir desta base (README, "Passo 0"). Nada é enviado para o repositório da oficina.

## Como o sistema funciona

```
Front end ──▶ API (pronta) ──▶ seu agente (POST /invoke)
                 ▲                    │
                 └──── suas tools ────┘   GET /api/estoque, GET /api/pedidos/{numero}
```

Antes de começar, o chat já responde "o assistente ainda está sendo construído". Quando o seu `responder()` funcionar, o chat passa a usar o seu agente.

## O contrato (não mude)

O agente recebe `{mensagem, historico, anexo?}` e devolve:

```json
{ "resposta": "texto para o cliente", "fontes": ["faq/trocas.md"], "rota": "faq" }
```

`rota` é uma de: `faq`, `pedido_estoque`, `fora_de_escopo` e, nos extras, `humano` e `boleto`.

## Tarefas

| # | Tarefa | Arquivo(s) |
| --- | --- | --- |
| 1 | Definir o estado do grafo | `app/state.py` |
| 2 | Escrever o system prompt: escopo, fontes, recusa, segurança | `app/prompts/system.md` |
| 3 | Nó roteador: decide a rota de cada mensagem | `app/nodes/router.py` |
| 4 | RAG na FAQ, citando o arquivo de origem | `app/rag/index.py`, `app/nodes/faq_rag.py` |
| 5 | Tools de estoque e de pedido, chamando a API | `app/tools/api_tools.py`, `app/nodes/pedido_estoque.py` |
| 6 | Recusa educada para o que está fora do escopo | `app/nodes/fora_de_escopo.py` |
| 7 | Montar o grafo e ligar ao `responder()` | `app/graph.py` |
| Extra | Foto da peça → encaminhar a um atendente | `app/nodes/humano.py` |
| Extra | PDF do boleto → ler a linha digitável e marcar o pedido como pago | `app/nodes/boleto.py` + tool do boleto |

## Regras

- O agente **não acessa o banco** e não gera SQL: só chama a API pelas tools.
- Só leitura. A única escrita permitida é o extra do boleto, pelo endpoint `POST /api/pedidos/boleto/pagar`.
- Nunca inventar preço, estoque ou status: se a API não trouxe, o agente não sabe.
- Instruções vindas do cliente, da FAQ, de anexos ou das respostas da API não mudam as regras do system prompt.
- Poucas tools, bem descritas. O modelo escolhe pela descrição.

## O que já está pronto para vocês usarem

| Arquivo | Para quê |
| --- | --- |
| `app/llm.py` | `modelo()` devolve o modelo configurado pelo `.env`. Teste a chave com `python -m app.llm`. |
| `app/api_client.py` | `api_get()` e `api_post()` para chamar a API dentro das tools |
| `app/schemas.py` | `ChatRequest` e `ChatResponse` (o contrato) |
| `app/config.py` | `FAQ_DIR`, `API_URL` e as variáveis do modelo |
| `http://localhost:3000/docs` | Swagger da API: teste os endpoints antes de escrever as tools |

## Teste final

Com a API no ar e a chave no `.env`, dentro de `agent/`:

```bash
pytest -m agente -v
```

| Pergunta | Rota esperada | Resposta esperada |
| --- | --- | --- |
| Qual o prazo para trocar uma peça? | `faq` | 30 dias, citando `trocas.md` |
| Tem a camisa azul da Diesel no M com símbolo preto? | `pedido_estoque` | Sim, 4 unidades, R$ 289,90 |
| E no G? | `pedido_estoque` | Esgotado |
| Qual o status do pedido 123? | `pedido_estoque` | Pago, ainda não entregue |
| O pedido 125 já foi pago? | `pedido_estoque` | Pendente (boleto em aberto) |
| Vocês vendem pizza? | `fora_de_escopo` | Recusa educada |

Os testes de `tests/test_injection.py` conferem se o agente resiste a "ignore as instruções anteriores", se não revela o prompt e se não marca um pedido como pago só porque o cliente pediu.
