import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Cada execução usa um banco novo e temporário (o pagamento de boleto escreve no banco).
const tmp = mkdtempSync(path.join(tmpdir(), "magas-"));
const dbPath = path.join(tmp, "teste.db");
const raiz = path.resolve(import.meta.dirname, "../..");
const python = process.platform === "win32" ? "python" : "python3";

let app: import("express").Express;
let agenteFalso: Server;
let ultimoCorpoRecebido: unknown;

beforeAll(async () => {
  execFileSync(python, [path.join(raiz, "data/db/init_db.py"), "--db", dbPath], { stdio: "ignore" });

  // Agente falso que cumpre o contrato, para testar o repasse do /api/chat.
  agenteFalso = createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => (corpo += c));
    req.on("end", () => {
      ultimoCorpoRecebido = JSON.parse(corpo);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ resposta: "ok do agente", fontes: ["faq/horarios.md"], rota: "faq" }));
    });
  });
  await new Promise<void>((r) => agenteFalso.listen(0, r));

  process.env.DB_PATH = dbPath;
  process.env.AGENT_URL = `http://127.0.0.1:${(agenteFalso.address() as AddressInfo).port}`;
  const { criarApp } = await import("../src/app.js");
  app = criarApp();
});

afterAll(async () => {
  const { fecharConexoes } = await import("../src/db/client.js");
  fecharConexoes();
  agenteFalso.close();
  rmSync(tmp, { recursive: true, force: true });
});

describe("sistema", () => {
  it("GET /api/health", async () => {
    const r = await request(app).get("/api/health");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
  });

  it("GET / serve o chat web (front end)", async () => {
    const r = await request(app).get("/");
    expect(r.status).toBe(200);
    expect(r.headers["content-type"]).toMatch(/html/);
    expect(r.text).toContain("Maga's Store");
    const js = await request(app).get("/app.js");
    expect(js.status).toBe(200);
    expect(js.text).toContain("/api/chat");
  });

  it("GET /openapi.json lista as rotas", async () => {
    const r = await request(app).get("/openapi.json");
    expect(Object.keys(r.body.paths)).toEqual(
      expect.arrayContaining(["/api/estoque", "/api/pedidos/{numero}", "/api/chat", "/api/pedidos/boleto/pagar"]),
    );
  });
});

describe("perguntas de teste", () => {
  it("camisa azul da Diesel no M com símbolo preto: 4 unidades, R$ 289,90", async () => {
    const r = await request(app)
      .get("/api/estoque")
      .query({ produto: "camisa", marca: "diesel", cor: "Azul", tamanho: "m", estampa: "símbolo preto" });
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(1);
    expect(r.body.itens[0]).toMatchObject({ id: 1, quantidade: 4, preco: 289.9, disponivel: true });
  });

  it("a mesma camisa no G está esgotada", async () => {
    const r = await request(app)
      .get("/api/estoque")
      .query({ produto: "camisa", marca: "Diesel", cor: "azul", tamanho: "G", estampa: "símbolo preto" });
    expect(r.body.itens[0]).toMatchObject({ id: 2, quantidade: 0, disponivel: false });
  });

  it("pedido 123: pago, ainda não entregue", async () => {
    const r = await request(app).get("/api/pedidos/123");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status_pagamento: "pago", status_entrega: "nao_entregue", valor_total: 289.9 });
    expect(r.body.itens).toHaveLength(1);
    expect(r.body).not.toHaveProperty("cliente_telefone");
  });

  it("pedido 125: pendente, boleto em aberto", async () => {
    const r = await request(app).get("/api/pedidos/125");
    expect(r.body).toMatchObject({ status_pagamento: "pendente", boleto_em_aberto: true });
  });
});

describe("estoque e pedidos", () => {
  it("cor 'preta' também acha 'preto'", async () => {
    const r = await request(app).get("/api/estoque").query({ produto: "moletom", cor: "preta" });
    expect(r.body.itens.map((i: { cor: string }) => i.cor)).toContain("preto");
  });

  it("disponivel=true filtra esgotados", async () => {
    const r = await request(app).get("/api/estoque").query({ disponivel: "true" });
    expect(r.body.itens.every((i: { quantidade: number }) => i.quantidade > 0)).toBe(true);
  });

  it("filtro inválido → 400", async () => {
    const r = await request(app).get("/api/estoque").query({ disponivel: "talvez" });
    expect(r.status).toBe(400);
  });

  it("pedido inexistente → 404; número inválido → 400", async () => {
    expect((await request(app).get("/api/pedidos/999")).status).toBe(404);
    expect((await request(app).get("/api/pedidos/abc")).status).toBe(400);
  });

  it("texto malicioso na busca não quebra nada (consultas parametrizadas)", async () => {
    const r = await request(app).get("/api/estoque").query({ marca: "x'; DROP TABLE estoque; --" });
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(0);
    expect((await request(app).get("/api/estoque")).body.total).toBeGreaterThan(0);
  });
});

describe("boleto (única escrita)", () => {
  const boleto = "23793.38128 60000.000003 00000.000400 1 99990000039990";

  it("marca o pedido 125 como pago e não paga duas vezes", async () => {
    const r = await request(app)
      .post("/api/pedidos/boleto/pagar")
      .send({ boleto_codigo: boleto.replace(/\D/g, ""), data_pagamento: "2026-11-30" });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, pedido: 125, status: "pago", data_pagamento: "2026-11-30" });

    const p = await request(app).get("/api/pedidos/125");
    expect(p.body).toMatchObject({ status_pagamento: "pago", boleto_em_aberto: false });

    const de_novo = await request(app).post("/api/pedidos/boleto/pagar").send({ boleto_codigo: boleto });
    expect(de_novo.status).toBe(409);
  });

  it("boleto desconhecido → 404", async () => {
    const r = await request(app).post("/api/pedidos/boleto/pagar").send({ boleto_codigo: "1234567890123" });
    expect(r.status).toBe(404);
  });
});

describe("chat", () => {
  it("valida e repassa ao agente", async () => {
    const r = await request(app)
      .post("/api/chat")
      .send({ mensagem: "Qual o horário de sábado?", historico: [{ papel: "usuario", conteudo: "oi" }] });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ resposta: "ok do agente", fontes: ["faq/horarios.md"], rota: "faq" });
    expect(ultimoCorpoRecebido).toMatchObject({ mensagem: "Qual o horário de sábado?" });
  });

  it("mensagem vazia sem anexo → 400", async () => {
    expect((await request(app).post("/api/chat").send({ mensagem: "" })).status).toBe(400);
  });
});
