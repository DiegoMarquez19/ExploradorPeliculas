/*
 * Convierte filas de PostgreSQL (snake_case) en el JSON que devuelve la API (camelCase).
 * Ningún serializador incluye password_hash: el hash nunca sale del servidor.
 */

export const toUsuario = (row) => ({
  id: row.id,
  email: row.email,
  username: row.username,
  creadoEn: row.creado_en,
});

export const toContenido = (row) => ({
  id: row.id,
  titulo: row.titulo,
  tipo: row.tipo,
  genero: row.genero,
  anio: row.anio,
  duracionMin: row.duracion_min,
  temporadas: row.temporadas,
  imagenUrl: row.imagen_url,
  sinopsis: row.sinopsis,
  precio: row.precio,
});

export const toCompra = (row) => ({
  id: row.id,
  tipo: row.tipo,
  monto: row.monto,
  moneda: row.moneda,
  estado: row.estado,
  referencia: row.referencia,
  fecha: row.fecha,
  vigenciaInicio: row.vigencia_inicio,
  vigenciaFin: row.vigencia_fin,
  contenido: row.contenido_id
    ? { id: row.contenido_id, titulo: row.contenido_titulo ?? null, tipo: row.contenido_tipo ?? null, imagenUrl: row.contenido_imagen ?? null }
    : null,
  plan: row.plan_codigo ? { codigo: row.plan_codigo, nombre: row.plan_nombre ?? null } : null,
});
