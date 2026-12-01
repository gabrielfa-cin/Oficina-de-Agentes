import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { env } from "../config/env.js";

/**
 * Acesso ao banco SQLite com o módulo nativo do Node (node:sqlite), sem dependência nativa para compilar.
 *
 * Regras:
 * - Leitura numa conexão somente leitura, só com consultas fixas e parâmetros (nada de SQL montado com texto do usuário).
 * - A ÚNICA escrita é marcarBoletoPago, numa conexão separada aberta só para isso.
 */

let leitura: DatabaseSync | null = null;

function abrirLeitura(): DatabaseSync {
  if (leitura) return leitura;
  if (!existsSync(env.DB_PATH)) {
    throw new Error(`Banco não encontrado em ${env.DB_PATH}. Rode "npm run db:init" na raiz do repositório.`);
  }
  leitura = new DatabaseSync(env.DB_PATH, { readOnly: true });
  return leitura;
}

export type FiltrosEstoque = {
  produto?: string;
  marca?: string;
  cor?: string;
  tamanho?: string;
  estampa?: string;
  disponivel?: boolean;
};

export type ItemEstoque = {
  id: number;
  produto: string;
  marca: string;
  cor: string;
  tamanho: string;
  estampa: string | null;
  quantidade: number;
  preco: number;
  disponivel: boolean;
};

export function buscarEstoque(f: FiltrosEstoque): ItemEstoque[] {
  const where: string[] = [];
  const params: (string | number)[] = [];
  // Busca parcial sem diferenciar maiúsculas. A cor usa prefixo para achar "preta" e "preto".
  const parcial = (coluna: string, valor: string | undefined, modo: "contem" | "prefixo") => {
    if (!valor) return;
    where.push(`LOWER(${coluna}) LIKE LOWER(?)`);
    params.push(modo === "contem" ? `%${valor}%` : `${valor}%`);
  };
  parcial("produto", f.produto, "contem");
  parcial("marca", f.marca, "contem");
  parcial("cor", f.cor ? f.cor.replace(/[ao]$/i, "") : undefined, "prefixo");
  parcial("estampa", f.estampa, "contem");
  if (f.tamanho) {
    where.push("UPPER(tamanho) = UPPER(?)");
    params.push(f.tamanho);
  }
  if (f.disponivel === true) where.push("quantidade > 0");
  if (f.disponivel === false) where.push("quantidade = 0");

  const sql =
    "SELECT id, produto, marca, cor, tamanho, estampa, quantidade, preco FROM estoque" +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    " ORDER BY produto, marca, cor, tamanho LIMIT 50";

  const linhas = abrirLeitura().prepare(sql).all(...params) as Omit<ItemEstoque, "disponivel">[];
  return linhas.map((l) => ({ ...l, disponivel: l.quantidade > 0 }));
}

export function buscarItemEstoque(id: number): ItemEstoque | null {
  const l = abrirLeitura()
    .prepare("SELECT id, produto, marca, cor, tamanho, estampa, quantidade, preco FROM estoque WHERE id = ?")
    .get(id) as Omit<ItemEstoque, "disponivel"> | undefined;
  return l ? { ...l, disponivel: l.quantidade > 0 } : null;
}

export type Pedido = {
  numero: number;
  cliente_nome: string;
  data_pedido: string;
  status_pagamento: "pago" | "pendente";
  status_entrega: "entregue" | "nao_entregue";
  data_entrega: string | null;
  data_pagamento: string | null;
  valor_total: number;
  boleto_em_aberto: boolean;
  itens: {
    estoque_id: number;
    produto: string;
    marca: string;
    cor: string;
    tamanho: string;
    estampa: string | null;
    quantidade: number;
    preco_unitario: number;
  }[];
};

export function buscarPedido(numero: number): Pedido | null {
  const db = abrirLeitura();
  // Telefone e linha digitável não saem da API: o chat não precisa deles.
  const p = db
    .prepare(
      `SELECT numero, cliente_nome, data_pedido, status_pagamento, status_entrega,
              data_entrega, data_pagamento, valor_total,
              (boleto_codigo IS NOT NULL AND status_pagamento = 'pendente') AS boleto_em_aberto
         FROM pedidos WHERE numero = ?`,
    )
    .get(numero) as (Omit<Pedido, "itens" | "boleto_em_aberto"> & { boleto_em_aberto: number }) | undefined;
  if (!p) return null;

  const itens = db
    .prepare(
      `SELECT i.estoque_id, e.produto, e.marca, e.cor, e.tamanho, e.estampa, i.quantidade, i.preco_unitario
         FROM itens_pedido i JOIN estoque e ON e.id = i.estoque_id
        WHERE i.pedido_numero = ? ORDER BY i.id`,
    )
    .all(numero) as Pedido["itens"];

  return { ...p, boleto_em_aberto: p.boleto_em_aberto === 1, itens };
}

export type ResultadoBoleto =
  | { ok: true; pedido: number; status: "pago"; data_pagamento: string }
  | { ok: false; motivo: "boleto_nao_encontrado" | "ja_pago"; pedido?: number };

const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Única escrita da API: marca como pago o pedido cujo boleto bate (comparando só os dígitos). */
export function marcarBoletoPago(boletoCodigo: string, data: string): ResultadoBoleto {
  const alvo = soDigitos(boletoCodigo);
  const db = new DatabaseSync(env.DB_PATH);
  try {
    const candidatos = db
      .prepare("SELECT numero, status_pagamento, boleto_codigo FROM pedidos WHERE boleto_codigo IS NOT NULL")
      .all() as { numero: number; status_pagamento: string; boleto_codigo: string }[];
    const achado = candidatos.find((c) => soDigitos(c.boleto_codigo) === alvo);
    if (!achado) return { ok: false, motivo: "boleto_nao_encontrado" };
    if (achado.status_pagamento === "pago") return { ok: false, motivo: "ja_pago", pedido: achado.numero };

    db.prepare(
      "UPDATE pedidos SET status_pagamento = 'pago', data_pagamento = ? WHERE numero = ? AND status_pagamento = 'pendente'",
    ).run(data, achado.numero);
    return { ok: true, pedido: achado.numero, status: "pago", data_pagamento: data };
  } finally {
    db.close();
  }
}

/** Usado nos testes para trocar de banco entre execuções. */
export function fecharConexoes(): void {
  leitura?.close();
  leitura = null;
}
