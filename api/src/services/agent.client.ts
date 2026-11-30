import { env } from "../config/env.js";
import { ChatResponse, type ChatRequest } from "../schemas/index.js";

/**
 * Repassa a conversa ao serviço do agente (Python) em POST {AGENT_URL}/invoke.
 * O corpo enviado e a resposta esperada são exatamente o contrato ChatRequest / ChatResponse.
 * Se o agente estiver fora do ar ou responder algo fora do contrato, devolve uma resposta amigável
 * em vez de quebrar o chat.
 */
export async function invocarAgente(req: ChatRequest): Promise<{ status: number; corpo: ChatResponse }> {
  let resp: Response;
  try {
    resp = await fetch(new URL("/invoke", env.AGENT_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(env.AGENT_TIMEOUT_MS),
    });
  } catch (e) {
    console.error("[chat] agente inacessível:", (e as Error).message);
    return {
      status: 503,
      corpo: {
        resposta: "O assistente está fora do ar no momento. Tente de novo em instantes.",
        fontes: [],
        rota: "indisponivel",
      },
    };
  }

  const json = await resp.json().catch(() => null);
  const valido = ChatResponse.safeParse(json);
  if (!resp.ok || !valido.success) {
    console.error("[chat] resposta inválida do agente:", resp.status, json);
    return {
      status: 502,
      corpo: {
        resposta: "Tive um problema para responder agora. Pode tentar de novo?",
        fontes: [],
        rota: "indisponivel",
      },
    };
  }
  return { status: 200, corpo: valido.data };
}
