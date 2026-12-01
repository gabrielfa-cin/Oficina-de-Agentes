import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

// ---------------------------------------------------------------- comuns
export const Erro = z
  .object({ erro: z.string(), detalhes: z.unknown().optional() })
  .openapi("Erro");

// ---------------------------------------------------------------- estoque
const textoBusca = z.string().trim().min(1).max(60);

export const EstoqueQuery = z.object({
  produto: textoBusca.optional().openapi({ example: "camisa" }),
  marca: textoBusca.optional().openapi({ example: "Diesel" }),
  cor: textoBusca.optional().openapi({ example: "azul", description: "Busca por prefixo: 'preta' também acha 'preto'" }),
  tamanho: z.string().trim().min(1).max(4).optional().openapi({ example: "M" }),
  estampa: textoBusca.optional().openapi({ example: "símbolo preto" }),
  disponivel: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional()
    .openapi({ description: "true = só com estoque; false = só esgotados" }),
});

export const ItemEstoque = z
  .object({
    id: z.number().int(),
    produto: z.string(),
    marca: z.string(),
    cor: z.string(),
    tamanho: z.string(),
    estampa: z.string().nullable(),
    quantidade: z.number().int(),
    preco: z.number(),
    disponivel: z.boolean(),
  })
  .openapi("ItemEstoque");

export const ListaEstoque = z
  .object({ total: z.number().int(), itens: z.array(ItemEstoque) })
  .openapi("ListaEstoque");

export const IdParam = z.object({ id: z.coerce.number().int().positive() });

// ---------------------------------------------------------------- pedidos
export const NumeroPedidoParam = z.object({
  numero: z.coerce.number().int().positive().openapi({ example: 123 }),
});

export const Pedido = z
  .object({
    numero: z.number().int(),
    cliente_nome: z.string(),
    data_pedido: z.string(),
    status_pagamento: z.enum(["pago", "pendente"]),
    status_entrega: z.enum(["entregue", "nao_entregue"]),
    data_entrega: z.string().nullable(),
    data_pagamento: z.string().nullable(),
    valor_total: z.number(),
    boleto_em_aberto: z.boolean(),
    itens: z.array(
      z.object({
        estoque_id: z.number().int(),
        produto: z.string(),
        marca: z.string(),
        cor: z.string(),
        tamanho: z.string(),
        estampa: z.string().nullable(),
        quantidade: z.number().int(),
        preco_unitario: z.number(),
      }),
    ),
  })
  .openapi("Pedido");

export const PagarBoletoBody = z
  .object({
    boleto_codigo: z.string().trim().min(10).max(80).openapi({
      example: "23793.38128 60000.000003 00000.000400 1 99990000039990",
      description: "Linha digitável. Espaços e pontos são ignorados na comparação.",
    }),
    data_pagamento: z.iso.date().optional().openapi({ description: "AAAA-MM-DD; padrão: hoje" }),
  })
  .openapi("PagarBoleto");

export const ResultadoBoleto = z
  .object({
    ok: z.boolean(),
    pedido: z.number().int().optional(),
    status: z.literal("pago").optional(),
    data_pagamento: z.string().optional(),
    motivo: z.enum(["boleto_nao_encontrado", "ja_pago"]).optional(),
  })
  .openapi("ResultadoBoleto");

// ---------------------------------------------------------------- chat (contrato front ↔ API ↔ agente)
export const MensagemHistorico = z
  .object({
    papel: z.enum(["usuario", "assistente"]),
    conteudo: z.string().max(4000),
  })
  .openapi("MensagemHistorico");

export const Anexo = z
  .object({
    tipo: z.enum(["imagem", "pdf"]),
    nome: z.string().max(200),
    mime: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
    base64: z.string().min(1).openapi({ description: "Conteúdo do arquivo em base64 (até ~5 MB)" }),
  })
  .openapi("Anexo");

export const ChatRequest = z
  .object({
    mensagem: z.string().trim().max(2000).default(""),
    historico: z.array(MensagemHistorico).max(30).default([]),
    anexo: Anexo.optional(),
  })
  .refine((b) => b.mensagem.length > 0 || b.anexo, { message: "Envie uma mensagem ou um anexo." })
  .openapi("ChatRequest");

export const Rota = z
  .enum(["faq", "pedido_estoque", "fora_de_escopo", "humano", "boleto", "nao_implementado", "indisponivel"])
  .openapi("Rota");

export const ChatResponse = z
  .object({
    resposta: z.string(),
    fontes: z.array(z.string()).openapi({ description: "Ex.: 'faq/trocas.md', 'api/pedidos/123'" }),
    rota: Rota,
  })
  .openapi("ChatResponse");

export type ChatRequest = z.infer<typeof ChatRequest>;
export type ChatResponse = z.infer<typeof ChatResponse>;
