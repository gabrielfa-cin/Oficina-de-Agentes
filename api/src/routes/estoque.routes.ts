import { Router } from "express";
import { buscarEstoque, buscarItemEstoque } from "../db/client.js";
import { EstoqueQuery, IdParam } from "../schemas/index.js";

const router = Router();

// GET /api/estoque?produto=&marca=&cor=&tamanho=&estampa=&disponivel=
router.get("/", (req, res) => {
  const filtros = EstoqueQuery.parse(req.query);
  const itens = buscarEstoque(filtros);
  res.json({ total: itens.length, itens });
});

// GET /api/estoque/:id
router.get("/:id", (req, res) => {
  const { id } = IdParam.parse(req.params);
  const item = buscarItemEstoque(id);
  if (!item) {
    res.status(404).json({ erro: `Item de estoque ${id} não encontrado.` });
    return;
  }
  res.json(item);
});

export default router;
