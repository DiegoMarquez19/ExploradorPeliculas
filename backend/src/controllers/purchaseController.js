import crypto from "node:crypto";
import { query, withTransaction } from "../config/db.js";
import { getAcceso } from "../services/accessService.js";
import { HttpError } from "../utils/httpError.js";
import { toCompra } from "../utils/serializers.js";

const SELECT_COMPRA = `
  SELECT co.*, ct.titulo AS contenido_titulo, ct.tipo AS contenido_tipo,
         ct.imagen_url AS contenido_imagen, p.nombre AS plan_nombre
    FROM compras co
    LEFT JOIN contenidos ct ON ct.id = co.contenido_id
    LEFT JOIN planes_membresia p ON p.codigo = co.plan_codigo`;

/** Folio simulado legible, p. ej. SIM-20261203-8F3K2Q */
function nuevaReferencia() {
  const fecha = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const sufijo = crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
  return `SIM-${fecha}-${sufijo}`;
}

/**
 * POST /api/compras   (requiere JWT)
 * body: { "tipo": "individual", "contenidoId": 3 }  ó  { "tipo": "mensual" | "anual" }
 *
 * El pago es SIMULADO: no se pide ni se guarda ningún dato de tarjeta.
 * El monto lo calcula el servidor con los precios de la BD; nunca se confía
 * en un precio enviado por el cliente.
 */
export async function createCompra(req, res) {
  const { tipo, contenidoId } = req.valid.body;
  const userId = req.user.id;

  const resultado = await withTransaction(async (client) => {
    // Bloquea la fila del usuario: dos compras simultáneas del mismo usuario se procesan en fila
    const { rows: usuario } = await client.query(`SELECT id FROM usuarios WHERE id = $1 FOR UPDATE`, [userId]);
    if (!usuario[0]) throw new HttpError(401, "La cuenta de esta sesión ya no existe.");

    let compraId;

    if (tipo === "individual") {
      const { rows: contenido } = await client.query(
        `SELECT id, precio FROM contenidos WHERE id = $1 AND activo = TRUE`,
        [contenidoId]
      );
      if (!contenido[0]) throw new HttpError(404, "El contenido no existe.");

      const { rowCount: yaComprado } = await client.query(
        `SELECT 1 FROM compras
          WHERE usuario_id = $1 AND contenido_id = $2 AND tipo = 'individual' AND estado = 'completada'`,
        [userId, contenidoId]
      );
      if (yaComprado > 0) throw new HttpError(409, "Ya compraste este título.");

      const { rows } = await client.query(
        `INSERT INTO compras (usuario_id, tipo, contenido_id, monto, estado, referencia)
         VALUES ($1, 'individual', $2, $3, 'completada', $4)
         RETURNING id`,
        [userId, contenidoId, contenido[0].precio, nuevaReferencia()]
      );
      compraId = rows[0].id;
    } else {
      // Membresía: si ya hay una vigente, la nueva empieza cuando termine la actual
      const { rows } = await client.query(
        `WITH base AS (
           SELECT GREATEST(now(), COALESCE(MAX(vigencia_fin), now())) AS inicio
             FROM compras
            WHERE usuario_id = $1 AND tipo IN ('mensual', 'anual') AND estado = 'completada'
         )
         INSERT INTO compras (usuario_id, tipo, plan_codigo, monto, estado, referencia, vigencia_inicio, vigencia_fin)
         SELECT $1, p.codigo, p.codigo, p.precio, 'completada', $3,
                base.inicio, base.inicio + make_interval(months => p.duracion_meses)
           FROM planes_membresia p CROSS JOIN base
          WHERE p.codigo = $2
         RETURNING id`,
        [userId, tipo, nuevaReferencia()]
      );
      if (!rows[0]) throw new HttpError(404, "El plan de membresía no existe.");
      compraId = rows[0].id;
    }

    const { rows: compra } = await client.query(`${SELECT_COMPRA} WHERE co.id = $1`, [compraId]);
    const acceso = await getAcceso(userId, client);
    return { compra: toCompra(compra[0]), acceso };
  });

  res.status(201).json(resultado);
}

/** GET /api/compras/:id  — solo el dueño puede verla (a cualquier otro le responde 404) */
export async function getCompra(req, res) {
  const { rows } = await query(`${SELECT_COMPRA} WHERE co.id = $1 AND co.usuario_id = $2`, [
    req.valid.params.id,
    req.user.id,
  ]);
  if (!rows[0]) throw new HttpError(404, "La compra no existe.");
  res.json({ compra: toCompra(rows[0]) });
}

/** GET /api/usuarios/:id/compras  — historial completo (ensureSelf ya verificó el dueño) */
export async function listComprasUsuario(req, res) {
  const { id } = req.valid.params;
  const { rows } = await query(`${SELECT_COMPRA} WHERE co.usuario_id = $1 ORDER BY co.fecha DESC, co.id DESC`, [id]);
  const totalGastado = rows.filter((r) => r.estado === "completada").reduce((acc, r) => acc + r.monto, 0);
  res.json({
    total: rows.length,
    totalGastado: Math.round(totalGastado * 100) / 100,
    compras: rows.map(toCompra),
  });
}
