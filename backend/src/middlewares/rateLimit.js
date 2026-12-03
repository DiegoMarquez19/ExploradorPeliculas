import { rateLimit } from "express-rate-limit";

/** Frena ataques de fuerza bruta contra login y registro: 20 intentos por IP cada 15 min. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Espera unos minutos y vuelve a intentarlo." },
});
