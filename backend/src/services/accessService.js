import { query } from "../config/db.js";

/*
 * Reglas de acceso al catálogo:
 *  - Un título comprado de forma individual es del usuario para siempre.
 *  - Una membresía (mensual o anual) da acceso a todo mientras esté vigente.
 *  - Si el usuario renueva antes de que venza, la nueva vigencia empieza
 *    cuando termina la actual (se encadenan), así que "hasta" es el final de la cadena.
 */

/** Estado de la membresía. `db` puede ser el pool (query) o un cliente de transacción. */
export async function getMembresia(userId, db = { query }) {
  const { rows } = await db.query(
    `SELECT c.id, c.tipo, c.vigencia_inicio, c.vigencia_fin, p.nombre AS plan_nombre
       FROM compras c
       JOIN planes_membresia p ON p.codigo = c.plan_codigo
      WHERE c.usuario_id = $1
        AND c.tipo IN ('mensual', 'anual')
        AND c.estado = 'completada'
        AND c.vigencia_fin > now()
      ORDER BY c.vigencia_inicio`,
    [userId]
  );

  if (rows.length > 0 && new Date(rows[0].vigencia_inicio) <= new Date()) {
    const actual = rows[0];
    return {
      activa: true,
      plan: actual.tipo,
      planNombre: actual.plan_nombre,
      desde: actual.vigencia_inicio,
      hasta: rows[rows.length - 1].vigencia_fin,
      renovacionesProgramadas: rows.length - 1,
    };
  }

  const { rows: vencidas } = await db.query(
    `SELECT tipo, vigencia_fin
       FROM compras
      WHERE usuario_id = $1 AND tipo IN ('mensual', 'anual')
        AND estado = 'completada' AND vigencia_fin <= now()
      ORDER BY vigencia_fin DESC
      LIMIT 1`,
    [userId]
  );

  return {
    activa: false,
    plan: null,
    ultimaVencida: vencidas[0] ? { plan: vencidas[0].tipo, vencioEl: vencidas[0].vigencia_fin } : null,
  };
}

/** IDs de los contenidos que el usuario compró de forma individual. */
export async function getContenidosComprados(userId, db = { query }) {
  const { rows } = await db.query(
    `SELECT contenido_id
       FROM compras
      WHERE usuario_id = $1 AND tipo = 'individual' AND estado = 'completada'
      ORDER BY contenido_id`,
    [userId]
  );
  return rows.map((r) => r.contenido_id);
}

export async function getAcceso(userId, db = { query }) {
  const membresia = await getMembresia(userId, db);
  const contenidosComprados = await getContenidosComprados(userId, db);
  return { membresia, contenidosComprados };
}
