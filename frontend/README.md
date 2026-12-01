# Front end — chatbot web

Chat da Maga's Store em **HTML, CSS e JavaScript puros**, sem build e sem dependências. A própria API serve os arquivos de `frontend/public/`, na mesma origem, então não há CORS nem um processo a mais.

```bash
npm run dev:api        # na raiz
# abra http://localhost:3000
```

Os aspirantes não mexem nesta pasta: o chat já fala com a API e passa a usar o agente assim que o `responder()` funcionar.

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `public/index.html` | Estrutura da página |
| `public/styles.css` | Visual: tema escuro em preto e roxo, detalhes em azul e amarelo, adaptado ao celular |
| `public/orb.js` | Orb animada do assistente (canvas 2D, sem bibliotecas) |
| `public/app.js` | Conversa, histórico, anexos, chamada à API |

## O que a tela faz

| Função | Como aparece |
| --- | --- |
| Tela inicial | Orb animada no centro, "Como posso ajudar?" e o que o assistente sabe fazer. Na primeira mensagem a orb encolhe e fica no topo da conversa |
| Conversa | Balões do cliente e do assistente, a orb acelera e brilha mais enquanto ele responde, "digitando…", Enter envia (Shift+Enter quebra linha), até 2000 caracteres |
| Histórico | Guardado na tela e enviado a cada pergunta (últimas 30 mensagens), para o agente entender "E no G?" |
| Fontes | Abaixo de cada resposta: "Fonte: Política de trocas · faq/trocas.md", "Fonte: Pedido 123 · api/pedidos/123"… |
| Anexo | Clipe para foto (JPG, PNG, WEBP) ou boleto (PDF), até 5 MB, com prévia antes de enviar |
| Rota `humano` | Miniatura da foto no balão e o aviso "Encaminhado a um atendente" |
| Rota `boleto` | O arquivo no balão e o aviso "Leitura de boleto". A confirmação do pagamento vem no texto do agente, porque a leitura pode falhar |
| Agente em construção / fora do ar | Mensagem pronta da API ("Em construção" ou "Assistente fora do ar"); em erro, botão "Tentar de novo", que reenvia a mesma pergunta e põe a resposta no lugar do erro |
| API sem resposta | "Não foi possível conectar. Tente de novo." |
| Perguntas de exemplo | Botões com as 6 perguntas de teste na tela inicial; com o modo demo ligado, ficam também numa faixa acima do campo durante a conversa |
| Modo demo | Mostra a rota escolhida em cada resposta (`rota: faq`…), para explicar na demo e na sabatina |
| Nova conversa | Limpa o histórico |

**Segurança:** tudo o que vem do agente é exibido como texto puro (`textContent`), nunca como HTML. Uma resposta manipulada por prompt injection não executa nada na página. Nenhuma chave fica no front.

## Contrato

O front fala **só** com `POST /api/chat`. Contrato completo em `http://localhost:3000/docs`.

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
O anexo vai só na mensagem atual; no histórico entra um resumo em texto (`[foto enviada: foto.jpg]`).

**Recebe:**
```json
{ "resposta": "Sim, 4 unidades por R$ 289,90.", "fontes": ["api/estoque"], "rota": "pedido_estoque" }
```
`rota`: `faq`, `pedido_estoque`, `fora_de_escopo`, `humano`, `boleto`, `nao_implementado` (agente ainda não construído) e `indisponivel` (agente fora do ar; a API responde 503/502 com a mensagem pronta).

## Usar outra API

Para abrir a página apontando para uma API em outro endereço: `http://localhost:3000/?api=http://outro-host:3000`.

A orb respeita a opção "reduzir movimento" do sistema (fica parada) e pausa quando a aba não está visível.
