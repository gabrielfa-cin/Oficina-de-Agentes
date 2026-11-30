-- Maga's Store — dados de exemplo (seed)
-- Todos os nomes e telefones são fictícios. Nenhum dado pessoal real.
-- 32 itens de estoque e 16 pedidos.
-- As linhas obrigatórias do doc do banco vêm primeiro em cada tabela, exatamente como especificadas.

-- ---------------------------------------------------------------- estoque
INSERT INTO estoque (id, produto, marca, cor, tamanho, estampa, quantidade, preco) VALUES
    -- linhas obrigatórias
    (1, 'camisa', 'Diesel', 'azul', 'M', 'símbolo preto no peito', 4, 289.90),
    (2, 'camisa', 'Diesel', 'azul', 'G', 'símbolo preto no peito', 0, 289.90),
    (3, 'camisa', 'Diesel', 'azul', 'M', 'símbolo branco no peito', 2, 289.90),
    (4, 'camisa', 'Diesel', 'preta', 'M', 'lisa', 6, 259.90),
    (5, 'calça jeans', 'Levi''s', 'azul escuro', '40', 'lisa', 5, 349.90),
    (6, 'vestido', 'Farm', 'estampado', 'P', 'floral amarelo', 3, 399.90),
    (7, 'jaqueta', 'Nike', 'preta', 'G', 'logo branco nas costas', 1, 499.90),
    (8, 'camiseta', 'Nike', 'branca', 'M', 'logo preto pequeno', 10, 149.90),
    -- dados adicionais
    (9, 'camisa', 'Diesel', 'branca', 'G', 'lisa', 3, 259.90),
    (10, 'camisa', 'Diesel', 'preta', 'G', 'lisa', 0, 259.90),
    (11, 'calça jeans', 'Levi''s', 'azul escuro', '42', 'lisa', 2, 349.90),
    (12, 'calça jeans', 'Levi''s', 'azul claro', '38', 'lisa', 4, 329.90),
    (13, 'calça jeans', 'Levi''s', 'preta', '40', 'lisa', 0, 349.90),
    (14, 'vestido', 'Farm', 'estampado', 'M', 'floral amarelo', 2, 399.90),
    (15, 'vestido', 'Farm', 'verde', 'M', 'lisa', 1, 359.90),
    (16, 'vestido', 'Farm', 'estampado', 'G', 'estampa de araras', 2, 429.90),
    (17, 'jaqueta', 'Nike', 'preta', 'M', 'logo branco nas costas', 3, 499.90),
    (18, 'jaqueta jeans', 'Levi''s', 'azul', 'M', 'lavagem clara', 2, 459.90),
    (19, 'camiseta', 'Nike', 'branca', 'G', 'logo preto pequeno', 0, 149.90),
    (20, 'camiseta', 'Nike', 'preta', 'M', 'logo branco pequeno', 8, 149.90),
    (21, 'camiseta', 'Farm', 'rosa', 'P', 'estampa de frutas', 5, 179.90),
    (22, 'bermuda', 'Nike', 'cinza', 'M', 'lisa', 6, 199.90),
    (23, 'bermuda', 'Levi''s', 'bege', '40', 'lisa', 3, 229.90),
    (24, 'saia', 'Farm', 'azul', 'P', 'floral azul', 4, 289.90),
    (25, 'blusa', 'Farm', 'branca', 'M', 'bordado no decote', 3, 249.90),
    (26, 'moletom', 'Nike', 'cinza', 'G', 'logo bordado no peito', 2, 399.90),
    (27, 'moletom', 'Diesel', 'preto', 'M', 'logo vermelho no peito', 0, 549.90),
    (28, 'polo', 'Diesel', 'azul', 'G', 'lisa', 4, 279.90),
    (29, 'polo', 'Diesel', 'verde', 'M', 'lisa', 0, 279.90),
    (30, 'jaqueta jeans', 'Diesel', 'azul', 'G', 'rebites prateados', 1, 599.90),
    (31, 'calça jeans', 'Diesel', 'azul escuro', '38', 'lavagem desgastada', 2, 549.90),
    (32, 'regata', 'Nike', 'preta', 'P', 'logo branco pequeno', 7, 99.90);

