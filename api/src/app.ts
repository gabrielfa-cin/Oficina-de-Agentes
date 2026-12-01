import path from "node:path";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import swaggerUi from "swagger-ui-express";
import { z } from "zod";
import { env, ROOT } from "./config/env.js";
import { gerarOpenApi } from "./docs/openapi.js";
import chatRoutes from "./routes/chat.routes.js";
import estoqueRoutes from "./routes/estoque.routes.js";
import pedidosRoutes from "./routes/pedidos.routes.js";

export function criarApp() {
  const app = express();

  app.use(cors({ origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(",") }));
  app.use(express.json({ limit: "8mb" })); // comporta anexo de ~5 MB em base64

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/estoque", estoqueRoutes);
  app.use("/api/pedidos", pedidosRoutes);
  app.use("/api/chat", chatRoutes);

  const spec = gerarOpenApi();
  app.get("/openapi.json", (_req, res) => {
    res.json(spec);
  });
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));

  // Front end (chat web): arquivos estáticos de frontend/public, na mesma origem da API.
  app.use(express.static(path.join(ROOT, "frontend", "public")));

  app.use((_req, res) => {
    res.status(404).json({ erro: "Rota não encontrada. Veja /docs." });
  });

  const tratarErro: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof z.ZodError) {
      res.status(400).json({ erro: "Requisição inválida.", detalhes: z.flattenError(err) });
      return;
    }
    if (err?.type === "entity.too.large") {
      res.status(413).json({ erro: "Arquivo grande demais (máx. ~5 MB)." });
      return;
    }
    if (err?.type === "entity.parse.failed") {
      res.status(400).json({ erro: "JSON inválido." });
      return;
    }
    console.error(err);
    res.status(500).json({ erro: "Erro interno." });
  };
  app.use(tratarErro);

  return app;
}
