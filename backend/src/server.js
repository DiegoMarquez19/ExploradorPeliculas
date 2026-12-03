import { app } from "./app.js";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log(`CinePolito API escuchando en http://localhost:${env.port}`);
  console.log(`CORS permitido para: ${env.corsOrigins.join(", ")}`);
});

// Apagado limpio (Render manda SIGTERM al redeploy)
async function shutdown(signal) {
  console.log(`${signal} recibido, cerrando…`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
