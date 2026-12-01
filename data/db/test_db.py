"""Testes do banco: recria um banco temporário e confere as perguntas de teste.

Rodar (na raiz do repositório):
    python -m unittest data/db/test_db.py -v
Só biblioteca padrão; não precisa de pytest.
"""
import shutil
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))

from init_db import conectar, criar_banco  # noqa: E402
from operacoes import marcar_boleto_pago  # noqa: E402

BOLETO_125 = "23793.38128 60000.000003 00000.000400 1 99990000039990"


class TestBanco(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.db = self.tmp / "teste.db"
        criar_banco(self.db)
        self.conn = conectar(self.db)

    def tearDown(self):
        self.conn.close()
        shutil.rmtree(self.tmp)

    def um(self, sql, params=()):
        return self.conn.execute(sql, params).fetchone()

    # --- volume mínimo pedido no doc
    def test_volume_minimo(self):
        self.assertGreaterEqual(self.um("SELECT COUNT(*) FROM estoque")[0], 30)
        self.assertGreaterEqual(self.um("SELECT COUNT(*) FROM pedidos")[0], 15)

    # --- perguntas de teste
    def test_camisa_diesel_azul_m_simbolo_preto(self):
        r = self.um(
            "SELECT quantidade, preco FROM estoque WHERE produto='camisa' AND marca='Diesel' "
            "AND cor='azul' AND tamanho='M' AND estampa='símbolo preto no peito'"
        )
        self.assertEqual(r, (4, 289.90))

    def test_mesma_camisa_no_g_esgotada(self):
        r = self.um(
            "SELECT quantidade FROM estoque WHERE produto='camisa' AND marca='Diesel' "
            "AND cor='azul' AND tamanho='G' AND estampa='símbolo preto no peito'"
        )
        self.assertEqual(r, (0,))

    def test_pedido_123_pago_nao_entregue(self):
        r = self.um("SELECT status_pagamento, status_entrega FROM pedidos WHERE numero=123")
        self.assertEqual(r, ("pago", "nao_entregue"))

    def test_pedido_125_pendente_com_boleto(self):
        r = self.um("SELECT status_pagamento, boleto_codigo FROM pedidos WHERE numero=125")
        self.assertEqual(r, ("pendente", BOLETO_125))

    def test_busca_sem_diferenciar_maiusculas(self):
        r = self.um(
            "SELECT COUNT(*) FROM estoque WHERE LOWER(marca) LIKE LOWER(?) AND LOWER(cor) LIKE LOWER(?)",
            ("%DIESEL%", "AZUL%"),
        )
        self.assertGreaterEqual(r[0], 3)

    # --- integridade
    def test_totais_batem_com_itens(self):
        divergentes = self.conn.execute(
            "SELECT p.numero FROM pedidos p JOIN itens_pedido i ON i.pedido_numero = p.numero "
            "GROUP BY p.numero, p.valor_total "
            "HAVING ABS(p.valor_total - SUM(i.quantidade * i.preco_unitario)) > 0.001"
        ).fetchall()
        self.assertEqual(divergentes, [])

    def test_todo_pedido_tem_item(self):
        r = self.um(
            "SELECT COUNT(*) FROM pedidos p WHERE NOT EXISTS "
            "(SELECT 1 FROM itens_pedido i WHERE i.pedido_numero = p.numero)"
        )
        self.assertEqual(r[0], 0)

    def test_restricoes(self):
        casos = [
            "UPDATE estoque SET quantidade = -1 WHERE id = 1",
            "UPDATE pedidos SET status_pagamento = 'talvez' WHERE numero = 123",
            "UPDATE pedidos SET status_entrega = 'a_caminho' WHERE numero = 123",
            "UPDATE pedidos SET status_entrega = 'entregue' WHERE numero = 123",  # sem data_entrega
            "UPDATE pedidos SET status_entrega = 'entregue', data_entrega = '2026-11-30' WHERE numero = 126",  # pendente
            "INSERT INTO itens_pedido VALUES (999, 9999, 1, 1, 10.00)",  # pedido inexistente
        ]
        for sql in casos:
            with self.subTest(sql=sql):
                with self.assertRaises(sqlite3.IntegrityError):
                    with self.conn:
                        self.conn.execute(sql)

    # --- extra do boleto
    def test_marcar_boleto_pago(self):
        # aceita a linha digitável sem espaços/pontos
        r = marcar_boleto_pago(self.db, BOLETO_125.replace(" ", "").replace(".", ""), "2026-11-30")
        self.assertEqual(r, {"ok": True, "pedido": 125, "status": "pago", "data_pagamento": "2026-11-30"})
        self.assertEqual(
            self.um("SELECT status_pagamento, data_pagamento FROM pedidos WHERE numero=125"),
            ("pago", "2026-11-30"),
        )
        self.assertEqual(marcar_boleto_pago(self.db, BOLETO_125)["motivo"], "ja_pago")
        self.assertEqual(marcar_boleto_pago(self.db, "0000")["motivo"], "boleto_nao_encontrado")


if __name__ == "__main__":
    unittest.main()
