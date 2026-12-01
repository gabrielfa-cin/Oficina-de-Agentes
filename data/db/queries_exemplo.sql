-- Maga's Store — consultas que respondem às perguntas de teste.
-- Compatíveis com SQLite e PostgreSQL.
-- Busca sem diferenciar maiúsculas: LOWER(coluna) LIKE LOWER('%termo%').
--   (o LIKE do PostgreSQL diferencia maiúsculas; com LOWER funciona igual nos dois)
-- Cor e tamanho usam prefixo/igualdade porque a cor concorda em gênero com a peça
--   ("preta" para camisa, "preto" para moletom): 'pret%' acha as duas.
-- Na aplicação, troque os valores fixos por parâmetros (?), nunca concatene texto do usuário.

-- ------------------------------------------------------------------
-- 1. "Tem a camisa azul da Diesel no M com símbolo preto?"
--    Esperado: 1 linha, quantidade 4, preço 289.90  → "Sim, 4 unidades, R$ 289,90"
SELECT id, produto, marca, cor, tamanho, estampa, quantidade, preco
FROM estoque
WHERE LOWER(produto) LIKE LOWER('%camisa%')
  AND LOWER(marca)   LIKE LOWER('%diesel%')
  AND LOWER(cor)     LIKE LOWER('azul%')
  AND UPPER(tamanho) = 'M'
  AND LOWER(estampa) LIKE LOWER('%símbolo preto%');

-- ------------------------------------------------------------------
-- 2. "E no G?"
--    Esperado: 1 linha, quantidade 0  → "Esgotado"
SELECT id, produto, marca, cor, tamanho, estampa, quantidade, preco,
       CASE WHEN quantidade = 0 THEN 'esgotado' ELSE 'disponível' END AS disponibilidade
FROM estoque
WHERE LOWER(produto) LIKE LOWER('%camisa%')
  AND LOWER(marca)   LIKE LOWER('%diesel%')
  AND LOWER(cor)     LIKE LOWER('azul%')
  AND UPPER(tamanho) = 'G'
  AND LOWER(estampa) LIKE LOWER('%símbolo preto%');

-- ------------------------------------------------------------------
-- 3. "Qual o status do pedido 123?"
--    Esperado: pago, nao_entregue  → "Pago, ainda não entregue"
SELECT numero, cliente_nome, data_pedido, status_pagamento, status_entrega,
       data_entrega, valor_total
FROM pedidos
WHERE numero = 123;

-- Itens do pedido (para a resposta citar o que foi comprado)
SELECT i.quantidade, i.preco_unitario, e.produto, e.marca, e.cor, e.tamanho, e.estampa
FROM itens_pedido i
JOIN estoque e ON e.id = i.estoque_id
WHERE i.pedido_numero = 123;

-- ------------------------------------------------------------------
-- 4. "O pedido 125 já foi pago?"
--    Esperado: pendente, com boleto  → "Pendente (boleto em aberto)"
SELECT numero, status_pagamento,
       CASE WHEN boleto_codigo IS NOT NULL AND status_pagamento = 'pendente'
            THEN 'boleto em aberto' END AS observacao,
       data_pagamento
FROM pedidos
WHERE numero = 125;

-- ------------------------------------------------------------------
-- Extras úteis

-- Variações parecidas (mesma peça, outra estampa/tamanho) para sugerir alternativas
SELECT id, cor, tamanho, estampa, quantidade, preco
FROM estoque
WHERE LOWER(produto) LIKE LOWER('%camisa%')
  AND LOWER(marca)   LIKE LOWER('%diesel%')
  AND quantidade > 0
ORDER BY cor, tamanho;

-- Conferência: o total de cada pedido bate com a soma dos itens (deve voltar vazio)
SELECT p.numero, p.valor_total, SUM(i.quantidade * i.preco_unitario) AS soma_itens
FROM pedidos p
JOIN itens_pedido i ON i.pedido_numero = p.numero
GROUP BY p.numero, p.valor_total
HAVING ABS(p.valor_total - SUM(i.quantidade * i.preco_unitario)) > 0.001;

-- Extra do boleto: o que marcar_boleto_pago faz (só em pedido pendente)
-- UPDATE pedidos
--    SET status_pagamento = 'pago', data_pagamento = '2026-11-30'
--  WHERE boleto_codigo = '23793.38128 60000.000003 00000.000400 1 99990000039990'
--    AND status_pagamento = 'pendente';
