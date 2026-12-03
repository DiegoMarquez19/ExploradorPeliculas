import { query } from "../config/db.js";
import { getAcceso, getMembresia } from "../services/accessService.js";
import { HttpError } from "../utils/httpError.js";
import { toUsuario } from "../utils/serializers.js";

/** GET /api/usuarios/:id  — perfil privado (sin password_hash) */
export async function getUsuario(req, res) {
  const { rows } = await query(
    `SELECT id, email, username, creado_en FROM usuarios WHERE id = $1`,
    [req.valid.params.id]
  );
  if (!rows[0]) throw new HttpError(404, "El usuario no existe.");
  res.json({ usuario: toUsuario(rows[0]) });
}

/** GET /api/usuarios/:id/membresia */
export async function getMembresiaUsuario(req, res) {
  res.json({ membresia: await getMembresia(req.valid.params.id) });
}

/** GET /api/usuarios/:id/acceso  — membresía + IDs comprados (para los distintivos de las tarjetas) */
export async function getAccesoUsuario(req, res) {
  res.json(await getAcceso(req.valid.params.id));
}
