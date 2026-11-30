# Maga's Store — base da oficina de agentes

Chatbot web de atendimento de uma loja de roupas fictícia. **Banco, API e front end vêm prontos; o agente é construído na oficina.**

```
Front end  ──HTTP──▶  API Node/Express  ──HTTP──▶  Agente Python (LangGraph)
(chat web)            /api/chat, /api/estoque,     tools = chamadas à API
                      /api/pedidos, /docs
                           │                              │
                           ▼                              ▼
                      SQLite (data/db)              FAQ (data/faq) + modelo
```

| Parte | Pasta | Stack | Estado |
| --- | --- | --- | --- |
| Banco | `data/db/` | SQLite (SQL compatível com PostgreSQL) | ✅ Pronto |
| API | `api/` | Node 22+, Express 5, TypeScript, Zod, Swagger | ✅ Pronta |
| Front end | `frontend/` | A definir | ✅ Pronto (responsável à parte) |
| FAQ | `data/faq/` | Markdown | ✅ Pronta |
| Agente | `agent/` | Python 3.10+, LangGraph, LangChain, FastAPI | 🛠️ Construído na oficina |

As tarefas da oficina estão em [`docs/desafios.md`](docs/desafios.md).

## Pré-requisitos

- Node.js 22.13 ou mais novo
- Python 3.10 ou mais novo
- Git

## Como rodar

```bash
git clone <url-do-repo> && cd magas-store
cp .env.example .env            # preencher MODEL_PROVIDER, MODEL_NAME e MODEL_API_KEY (os mentores passam no dia)

# 1. Banco
npm run db:init                 # cria data/db/magas_store.db

# 2. API  →  http://localhost:3000  ·  Swagger em http://localhost:3000/docs
npm install
npm run dev:api

# 3. Agente  →  http://localhost:8000   (em outro terminal)
cd agent
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -e ".[openai,dev]"  # troque "openai" pelo provedor indicado pelos mentores
uvicorn app.server:app --reload --port 8000

# 4. Front end: ver frontend/README.md
```

Antes do agente ser implementado, o chat responde "o assistente ainda está sendo construído". É o esperado: o sistema inteiro já roda.

## Testes

```bash
npm run db:test                 # banco
npm run test:api                # API (15 testes)
cd agent && pytest              # contrato do agente; os testes do agente (-m agente) ficam pulados até ter chave e implementação
```

## Estrutura

```
magas-store/
├── README.md · .env.example · .gitignore · package.json
├── data/
│   ├── db/          schema.sql, seed.sql, init_db.py, queries_exemplo.sql, operacoes.py, test_db.py
│   └── faq/         trocas.md, reclamacoes.md, horarios.md
├── api/             src/ (rotas, schemas Zod, Swagger, cliente do agente) · tests/
├── agent/
│   ├── app/         ✅ server.py, llm.py, api_client.py, schemas.py, config.py
│   │                🛠️ graph.py, state.py, prompts/, tools/, nodes/, rag/
│   └── tests/       test_contrato.py ✅ · test_rotas.py, test_injection.py 🎯
├── frontend/        chatbot web
└── docs/desafios.md tarefas da oficina
```

## Segurança

- O `.env` nunca vai para o git. A chave do modelo é passada pelos mentores no dia.
- A API abre o banco em modo somente leitura. A única escrita é `POST /api/pedidos/boleto/pagar` (extra do boleto). Ela não tem autenticação, porque o projeto é uma demo local.
- A API não expõe telefone de cliente nem a linha digitável do boleto.
- Todos os dados são fictícios.
