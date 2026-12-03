import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

// Mensajes amables para las restricciones con nombre de schema.sql
const CONSTRAINT_MESSAGES = {
  ux_usuarios_email: [409, "Ese correo ya está registrado.", { email: "Ese correo ya está registrado." }],
  ux_usuarios_username: [409, "Ese nombre de usuario ya está en uso.", { username: "Ese nombre de usuario ya está en uso." }],
  ux_compras_individual_unica: [409, "Ya compraste este título."],
  favoritos_contenido_id_fkey: [404, "El contenido no existe."],
  compras_contenido_id_fkey: [404, "El contenido no existe."],
};

export function notFound(req, _res, next) {
  next(new HttpError(404, `No existe la ruta ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // JSON mal formado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "El cuerpo de la petición es demasiado grande." });
  }

  if (err instanceof HttpError) {
    const body = { error: err.message };
    if (err.details) body.detalles = err.details;
    return res.status(err.status).json(body);
  }

  // Errores de PostgreSQL (códigos SQLSTATE)
  if (err.code && typeof err.code === "string" && err.code.length === 5) {
    const known = err.constraint && CONSTRAINT_MESSAGES[err.constraint];
    if (known) {
      const [status, message, detalles] = known;
      return res.status(status).json(detalles ? { error: message, detalles } : { error: message });
    }
    if (err.code === "23505") return res.status(409).json({ error: "El registro ya existe." });
    if (err.code === "23503") return res.status(400).json({ error: "Referencia a un registro que no existe." });
    if (err.code === "23514" || err.code === "22P02" || err.code === "22001") {
      return res.status(400).json({ error: "Los datos no cumplen las reglas de la base de datos." });
    }
  }

  console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({
    error: "Ocurrió un error inesperado en el servidor.",
    ...(env.isProduction ? {} : { debug: err.message }),
  });
}
