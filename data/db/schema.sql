-- Maga's Store — schema do banco de dados
-- Banco: SQLite (um arquivo, sem servidor).
-- SQL mantido compatível com PostgreSQL (tipos padrão, sem recursos exclusivos)
-- para permitir uma migração futura sem reescrever o schema.
-- As chaves estrangeiras são ligadas pelo init_db.py (PRAGMA foreign_keys = ON),
-- porque o SQLite vem com elas desligadas por padrão.

DROP TABLE IF EXISTS itens_pedido;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS estoque;

-- Cada linha é uma variação vendável: produto + marca + cor + tamanho + estampa.
CREATE TABLE estoque (
    id          INTEGER       PRIMARY KEY,           -- identificador (SKU interno)
    produto     TEXT          NOT NULL,              -- camisa, calça jeans, vestido, jaqueta...
    marca       TEXT          NOT NULL,              -- Diesel, Levi's, Farm, Nike...
    cor         TEXT          NOT NULL,              -- cor principal, em minúsculas
    tamanho     TEXT          NOT NULL,              -- PP, P, M, G, GG (ou 36–46 para calças/bermudas)
    estampa     TEXT,                                -- "símbolo preto no peito", "lisa"...
    quantidade  INTEGER       NOT NULL DEFAULT 0,    -- unidades em estoque (0 = esgotado)
    preco       NUMERIC(10,2) NOT NULL,              -- preço em reais (R$)

    CONSTRAINT ck_estoque_quantidade CHECK (quantidade >= 0),
    CONSTRAINT ck_estoque_preco      CHECK (preco >= 0),
    CONSTRAINT uq_estoque_variacao   UNIQUE (produto, marca, cor, tamanho, estampa)
);

-- Cada compra feita por um cliente.
CREATE TABLE pedidos (
    numero            INTEGER       PRIMARY KEY,     -- número do pedido (ex.: 123)
    cliente_nome      TEXT          NOT NULL,
    cliente_telefone  TEXT,                          -- WhatsApp do cliente (fictício)
    data_pedido       DATE          NOT NULL,        -- AAAA-MM-DD
    status_pagamento  TEXT          NOT NULL,        -- pago | pendente
    status_entrega    TEXT          NOT NULL,        -- entregue | nao_entregue
    data_entrega      DATE,                          -- preenchida quando entregue
    valor_total       NUMERIC(10,2) NOT NULL,        -- soma dos itens
    boleto_codigo     TEXT,                          -- linha digitável do boleto (opcional)
    data_pagamento    DATE,                          -- quando foi pago (opcional)

    CONSTRAINT ck_pedidos_status_pagamento CHECK (status_pagamento IN ('pago', 'pendente')),
    CONSTRAINT ck_pedidos_status_entrega   CHECK (status_entrega IN ('entregue', 'nao_entregue')),
    -- data_entrega existe se, e somente se, o pedido foi entregue
    CONSTRAINT ck_pedidos_data_entrega     CHECK (
        (status_entrega = 'entregue' AND data_entrega IS NOT NULL)
        OR (status_entrega = 'nao_entregue' AND data_entrega IS NULL)
    ),
    -- pedido pendente não tem data de pagamento
    CONSTRAINT ck_pedidos_data_pagamento   CHECK (status_pagamento = 'pago' OR data_pagamento IS NULL),
    -- só se entrega o que já foi pago
    CONSTRAINT ck_pedidos_entrega_paga     CHECK (status_pagamento = 'pago' OR status_entrega = 'nao_entregue'),
    CONSTRAINT ck_pedidos_valor_total      CHECK (valor_total >= 0),
    CONSTRAINT uq_pedidos_boleto           UNIQUE (boleto_codigo)
);

-- As peças dentro de cada pedido (um pedido pode ter várias).
CREATE TABLE itens_pedido (
    id              INTEGER       PRIMARY KEY,
    pedido_numero   INTEGER       NOT NULL REFERENCES pedidos (numero),
    estoque_id      INTEGER       NOT NULL REFERENCES estoque (id),
    quantidade      INTEGER       NOT NULL,
    preco_unitario  NUMERIC(10,2) NOT NULL,          -- preço no momento da compra

    CONSTRAINT ck_itens_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_itens_preco      CHECK (preco_unitario >= 0)
);

-- Índices
CREATE INDEX idx_estoque_busca          ON estoque (marca, produto, cor, tamanho);
CREATE INDEX idx_pedidos_status_pgto    ON pedidos (status_pagamento);
CREATE INDEX idx_itens_pedido_numero    ON itens_pedido (pedido_numero);
