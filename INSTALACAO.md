# Instalação — o que você precisa antes da oficina

Faça isto **antes** da oficina: instalar tudo leva de 15 a 30 minutos, e a oficina tem só 1 hora.

| Programa | Versão mínima | Para quê |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | qualquer recente | copiar o repositório |
| [Node.js](https://nodejs.org/) | **22.13** (recomendado: a versão LTS) | rodar a API |
| [Python](https://www.python.org/downloads/) | **3.10** (recomendado: 3.12 ou 3.13) | rodar o banco e o agente |
| Conta no [GitHub](https://github.com/signup) | — | ter o seu próprio repositório |
| Editor de código (ex.: [VS Code](https://code.visualstudio.com/)) | — | escrever o agente |

## 1. Veja o que você já tem

Abra o terminal (Windows: **PowerShell**; Mac: **Terminal**) e rode:

```bash
git --version
node --version
python --version      # no Mac/Linux, tente também: python3 --version
```

Se os três mostrarem versões iguais ou maiores que as da tabela, pule para o passo 3.

## 2. Instale o que faltar

### Windows

No **PowerShell**, um comando por programa:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Python.Python.3.13 -e
```

Depois, **feche e abra o PowerShell de novo** e repita o passo 1.

Sem `winget`? Baixe os instaladores nos links da tabela. No instalador do Python, **marque a caixa "Add python.exe to PATH"** na primeira tela. É o erro mais comum no Windows.

### Mac

Com o [Homebrew](https://brew.sh/):

```bash
brew install git node python@3.13
```

Sem Homebrew, baixe os instaladores nos links da tabela. No Mac, use `python3` no lugar de `python` fora do ambiente virtual.

### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install -y git python3 python3-venv python3-pip
# Node: o do apt costuma ser antigo. Use o nvm:
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# feche e abra o terminal, depois:
nvm install --lts
```

## 3. Crie e copie o seu repositório

Siga o **Passo 0** do [README](README.md): crie o seu repositório pelo botão **Use this template** e clone o **seu** repositório.

## 4. Confira a máquina

Na pasta do seu repositório:

```bash
python verificar_ambiente.py      # Mac/Linux: python3 verificar_ambiente.py
```

O script confere as versões de Git, Node e Python e se o arquivo `.env` existe, e diz o que falta.

## 5. Instale as dependências do projeto

```bash
# na raiz do repositório
cp .env.example .env              # Windows (PowerShell): copy .env.example .env
npm run db:init                   # cria o banco
npm install                       # bibliotecas da API

# agente
cd agent
python -m venv .venv              # Mac/Linux: python3 -m venv .venv
source .venv/bin/activate         # Windows (PowerShell): .venv\Scripts\Activate.ps1
pip install -e ".[openai,dev]"    # troque "openai" pelo provedor indicado pelos mentores
```

Com o ambiente virtual ativo, o terminal mostra `(.venv)` no começo da linha. Ative o ambiente sempre que abrir um terminal novo para mexer no agente.

Bibliotecas instaladas:

| Parte | Bibliotecas | Onde estão listadas |
| --- | --- | --- |
| API | Express 5, TypeScript, Zod, Swagger | `api/package.json` (instaladas pelo `npm install`) |
| Agente | LangGraph, LangChain, FastAPI, Uvicorn, httpx, pypdf, python-dotenv | `agent/pyproject.toml` (instaladas pelo `pip install`) |
| Banco | nenhuma: o SQLite vem com o Python e com o Node | — |

## 6. Teste se tudo sobe

Em dois terminais:

```bash
# terminal 1, na raiz
npm run dev:api
```

```bash
# terminal 2, em agent/ com o .venv ativo
uvicorn app.server:app --reload --port 8000
```

Abra http://localhost:3000/docs. Se o Swagger da API aparecer, está tudo certo.

## Problemas comuns

| Sintoma | Solução |
| --- | --- |
| `python` não é reconhecido (Windows) | Reinstale o Python marcando "Add python.exe to PATH", ou use `py` no lugar de `python`. |
| `python` abre a Microsoft Store (Windows) | Configurações → Aplicativos → Aliases de execução de aplicativo → desligue "python.exe" e "python3.exe". |
| `Activate.ps1 não pode ser carregado` (Windows) | Rode uma vez: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` e tente de novo. |
| `command not found: python` (Mac) | Use `python3`. Dentro do `.venv` ativo, `python` funciona. |
| `node: bad option: --env-file-if-exists` | Seu Node é antigo. Instale a versão LTS (passo 2). |
| `No module named app` | Rode os comandos do agente **dentro da pasta `agent/`**, com o `.venv` ativo e depois do `pip install -e`. |
| `Banco não encontrado` | Rode `npm run db:init` na raiz do repositório. |
| `EADDRINUSE` / porta em uso | Outro programa usa a porta. Feche o terminal antigo ou troque `API_PORT`/`AGENT_PORT` no `.env`. |
