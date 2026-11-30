import { Router } from "express";
import { buscarPedido, marcarBoletoPago } from "../db/client.js";
import { NumeroPedidoParam, PagarBoletoBody } from "../schemas/index.js";

const router = Router();

// POST /api/pedidos/boleto/pagar — a ÚNICA escrita da API (extra do boleto).
// Declarada antes de "/:numero" para não ser capturada por ela.
router.post("/boleto/pagar", (req, res) => {
  const { boleto_codigo, data_pagamento } = PagarBoletoBody.parse(req.body);
  const hoje = new Date().toISOString().slice(0, 10);
  const r = marcarBoletoPago(boleto_codigo, data_pagamento ?? hoje);
  if (r.ok) {
    res.json(r);
  } else if (r.motivo === "boleto_nao_encontrado") {
    res.status(404).json(r);
  } else {
    res.status(409).json(r); // já pago
  }
});

// GET /api/pedidos/:numero
router.get("/:numero", (req, res) => {
  const { numero } = NumeroPedidoParam.parse(req.params);
  const pedido = buscarPedido(numero);
  if (!pedido) {
    res.status(404).json({ erro: `Pedido ${numero} não encontrado.` });
    return;
  }
  res.json(pedido);
});

export default router;
