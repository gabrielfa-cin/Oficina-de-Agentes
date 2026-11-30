"""Operação de escrita do extra do boleto.

É a ÚNICA escrita prevista no banco. Todo o resto é leitura.

    from data.db.operacoes import marcar_boleto_pago
    marcar_boleto_pago("data/db/magas_store.db", "23793.38128 ...", "2026-11-30")
"""
import re
import sqlite3
from datetime import date
from pathlib import Path


def _normalizar(codigo: str) -> str:
    """Compara linhas digitáveis só pelos dígitos (ignora espaços e pontos)."""
    return re.sub(r"\D", "", codigo or "")


def marcar_boleto_pago(db: str | Path, boleto_codigo: str, data: str | None = None) -> dict:
    """Marca como pago o pedido cujo boleto bate com `boleto_codigo`.

    Retorna um dict com o resultado:
      {"ok": True,  "pedido": 125, "status": "pago", "data_pagamento": "2026-11-30"}
      {"ok": False, "motivo": "boleto_nao_encontrado"}
      {"ok": False, "motivo": "ja_pago", "pedido": 130}
    """
    alvo = _normalizar(boleto_codigo)
    if not alvo:
        return {"ok": False, "motivo": "codigo_vazio"}
    data = data or date.today().isoformat()
    date.fromisoformat(data)  # valida AAAA-MM-DD (levanta ValueError se inválida)

    conn = sqlite3.connect(db)
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        linhas = conn.execute(
            "SELECT numero, status_pagamento, boleto_codigo FROM pedidos WHERE boleto_codigo IS NOT NULL"
        ).fetchall()
        achado = next((l for l in linhas if _normalizar(l[2]) == alvo), None)
        if achado is None:
            return {"ok": False, "motivo": "boleto_nao_encontrado"}
        numero, status, _ = achado
        if status == "pago":
            return {"ok": False, "motivo": "ja_pago", "pedido": numero}
        with conn:
            conn.execute(
                "UPDATE pedidos SET status_pagamento = 'pago', data_pagamento = ? "
                "WHERE numero = ? AND status_pagamento = 'pendente'",
                (data, numero),
            )
        return {"ok": True, "pedido": numero, "status": "pago", "data_pagamento": data}
    finally:
        conn.close()
