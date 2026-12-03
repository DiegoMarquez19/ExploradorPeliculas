import { query } from "../config/db.js";

/*
 * Favoritos: antes se guardaban en localStorage; ahora viven en PostgreSQL
 * y pertenecen al usuario del token (no se recibe ningún ID de usuario del cliente).
 */

/** GET /api/favoritos  — IDs de contenidos favoritos, del más reciente al más antiguo */
export async function listFavoritos(req, res) {
  const { rows } = await query(
    `SELECT f.contenido_id
       FROM favoritos f
       JOIN contenidos c ON c.id = f.contenido_id AND c.activo = TRUE
      WHERE f.usuario_id = $1
      ORDER BY f.creado_en DESC`,
    [req.user.id]
  );
  res.json({ favoritos: rows.map((r) => r.contenido_id) });
}

/** PUT /api/favoritos/:contenidoId  — idempotente: marcarlo dos veces no falla */
export async function addFavorito(req, res) {
  await query(
    `INSERT INTO favoritos (usuario_id, contenido_id)
     VALUES ($1, $2)
     ON CONFLICT (usuario_id, contenido_id) DO NOTHING`,
    [req.user.id, req.valid.params.contenidoId]
  );
  res.status(204).end();
}

/** DELETE /api/favoritos/:contenidoId */
export async function removeFavorito(req, res) {
  await query(`DELETE FROM favoritos WHERE usuario_id = $1 AND contenido_id = $2`, [
    req.user.id,
    req.valid.params.contenidoId,
  ]);
  res.status(204).end();
}
