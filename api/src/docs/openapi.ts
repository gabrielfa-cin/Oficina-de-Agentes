import { OpenAPIRegistry, OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  ChatRequest,
  ChatResponse,
  Erro,
  EstoqueQuery,
  IdParam,
  ItemEstoque,
  ListaEstoque,
  NumeroPedidoParam,
  PagarBoletoBody,
  Pedido,
  ResultadoBoleto,
} from "../schemas/index.js";

// A spec é gerada dos mesmos schemas Zod que validam as rotas: documentação e validação não divergem.
const registry = new OpenAPIRegistry();
const json = (schema: z.ZodType, description: string) => ({
  description,
  content: { "application/json": { schema } },
});

registry.registerPath({
  method: "get",
  path: "/api/health",
  tags: ["Sistema"],
  summary: "Verifica se a API está no ar",
  responses: { 200: json(z.object({ ok: z.boolean() }), "OK") },
});

registry.registerPath({
  method: "get",
  path: "/api/estoque",
  tags: ["Estoque"],
  summary: "Busca peças no estoque (busca parcial, sem diferenciar maiúsculas)",
  request: { query: EstoqueQuery },
  responses: { 200: json(ListaEstoque, "Itens encontrados (até 50)"), 400: json(Erro, "Filtro inválido") },
});

registry.registerPath({
  method: "get",
  path: "/api/estoque/{id}",
  tags: ["Estoque"],
  summary: "Detalhe de um item do estoque",
  request: { params: IdParam },
  responses: { 200: json(ItemEstoque, "Item"), 404: json(Erro, "Não encontrado") },
});

registry.registerPath({
  method: "get",
  path: "/api/pedidos/{numero}",
  tags: ["Pedidos"],
  summary: "Status e itens de um pedido",
  request: { params: NumeroPedidoParam },
  responses: { 200: json(Pedido, "Pedido"), 404: json(Erro, "Não encontrado"), 400: json(Erro, "Número inválido") },
});

registry.registerPath({
  method: "post",
  path: "/api/pedidos/boleto/pagar",
  tags: ["Pedidos"],
  summary: "Marca como pago o pedido do boleto informado (única escrita da API)",
  request: { body: { content: { "application/json": { schema: PagarBoletoBody } } } },
  responses: {
    200: json(ResultadoBoleto, "Pedido marcado como pago"),
    404: json(ResultadoBoleto, "Boleto não encontrado"),
    409: json(ResultadoBoleto, "Pedido já estava pago"),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/chat",
  tags: ["Chat"],
  summary: "Envia uma mensagem ao assistente (o front end usa só este endpoint)",
  request: { body: { content: { "application/json": { schema: ChatRequest } } } },
  responses: {
    200: json(ChatResponse, "Resposta do agente"),
    400: json(Erro, "Corpo inválido"),
    502: json(ChatResponse, "Agente respondeu fora do contrato"),
    503: json(ChatResponse, "Agente fora do ar"),
  },
});

export function gerarOpenApi() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: "3.0.3",
    info: {
      title: "Maga's Store API",
      version: "1.0.0",
      description: "Estoque, pedidos e chat da Maga's Store. O agente consome os endpoints de estoque e pedidos como ferramentas.",
    },
  });
}
