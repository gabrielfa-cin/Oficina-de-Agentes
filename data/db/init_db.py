"""Cria o banco SQLite da Maga's Store a partir de schema.sql + seed.sql.

Uso (na raiz do repositório):
    python data/db/init_db.py                 # cria data/db/magas_store.db
    python data/db/init_db.py --db outro.db   # caminho alternativo

Também respeita a variável de ambiente DB_PATH (a mesma do .env).
Só usa a biblioteca padrão do Python (sqlite3): nada para instalar.
Rodar de novo recria o banco do zero (o schema faz DROP TABLE IF EXISTS).
"""
import argparse
import os
import sqlite3
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
DB_PADRAO = AQUI / "magas_store.db"


def caminho_db(argumento: str | None = None) -> Path:
    """Resolve o caminho do banco: argumento > DB_PATH > padrão.

    Caminhos relativos são resolvidos a partir da raiz do repositório,
    para funcionar igual de qualquer pasta onde o script for chamado.
    """
    valor = argumento or os.getenv("DB_PATH")
    if not valor:
        return DB_PADRAO
    p = Path(valor)
    return p if p.is_absolute() else RAIZ / p


def conectar(db: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(db)
    conn.execute("PRAGMA foreign_keys = ON")  # SQLite vem com FKs desligadas
    return conn


def criar_banco(db: Path) -> None:
    db.parent.mkdir(parents=True, exist_ok=True)
    conn = conectar(db)
    try:
        with conn:
            conn.executescript((AQUI / "schema.sql").read_text(encoding="utf-8"))
            conn.executescript((AQUI / "seed.sql").read_text(encoding="utf-8"))
        # executescript pode reiniciar o PRAGMA; religa e confere a integridade.
        conn.execute("PRAGMA foreign_keys = ON")
        problemas = conn.execute("PRAGMA foreign_key_check").fetchall()
        if problemas:
            raise SystemExit(f"Chaves estrangeiras quebradas no seed: {problemas}")

        n_estoque = conn.execute("SELECT COUNT(*) FROM estoque").fetchone()[0]
        n_pedidos = conn.execute("SELECT COUNT(*) FROM pedidos").fetchone()[0]
        n_itens = conn.execute("SELECT COUNT(*) FROM itens_pedido").fetchone()[0]
    finally:
        conn.close()
    print(f"Banco criado em {db}")
    print(f"  estoque: {n_estoque} itens | pedidos: {n_pedidos} | itens_pedido: {n_itens}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Cria o banco SQLite da Maga's Store.")
    parser.add_argument("--db", help="caminho do arquivo .db (padrão: DB_PATH ou data/db/magas_store.db)")
    args = parser.parse_args()
    criar_banco(caminho_db(args.db))


if __name__ == "__main__":
    main()
