import { HttpError } from "../utils/httpError.js";

/*
 * Validación de entrada del lado del servidor.
 * Cada esquema recibe el objeto crudo (body, params o query) y devuelve
 * { value, errors }. Si hay errores se responde 400 con el detalle por campo;
 * si no, los datos limpios quedan en req.valid.body / req.valid.params / req.valid.query.
 * (En Express 5 req.query es de solo lectura, por eso usamos req.valid.)
 */
export function validate(schemas) {
  return (req, _res, next) => {
    req.valid = req.valid || {};
    const allErrors = {};
    for (const part of ["params", "query", "body"]) {
      if (!schemas[part]) continue;
      const source = req[part];
      if (part === "body" && (source === null || typeof source !== "object" || Array.isArray(source))) {
        throw new HttpError(400, "El cuerpo de la petición debe ser un objeto JSON.");
      }
      const { value, errors } = schemas[part](source || {});
      Object.assign(allErrors, errors);
      req.valid[part] = value;
    }
    if (Object.keys(allErrors).length > 0) {
      throw new HttpError(400, "Datos inválidos.", allErrors);
    }
    next();
  };
}

// ---------------------------------------------------------------------
// Reglas reutilizables
// ---------------------------------------------------------------------
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_RE = /^[A-Za-z0-9_.]{3,30}$/;
export const TIPOS_COMPRA = ["individual", "mensual", "anual"];
export const TIPOS_CONTENIDO = ["pelicula", "serie"];

const isString = (v) => typeof v === "string";

function positiveInt(raw) {
  // Acepta 5 o "5", rechaza "5abc", "1.5", "-3", true…
  if (typeof raw === "number" && Number.isInteger(raw) && raw > 0 && raw <= 2_147_483_647) return raw;
  if (isString(raw) && /^[1-9]\d{0,9}$/.test(raw)) {
    const n = Number(raw);
    return n <= 2_147_483_647 ? n : null;
  }
  return null;
}

// ---------------------------------------------------------------------
// Esquemas
// ---------------------------------------------------------------------
export function registerSchema(body) {
  const errors = {};
  const { email, username, password } = body;

  if (!isString(email) || !email.trim()) errors.email = "El correo es obligatorio.";
  else if (email.trim().length > 254 || !EMAIL_RE.test(email.trim())) errors.email = "El correo no tiene un formato válido.";

  if (!isString(username) || !username.trim()) errors.username = "El nombre de usuario es obligatorio.";
  else if (!USERNAME_RE.test(username.trim()))
    errors.username = "Usa de 3 a 30 caracteres: letras, números, punto o guion bajo.";

  if (!isString(password) || password.length === 0) errors.password = "La contraseña es obligatoria.";
  else if (password.length < 8) errors.password = "La contraseña debe tener al menos 8 caracteres.";
  else if (Buffer.byteLength(password, "utf8") > 72) errors.password = "La contraseña es demasiado larga (máximo 72 bytes).";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = "La contraseña debe incluir al menos una letra y un número.";

  return {
    errors,
    value: {
      email: isString(email) ? email.trim().toLowerCase() : "",
      username: isString(username) ? username.trim() : "",
      password: isString(password) ? password : "",
    },
  };
}

export function loginSchema(body) {
  const errors = {};
  // Se puede iniciar sesión con el correo o con el nombre de usuario
  const identifier = body.identifier ?? body.email ?? body.username;
  const { password } = body;

  if (!isString(identifier) || !identifier.trim()) errors.identifier = "Escribe tu correo o nombre de usuario.";
  else if (identifier.trim().length > 254) errors.identifier = "El correo o usuario es demasiado largo.";

  if (!isString(password) || password.length === 0) errors.password = "La contraseña es obligatoria.";
  else if (Buffer.byteLength(password, "utf8") > 72) errors.password = "La contraseña es demasiado larga.";

  return {
    errors,
    value: { identifier: isString(identifier) ? identifier.trim() : "", password: isString(password) ? password : "" },
  };
}

export function compraSchema(body) {
  const errors = {};
  const { tipo } = body;
  const contenidoIdRaw = body.contenidoId ?? body.contenido_id;
  let contenidoId = null;

  if (!isString(tipo) || !TIPOS_COMPRA.includes(tipo)) {
    errors.tipo = `La modalidad de compra debe ser una de: ${TIPOS_COMPRA.join(", ")}.`;
  } else if (tipo === "individual") {
    contenidoId = positiveInt(contenidoIdRaw);
    if (contenidoId === null) errors.contenidoId = "Para una compra individual indica un contenidoId entero positivo.";
  } else if (contenidoIdRaw !== undefined && contenidoIdRaw !== null) {
    errors.contenidoId = "Una membresía no lleva contenidoId: da acceso a todo el catálogo.";
  }

  return { errors, value: { tipo, contenidoId } };
}

export function catalogQuerySchema(q) {
  const errors = {};
  const value = { q: "", tipo: null, genero: null };

  if (q.q !== undefined) {
    if (!isString(q.q)) errors.q = "El texto de búsqueda debe ser texto.";
    else if (q.q.length > 100) errors.q = "La búsqueda admite máximo 100 caracteres.";
    else value.q = q.q.trim();
  }
  if (q.tipo !== undefined && q.tipo !== "" && q.tipo !== "todas") {
    if (!isString(q.tipo) || !TIPOS_CONTENIDO.includes(q.tipo)) errors.tipo = "El tipo debe ser pelicula, serie o todas.";
    else value.tipo = q.tipo;
  }
  if (q.genero !== undefined && q.genero !== "" && q.genero !== "todos") {
    if (!isString(q.genero) || q.genero.length > 40) errors.genero = "Género inválido.";
    else value.genero = q.genero.trim();
  }
  return { errors, value };
}

/** Valida que ciertos parámetros de ruta sean enteros positivos: idParams("id", "contenidoId"). */
export function idParams(...names) {
  return (params) => {
    const errors = {};
    const value = {};
    for (const name of names) {
      const n = positiveInt(params[name]);
      if (n === null) errors[name] = `El parámetro ${name} debe ser un entero positivo.`;
      value[name] = n;
    }
    return { errors, value };
  };
}
