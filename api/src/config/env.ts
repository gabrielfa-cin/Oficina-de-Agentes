import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

// Raiz do repositório (api/src/config → ../../..), igual para src/ e dist/.
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

const EnvSchema = z.object({
  API_PORT: z.coerce.number().int().positive().default(3000),
  DB_PATH: z.string().default("data/db/magas_store.db"),
  AGENT_URL: z.url().default("http://localhost:8000"),
  AGENT_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGIN: z.string().default("*"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", z.treeifyError(parsed.error));
  process.exit(1);
}

export const env = {
  ...parsed.data,
  // Caminhos relativos no .env são relativos à raiz do repositório.
  DB_PATH: path.isAbsolute(parsed.data.DB_PATH) ? parsed.data.DB_PATH : path.join(ROOT, parsed.data.DB_PATH),
};
