import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export function signToken(user) {
  return jwt.sign({ username: user.username }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: env.jwtExpiresIn,
    algorithm: "HS256",
  });
}

/**
 * Exige el header  Authorization: Bearer <token>.
 * Si el token es válido deja el usuario en req.user = { id, username }.
 */
export function requireAuth(req, _res, next) {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Necesitas iniciar sesión para continuar.");
  }

  let payload;
  try {
    // algorithms fijo: evita que alguien mande un token con "alg": "none"
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch (err) {
    const msg = err.name === "TokenExpiredError" ? "Tu sesión expiró. Inicia sesión de nuevo." : "Sesión inválida.";
    throw new HttpError(401, msg);
  }

  const id = Number(payload.sub);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(401, "Sesión inválida.");

  req.user = { id, username: payload.username };
  next();
}

/**
 * Autorización: el :param de la ruta debe ser el mismo usuario del token.
 * Así nadie puede leer el historial o los datos privados de otro ID.
 * Úsalo SIEMPRE después de requireAuth y de validar el parámetro.
 */
export function ensureSelf(param = "id") {
  return (req, _res, next) => {
    const requested = req.valid?.params?.[param] ?? Number(req.params[param]);
    if (requested !== req.user.id) {
      throw new HttpError(403, "No tienes permiso para consultar los datos de otro usuario.");
    }
    next();
  };
}
