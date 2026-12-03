import { query } from "../config/db.js";
import { HttpError } from "../utils/httpError.js";
import { toContenido } from "../utils/serializers.js";

const SELECT_CONTENIDO = `
  SELECT c.id, c.titulo, c.tipo, g.nombre AS genero, c.anio, c.duracion_min,
         c.temporadas, c.imagen_url, c.sinopsis, c.precio
    FROM contenidos c
    JOIN generos g ON g.id = c.genero_id`;

/**
 * GET /api/contenidos?q=texto&tipo=pelicula|serie&genero=Drama
 * Los filtros se arman con placeholders $n: el texto del usuario nunca se concatena al SQL.
 */
export async function listContenidos(req, res) {
  const { q, tipo, genero } = req.valid.query;
  const where = ["c.activo = TRUE"];
  const params = [];

  if (q) {
    // Se escapan %, _ y \ para que el usuario no pueda meter comodines de LIKE.
    params.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    // f_normalizar quita acentos y pasa a minúsculas (definida en schema.sql)
    where.push(`f_normalizar(c.titulo) LIKE f_normalizar($${params.length})`);
  }
  if (tipo) {
    params.push(tipo);
    where.push(`c.tipo = $${params.length}`);
  }
  if (genero) {
    params.push(genero);
    where.push(`g.nombre = $${params.length}`);
  }

  const { rows } = await query(`${SELECT_CONTENIDO} WHERE ${where.join(" AND ")} ORDER BY c.id`, params);
  res.json({ total: rows.length, contenidos: rows.map(toContenido) });
}

/** GET /api/contenidos/:id */
export async function getContenido(req, res) {
  const { id } = req.valid.params;
  const { rows } = await query(`${SELECT_CONTENIDO} WHERE c.id = $1 AND c.activo = TRUE`, [id]);
  if (!rows[0]) throw new HttpError(404, "El contenido no existe.");
  res.json({ contenido: toContenido(rows[0]) });
}

/** GET /api/generos  — solo géneros con al menos un título activo, en orden alfabético español */
export async function listGeneros(_req, res) {
  const { rows } = await query(
    `SELECT g.id, g.nombre, COUNT(c.id)::int AS total
       FROM generos g
       JOIN contenidos c ON c.genero_id = g.id AND c.activo = TRUE
      GROUP BY g.id, g.nombre`
  );
  rows.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  res.json({ generos: rows });
}

/** GET /api/planes  — modalidades de membresía con su precio */
export async function listPlanes(_req, res) {
  const { rows } = await query(
    `SELECT codigo, nombre, precio, duracion_meses, descripcion
       FROM planes_membresia
      ORDER BY duracion_meses`
  );
  res.json({
    planes: rows.map((p) => ({
      codigo: p.codigo,
      nombre: p.nombre,
      precio: p.precio,
      duracionMeses: p.duracion_meses,
      descripcion: p.descripcion,
    })),
  });
}
