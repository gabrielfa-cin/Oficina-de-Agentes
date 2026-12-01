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
| Front end | `frontend/` | HTML, CSS e JS puros, servidos pela API | ✅ Pronto |
| FAQ | `data/faq/` | Markdown | ✅ Pronta |
| Agente | `agent/` | Python 3.10+, LangGraph, LangChain, FastAPI | 🛠️ Construído na oficina |

Contexto completo do projeto (problema, escopo, formato da oficina, estado atual): [`PROJETO.md`](PROJETO.md). As tarefas da oficina estão em [`docs/desafios.md`](docs/desafios.md).

## Pré-requisitos

- Node.js 22.13 ou mais novo
- Python 3.10 ou mais novo
- Git e uma conta no GitHub

Não tem algum deles? Siga o **[INSTALACAO.md](INSTALACAO.md)**: ele ensina a instalar tudo no Windows, no Mac e no Linux. Depois rode `python verificar_ambiente.py` para conferir.

## Passo 0 — Crie o SEU repositório a partir desta base

Este repositório é só o **modelo** da oficina. Não envie nada para ele: cada participante trabalha num repositório próprio, na sua conta do GitHub. Você não tem permissão de escrita aqui, então um `git push` para este repositório falha.

Escolha **um** dos dois caminhos.

### Caminho A — botão "Use this template" (mais fácil)

1. No topo desta página, clique em **Use this template** → **Create a new repository**.
2. Em *Owner*, escolha a **sua** conta. Dê um nome, por exemplo `PTA-OFICINA-AGENTES`, e escolha público ou privado.
3. Clique em **Create repository**.
4. Clone o **seu** repositório novo:
   ```bash
   git clone https://github.com/<seu-usuario>/PTA-OFICINA-AGENTES.git
   cd PTA-OFICINA-AGENTES
   ```

O repositório novo começa do zero, sem histórico e sem ligação com o original.

### Caminho B — pelo terminal (se o botão não aparecer)

1. No GitHub, crie um repositório **vazio** na sua conta: **New repository**, por exemplo `PTA-OFICINA-AGENTES`, **sem** README, sem `.gitignore` e sem licença.
2. Copie a base e aponte para o **seu** repositório:
   ```bash
   git clone https://github.com/sofiamvab/PTA-OFICINA-AGENTES.git PTA-OFICINA-AGENTES
   cd PTA-OFICINA-AGENTES
   git remote set-url origin https://github.com/<seu-usuario>/PTA-OFICINA-AGENTES.git
   git push -u origin main
   ```
3. Confira se o remoto é o seu:
   ```bash
   git remote -v    # tem que mostrar <seu-usuario>/PTA-OFICINA-AGENTES, não sofiamvab/PTA-OFICINA-AGENTES
   ```

Não use **Fork**: o fork fica ligado a este repositório e facilita mandar alterações para cá por engano.

Daqui em diante, todo `git add`, `git commit` e `git push` vai para o **seu** repositório.

## Como rodar

Dentro da pasta do **seu** repositório:

```bash
cp .env.example .env            # preencher MODEL_PROVIDER, MODEL_NAME e MODEL_API_KEY (os mentores passam no dia)

# 1. Banco
npm run db:init                 # cria data/db/magas_store.db

# 2. API + chat  →  http://localhost:3000  ·  Swagger em http://localhost:3000/docs
npm install
npm run dev:api

# 3. Agente  →  http://localhost:8000   (em outro terminal)
cd agent
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -e ".[openai,dev]"  # troque "openai" pelo provedor indicado pelos mentores
uvicorn app.server:app --reload --port 8000

# 4. Chat: abra http://localhost:3000 (detalhes em frontend/README.md)
```

Antes do agente ser implementado, o chat responde "o assistente ainda está sendo construído". É o esperado: o sistema inteiro já roda.

## Testes

```bash
npm run db:test                 # banco
npm run test:api                # API (16 testes)
cd agent && pytest              # contrato do agente; os testes do agente (-m agente) ficam pulados até ter chave e implementação
```

## Estrutura

```
PTA-OFICINA-AGENTES/
├── README.md · PROJETO.md · INSTALACAO.md · verificar_ambiente.py
├── Maga's Store — contexto.pdf
├── .env.example · .gitignore · package.json
├── data/
│   ├── db/          schema.sql, seed.sql, init_db.py, queries_exemplo.sql, operacoes.py, test_db.py
│   └── faq/         trocas.md, reclamacoes.md, horarios.md
├── api/             src/ (rotas, schemas Zod, Swagger, cliente do agente) · tests/
├── agent/
│   ├── app/         ✅ server.py, llm.py, api_client.py, schemas.py, config.py
│   │                🛠️ graph.py, state.py, prompts/, tools/, nodes/, rag/
│   └── tests/       test_contrato.py ✅ · test_rotas.py, test_injection.py 🎯
├── frontend/        public/ (index.html, styles.css, app.js): chat web servido pela API
└── docs/            desafios.md (tarefas da oficina) · especificacao-banco.md
```

## Segurança

- O `.env` nunca vai para o git. A chave do modelo é passada pelos mentores no dia.
- A API abre o banco em modo somente leitura. A única escrita é `POST /api/pedidos/boleto/pagar` (extra do boleto). Ela não tem autenticação, porque o projeto é uma demo local.
- A API não expõe telefone de cliente nem a linha digitável do boleto.
- Todos os dados são fictícios.
