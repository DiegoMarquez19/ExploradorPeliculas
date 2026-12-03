import pg from "pg";
import { env } from "./env.js";

const { Pool, types } = pg;

// NUMERIC (OID 1700) llega como string por defecto; los montos caben de sobra en un number.
types.setTypeParser(1700, (value) => (value === null ? null : Number.parseFloat(value)));

/** Crea un pool con la configuración del proyecto (SSL, límites, timeouts). */
export function createPool(connectionString) {
  const pool = new Pool({
  connectionString,
  // Neon exige SSL. rejectUnauthorized: true valida el certificado del servidor.
  ssl: env.dbSsl ? { rejectUnauthorized: true } : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  });

  // Neon suspende el cómputo tras un rato sin uso y cierra las conexiones inactivas:
  // registramos el error para que no tumbe el proceso.
  pool.on("error", (err) => {
    console.error("[db] Error en una conexión inactiva del pool:", err.message);
  });

  return pool;
}

// Pool de la API: usa la conexión pooled de Neon (-pooler)
export const pool = createPool(env.databaseUrl);

/** Consulta parametrizada: SIEMPRE usar $1, $2… en `text` y los valores en `params`. */
export function query(text, params = []) {
  return pool.query(text, params);
}

/** Ejecuta `fn(client)` dentro de BEGIN/COMMIT; hace ROLLBACK si algo falla. */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
