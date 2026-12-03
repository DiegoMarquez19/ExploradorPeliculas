import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import { query } from "../config/db.js";
import { signToken } from "../middlewares/auth.js";
import { HttpError } from "../utils/httpError.js";
import { toUsuario } from "../utils/serializers.js";

// Hash de relleno: si el usuario no existe igual comparamos contra algo,
// para que el tiempo de respuesta no revele qué correos están registrados.
const DUMMY_HASH = bcrypt.hashSync("contraseña-de-relleno-123", 10);

/** POST /api/auth/register */
export async function register(req, res) {
  const { email, username, password } = req.valid.body;

  const { rows: existentes } = await query(
    `SELECT lower(email) = lower($1) AS mismo_email, lower(username) = lower($2) AS mismo_username
       FROM usuarios
      WHERE lower(email) = lower($1) OR lower(username) = lower($2)`,
    [email, username]
  );
  if (existentes.length > 0) {
    const detalles = {};
    if (existentes.some((r) => r.mismo_email)) detalles.email = "Ese correo ya está registrado.";
    if (existentes.some((r) => r.mismo_username)) detalles.username = "Ese nombre de usuario ya está en uso.";
    throw new HttpError(409, "Ya existe una cuenta con esos datos.", detalles);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  // Si dos registros llegan a la vez, el índice único de la BD responde 409 (ver errorHandler)
  const { rows } = await query(
    `INSERT INTO usuarios (email, username, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, email, username, creado_en`,
    [email, username, passwordHash]
  );

  const usuario = toUsuario(rows[0]);
  res.status(201).json({ token: signToken(usuario), usuario });
}

/** POST /api/auth/login */
export async function login(req, res) {
  const { identifier, password } = req.valid.body;

  const { rows } = await query(
    `SELECT id, email, username, password_hash, creado_en
       FROM usuarios
      WHERE lower(email) = lower($1) OR lower(username) = lower($1)
      LIMIT 1`,
    [identifier]
  );
  const row = rows[0];

  const ok = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !ok) {
    // Mismo mensaje en ambos casos: no revelamos si el usuario existe
    throw new HttpError(401, "Correo, usuario o contraseña incorrectos.");
  }

  const usuario = toUsuario(row);
  res.json({ token: signToken(usuario), usuario });
}

/** GET /api/auth/me  — valida el token guardado en el navegador y devuelve el perfil */
export async function me(req, res) {
  const { rows } = await query(
    `SELECT id, email, username, creado_en FROM usuarios WHERE id = $1`,
    [req.user.id]
  );
  if (!rows[0]) throw new HttpError(401, "La cuenta de esta sesión ya no existe.");
  res.json({ usuario: toUsuario(rows[0]) });
}
