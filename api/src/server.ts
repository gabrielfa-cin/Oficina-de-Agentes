import { criarApp } from "./app.js";
import { env } from "./config/env.js";

criarApp().listen(env.API_PORT, () => {
  console.log(`Chat em http://localhost:${env.API_PORT}  ·  Swagger em http://localhost:${env.API_PORT}/docs`);
  console.log(`Banco: ${env.DB_PATH}  ·  Agente: ${env.AGENT_URL}`);
});
