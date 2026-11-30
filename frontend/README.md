# Front end — chatbot web

Pasta reservada para o front end (responsável: a definir). Stack livre.

## O que o front precisa fazer

Uma janela de chat que fala **só** com `POST {API_URL}/api/chat`. Contrato completo em `http://localhost:3000/docs`.

**Envia:**
```json
{
  "mensagem": "Tem a camisa azul da Diesel no M?",
  "historico": [
    { "papel": "usuario", "conteudo": "oi" },
    { "papel": "assistente", "conteudo": "Olá! Como posso ajudar?" }
  ],
  "anexo": { "tipo": "imagem", "nome": "foto.jpg", "mime": "image/jpeg", "base64": "..." }
}
```
`anexo` é opcional (foto `image/jpeg|png|webp` ou boleto `application/pdf`, até ~5 MB). O front guarda o histórico e manda de volta a cada mensagem.

**Recebe:**
```json
{ "resposta": "Sim, 4 unidades por R$ 289,90.", "fontes": ["api/estoque"], "rota": "pedido_estoque" }
```
- Mostrar `fontes` discretamente sob a resposta (ex.: "Fonte: faq/trocas.md").
- `rota` serve para estilo/depuração: `faq`, `pedido_estoque`, `fora_de_escopo`, `humano`, `boleto`, `nao_implementado` (agente ainda não construído), `indisponivel` (agente fora do ar; a API responde 503/502 com uma mensagem pronta para exibir).

## Integração com o resto do repo

- A URL da API vem de `API_URL` no `.env` da raiz (padrão `http://localhost:3000`). O CORS já está liberado.
- Se o front for um projeto Node, adicione `"frontend"` em `workspaces` no `package.json` da raiz e um script `dev` aqui.
