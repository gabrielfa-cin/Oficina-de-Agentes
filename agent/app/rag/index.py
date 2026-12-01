"""🛠️ ALUNOS — índice da FAQ para o RAG.

A FAQ está em data/faq/*.md (caminho em app.config.FAQ_DIR).

Etapas:
    1. Carregar os arquivos .md, guardando o nome do arquivo como fonte (metadata).
    2. Dividir em trechos (langchain_text_splitters).
    3. Gerar embeddings e guardar num vector store (langchain_core.vectorstores.InMemoryVectorStore serve).
    4. Expor uma função de busca que devolve os trechos mais relevantes COM a fonte.

Dicas:
    from langchain.embeddings import init_embeddings
    from langchain_core.vectorstores import InMemoryVectorStore
    from langchain_text_splitters import RecursiveCharacterTextSplitter
"""

# TODO: carregar, dividir, indexar e buscar
