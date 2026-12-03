import { apiFetch } from "./api.js";

/** Compra simulada. payload: { tipo: "individual", contenidoId } | { tipo: "mensual" | "anual" } */
export function createCompra(payload) {
  return apiFetch("/compras", { method: "POST", body: payload, auth: true });
}

/** { membresia, contenidosComprados } del usuario autenticado */
export function getAcceso(userId) {
  return apiFetch(`/usuarios/${userId}/acceso`, { auth: true });
}

/** { total, totalGastado, compras: [...] } */
export function getHistorial(userId) {
  return apiFetch(`/usuarios/${userId}/compras`, { auth: true });
}
