# Maga's Store — banco de dados

Nov 29, 2026 · @Someone

## Visão geral: o que o banco contém e o que você vai construir

Este documento é para quem vai construir o banco. Há **um único schema** (um banco SQLite, `magas_store.db`) com **três tabelas**, ligadas assim:

| Tabela | Para que serve | Liga-se a |
| --- | --- | --- |
| `estoque` | Cada peça à venda, em cada variação (cor, tamanho, estampa), com quantidade e preço | É referenciada por `itens_pedido.estoque_id` |
| `pedidos` | Cada compra feita por um cliente: pagamento, entrega, datas, total | É referenciada por `itens_pedido.pedido_numero` |
| `itens_pedido` | As peças dentro de cada pedido (um pedido pode ter várias) | Aponta para `pedidos` e para `estoque` |

**O que o banco precisa conter:** as três tabelas com todas as colunas descritas abaixo, as restrições (status permitidos, quantidades não negativas, chaves estrangeiras) e os dados de exemplo.

**O que você precisa construir (entregáveis):**

1. `schema.sql`: cria as três tabelas, restrições e índices.
2. `seed.sql`: insere os dados de exemplo (linhas obrigatórias + dados adicionais).
3. `init_db` (script Python ou Node): roda os dois arquivos e gera `magas_store.db`.
4. `queries_exemplo.sql`: consultas que respondem às perguntas de teste.
5. `README.md`: como gerar o banco e rodar as consultas.
6. Opcional: função `marcar_boleto_pago` para o extra do boleto.

**Fora do escopo:** o chatbot, a interface web, fotos, login e integração com WhatsApp. O banco só precisa responder às consultas de estoque e de pedidos.

## Especificação do banco de dados

Banco simples, só para demonstração: **SQLite** (um arquivo, sem servidor). Três tabelas: `estoque`, `pedidos` e `itens_pedido` (os itens de cada pedido). Sem fotos.

### Tabela `estoque`

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| id | INTEGER PK | sim | Identificador (SKU interno) |
| produto | TEXT | sim | Tipo da peça: camisa, calça, vestido, jaqueta… |
| marca | TEXT | sim | Ex.: Diesel, Levi's, Farm, Nike |
| cor | TEXT | sim | Cor principal, em minúsculas: azul, preto… |
| tamanho | TEXT | sim | PP, P, M, G, GG (ou 36–46 para calças) |
| estampa | TEXT | não | Detalhe de símbolo/estampa: "símbolo preto no peito", "lisa" |
| quantidade | INTEGER | sim | Unidades em estoque (0 = esgotado) |
| preco | NUMERIC(10,2) | sim | Preço em reais (R$) |

Cada combinação produto + marca + cor + tamanho + estampa é uma linha.

### Tabela `pedidos`

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| numero | INTEGER PK | sim | Número do pedido (ex.: 123) |
| cliente\_nome | TEXT | sim | Nome do cliente |
| cliente\_telefone | TEXT | não | WhatsApp do cliente |
| data\_pedido | DATE | sim | Data da compra (AAAA-MM-DD) |
| status\_pagamento | TEXT | sim | `pago` ou `pendente` |
| status\_entrega | TEXT | sim | `entregue` ou `nao_entregue` |
| data\_entrega | DATE | não | Preenchida quando entregue |
| valor\_total | NUMERIC(10,2) | sim | Soma dos itens |
| boleto\_codigo | TEXT | não | Opcional: linha digitável do boleto |
| data\_pagamento | DATE | não | Opcional: quando o boleto foi pago |

### Tabela `itens_pedido`

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| id | INTEGER PK | sim | Identificador |
| pedido\_numero | INTEGER FK → pedidos.numero | sim | Pedido |
| estoque\_id | INTEGER FK → estoque.id | sim | Peça comprada |
| quantidade | INTEGER | sim | Unidades |
| preco\_unitario | NUMERIC(10,2) | sim | Preço no momento da compra |

