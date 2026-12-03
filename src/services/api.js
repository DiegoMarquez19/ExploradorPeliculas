/*
 * Cliente HTTP centralizado con fetch().
 * - Toma la URL de la API de VITE_API_URL (.env del frontend).
 * - Agrega "Authorization: Bearer <token>" a las rutas privadas.
 * - Convierte las respuestas de error en ApiError con el mensaje del backend.
 */

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const TOKEN_KEY = "cinepolito:token";

/** Evento que avisa al AuthContext que el token ya no sirve (expiró o fue revocado). */
export const AUTH_EXPIRED_EVENT = "cinepolito:auth-expired";

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

let token = readToken();

export const getToken = () => token;

export function setToken(value) {
  token = value || null;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* sin almacenamiento: la sesión dura lo que dure la pestaña */
  }
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details || null;
  }
}

/**
 * apiFetch("/contenidos", { query: { q: "dune" } })
 * apiFetch("/compras", { method: "POST", body: {...}, auth: true })
 */
export async function apiFetch(path, { method = "GET", body, query, auth = false, signal } = {}) {
  // El segundo argumento permite usar también una ruta relativa como VITE_API_URL=/api
  const url = new URL(API_URL + path, window.location.origin);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
    }
  }

  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    if (!token) throw new ApiError("Necesitas iniciar sesión para continuar.", 401);
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("No se pudo conectar con el servidor. Revisa tu conexión o que la API esté encendida.", 0);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(data?.error || `Error ${res.status} del servidor.`, res.status, data?.detalles);
  }
  return data;
}
