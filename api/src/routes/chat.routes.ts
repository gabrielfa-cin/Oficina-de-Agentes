import { Router } from "express";
import { ChatRequest } from "../schemas/index.js";
import { invocarAgente } from "../services/agent.client.js";

const router = Router();

// POST /api/chat — o front end só fala com este endpoint. A API valida e repassa ao agente.
router.post("/", async (req, res) => {
  const corpo = ChatRequest.parse(req.body);
  const { status, corpo: resposta } = await invocarAgente(corpo);
  res.status(status).json(resposta);
});

export default router;