O extra do boleto: ao receber o PDF de um boleto pago, o sistema localiza o pedido por `boleto_codigo` e muda `status_pagamento` para `pago` e preenche `data_pagamento`.

## Dados de exemplo (seed)

O agente gerador deve criar **pelo menos 30 itens de estoque e 15 pedidos**. As linhas abaixo são obrigatórias, porque sustentam as perguntas de teste.

### Estoque (amostra obrigatória)

| id | produto | marca | cor | tamanho | estampa | quantidade | preco |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | camisa | Diesel | azul | M | símbolo preto no peito | 4 | 289.90 |
| 2 | camisa | Diesel | azul | G | símbolo preto no peito | 0 | 289.90 |
| 3 | camisa | Diesel | azul | M | símbolo branco no peito | 2 | 289.90 |
| 4 | camisa | Diesel | preta | M | lisa | 6 | 259.90 |
| 5 | calça jeans | Levi's | azul escuro | 40 | lisa | 5 | 349.90 |
| 6 | vestido | Farm | estampado | P | floral amarelo | 3 | 399.90 |
| 7 | jaqueta | Nike | preta | G | logo branco nas costas | 1 | 499.90 |
| 8 | camiseta | Nike | branca | M | logo preto pequeno | 10 | 149.90 |

A linha 2 testa "esgotado" e a linha 3 testa uma variação parecida com símbolo de outra cor.

### Pedidos (amostra obrigatória)

| numero | cliente\_nome | data\_pedido | status\_pagamento | status\_entrega | data\_entrega | valor\_total | boleto\_codigo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 123 | Ana Souza | 2026-11-20 | pago | nao\_entregue |  | 289.90 |  |
| 124 | Bruno Lima | 2026-11-15 | pago | entregue | 2026-11-19 | 499.90 |  |
| 125 | Carla Dias | 2026-11-25 | pendente | nao\_entregue |  | 399.90 | 23793.38128 60000.000003 00000.000400 1 99990000039990 |
| 126 | Diego Alves | 2026-11-27 | pendente | nao\_entregue |  | 149.90 |  |

Itens: pedido 123 = 1× id 1; 124 = 1× id 7; 125 = 1× id 6; 126 = 1× id 8. O total de cada pedido deve bater com a soma dos itens.

### Perguntas de teste e respostas esperadas

| Pergunta | Resposta esperada |
| --- | --- |
| Tem a camisa azul da Diesel no M com símbolo preto? | Sim, 4 unidades, R$ 289,90 |
| E no G? | Esgotado |
| Qual o status do pedido 123? | Pago, ainda não entregue |
| O pedido 125 já foi pago? | Pendente (boleto em aberto) |

## Instruções para o agente gerador

Copie esta seção e a anterior para o agente que vai criar o repositório.

1. Crie um repositório `magas-store-db` com: `schema.sql` (as três tabelas acima), `seed.sql` (dados de exemplo), `README.md` e um script `init_db` (Python ou Node) que gera `magas_store.db`.
2. Use **SQLite**. Mantenha o SQL compatível com PostgreSQL (tipos padrão, sem recursos exclusivos) para uma migração futura.
3. Aplique restrições: `CHECK (status_pagamento IN ('pago','pendente'))`, `CHECK (status_entrega IN ('entregue','nao_entregue'))`, `quantidade >= 0`, chaves estrangeiras ativas.
4. Gere os dados de exemplo em português, com marcas, cores e tamanhos variados, incluindo as linhas obrigatórias exatamente como estão.
5. Crie índices em `estoque(marca, produto, cor, tamanho)` e em `pedidos(status_pagamento)`.
6. Inclua um arquivo `queries_exemplo.sql` com as consultas que respondem às perguntas de teste (busca de estoque por marca/cor/tamanho/estampa com `LIKE` sem diferenciar maiúsculas; status de pedido por número).
7. Opcional (extra do boleto): uma função `marcar_boleto_pago(boleto_codigo, data)` que atualiza o pedido correspondente.
8. Não inclua fotos, autenticação nem dados pessoais reais: é uma demo.
