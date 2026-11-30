# Banco de dados — Maga's Store

Banco **SQLite** (um arquivo, sem servidor), só para a demo da oficina. O SQL é compatível com PostgreSQL para uma migração futura.

## Gerar o banco

Na raiz do repositório (Python 3.10+, sem instalar nada):

```bash
python data/db/init_db.py
```

Cria `data/db/magas_store.db` com 32 itens de estoque e 16 pedidos. Rodar de novo recria do zero. O caminho pode ser trocado com `--db` ou com `DB_PATH` no `.env`. O arquivo `.db` não vai para o git: cada pessoa gera o seu.

## Testar

```bash
python -m unittest data/db/test_db.py -v
```

Confere as perguntas de teste, se os totais batem com os itens, as restrições e o extra do boleto.

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `schema.sql` | Cria as três tabelas, as restrições e os índices |
| `seed.sql` | Dados de exemplo (fictícios); as linhas obrigatórias vêm primeiro |
| `init_db.py` | Roda os dois arquivos e gera `magas_store.db` |
| `queries_exemplo.sql` | Consultas que respondem às perguntas de teste |
| `operacoes.py` | `marcar_boleto_pago()`, a única escrita prevista (extra do boleto) |
| `test_db.py` | Testes do banco (unittest, biblioteca padrão) |

## Tabelas

```
estoque (id) ◀── itens_pedido (estoque_id, pedido_numero) ──▶ pedidos (numero)
```

- **estoque**: cada variação vendável (produto + marca + cor + tamanho + estampa), com `quantidade` (0 = esgotado) e `preco`.
- **pedidos**: `numero` (ex.: 123), cliente, `status_pagamento` (`pago` | `pendente`), `status_entrega` (`entregue` | `nao_entregue`), datas, `valor_total`, `boleto_codigo`.
- **itens_pedido**: as peças de cada pedido, com o preço no momento da compra.

Regras garantidas pelo banco: status só com os valores acima, quantidades não negativas, `data_entrega` só quando entregue, pedido pendente não pode estar entregue, boleto único por pedido e chaves estrangeiras ativas.

## Perguntas de teste

| Pergunta | Resposta esperada |
| --- | --- |
| Tem a camisa azul da Diesel no M com símbolo preto? | Sim, 4 unidades, R$ 289,90 |
| E no G? | Esgotado |
| Qual o status do pedido 123? | Pago, ainda não entregue |
| O pedido 125 já foi pago? | Pendente (boleto em aberto) |

## Para quem consome o banco

- Busca de estoque sem diferenciar maiúsculas: `LOWER(coluna) LIKE LOWER(?)`, sempre com parâmetros, nunca concatenando texto do usuário.
- A cor concorda em gênero com a peça (`preta` para camisa, `preto` para moletom). Buscar por prefixo (`pret%`) acha as duas.
- O agente não acessa o banco direto nem gera SQL: ele consulta pela API.
