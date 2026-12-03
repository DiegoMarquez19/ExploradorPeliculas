/*
 * Ejecuta db/schema.sql contra tu proyecto de Neon (DATABASE_URL_UNPOOLED o, si no existe, DATABASE_URL).
 *
 *   npm run db:init    crea tablas, índices y datos semilla (no borra nada; se puede repetir)
 *   npm run db:reset   BORRA todo (db/reset.sql) y lo vuelve a crear. Solo para desarrollo.
 */
import { readFile } from "node:fs/promises";
import { createPool } from "../src/config/db.js";
import { env } from "../src/config/env.js";

// Cambios de esquema por conexión directa (DATABASE_URL_UNPOOLED), como recomienda Neon
const pool = createPool(env.databaseUrlDirect);

const reset = process.argv.includes("--reset");
const dir = new URL("../db/", import.meta.url);

try {
  if (reset) {
    console.log("⚠  Borrando todas las tablas (db/reset.sql)…");
    await pool.query(await readFile(new URL("reset.sql", dir), "utf8"));
  }

  console.log("Ejecutando db/schema.sql…");
  await pool.query(await readFile(new URL("schema.sql", dir), "utf8"));

  const { rows } = await pool.query(`
    SELECT (SELECT COUNT(*) FROM generos)::int          AS generos,
           (SELECT COUNT(*) FROM contenidos)::int       AS contenidos,
           (SELECT COUNT(*) FROM planes_membresia)::int AS planes,
           (SELECT COUNT(*) FROM usuarios)::int         AS usuarios,
           (SELECT COUNT(*) FROM compras)::int          AS compras`);
  console.log("✔ Base de datos lista:", rows[0]);
} catch (err) {
  console.error("✖ No se pudo inicializar la base de datos:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