-- ---------------------------------------------------------------- pedidos
INSERT INTO pedidos (numero, cliente_nome, cliente_telefone, data_pedido, status_pagamento, status_entrega, data_entrega, valor_total, boleto_codigo, data_pagamento) VALUES
    (123, 'Ana Souza', '(81) 90000-0123', '2026-11-20', 'pago', 'nao_entregue', NULL, 289.90, NULL, NULL),
    (124, 'Bruno Lima', '(81) 90000-0124', '2026-11-15', 'pago', 'entregue', '2026-11-19', 499.90, NULL, NULL),
    (125, 'Carla Dias', '(81) 90000-0125', '2026-11-25', 'pendente', 'nao_entregue', NULL, 399.90, '23793.38128 60000.000003 00000.000400 1 99990000039990', NULL),
    (126, 'Diego Alves', '(81) 90000-0126', '2026-11-27', 'pendente', 'nao_entregue', NULL, 149.90, NULL, NULL),
    (127, 'Eduarda Rocha', '(81) 90000-0127', '2026-10-02', 'pago', 'entregue', '2026-10-07', 499.80, NULL, '2026-10-02'),
    (128, 'Felipe Moura', '(81) 90000-0128', '2026-10-10', 'pago', 'entregue', '2026-10-16', 299.80, NULL, '2026-10-10'),
    (129, 'Gabriela Nunes', '(81) 90000-0129', '2026-10-18', 'pago', 'entregue', '2026-10-23', 399.90, NULL, '2026-10-18'),
    (130, 'Henrique Castro', '(81) 90000-0130', '2026-10-29', 'pago', 'entregue', '2026-11-04', 599.80, '23793.38128 60001.000001 00000.000100 1 99990000059980', '2026-10-30'),
    (131, 'Isabela Freitas', '(81) 90000-0131', '2026-11-03', 'pago', 'entregue', '2026-11-08', 469.80, NULL, '2026-11-03'),
    (132, 'João Pedro Ramos', '(81) 90000-0132', '2026-11-08', 'pendente', 'nao_entregue', NULL, 499.90, '23793.38128 60002.000002 00000.000200 1 99990000049990', NULL),
    (133, 'Larissa Melo', '(81) 90000-0133', '2026-11-12', 'pago', 'nao_entregue', NULL, 249.90, NULL, '2026-11-12'),
    (134, 'Marcos Vieira', '(81) 90000-0134', '2026-11-18', 'pago', 'nao_entregue', NULL, 549.90, '23793.38128 60003.000003 00000.000300 1 99990000054990', '2026-11-19'),
    (135, 'Natália Costa', '(81) 90000-0135', '2026-11-22', 'pendente', 'nao_entregue', NULL, 529.70, '23793.38128 60004.000004 00000.000400 1 99990000052970', NULL),
    (136, 'Otávio Pires', '(81) 90000-0136', '2026-11-24', 'pago', 'nao_entregue', NULL, 259.90, NULL, '2026-11-24'),
    (137, 'Paula Teixeira', '(81) 90000-0137', '2026-11-26', 'pago', 'nao_entregue', NULL, 609.80, NULL, '2026-11-26'),
    (138, 'Rafael Gomes', '(81) 90000-0138', '2026-11-28', 'pendente', 'nao_entregue', NULL, 599.90, '23793.38128 60005.000005 00000.000500 1 99990000059990', NULL);

-- ---------------------------------------------------------------- itens_pedido
INSERT INTO itens_pedido (id, pedido_numero, estoque_id, quantidade, preco_unitario) VALUES
    (1, 123, 1, 1, 289.90),
    (2, 124, 7, 1, 499.90),
    (3, 125, 6, 1, 399.90),
    (4, 126, 8, 1, 149.90),
    (5, 127, 5, 1, 349.90),
    (6, 127, 20, 1, 149.90),
    (7, 128, 20, 2, 149.90),
    (8, 129, 14, 1, 399.90),
    (9, 130, 26, 1, 399.90),
    (10, 130, 22, 1, 199.90),
    (11, 131, 21, 1, 179.90),
    (12, 131, 24, 1, 289.90),
    (13, 132, 17, 1, 499.90),
    (14, 133, 25, 1, 249.90),
    (15, 134, 31, 1, 549.90),
    (16, 135, 32, 2, 99.90),
    (17, 135, 12, 1, 329.90),
    (18, 136, 4, 1, 259.90),
    (19, 137, 16, 1, 429.90),
    (20, 137, 21, 1, 179.90),
    (21, 138, 30, 1, 599.90);
