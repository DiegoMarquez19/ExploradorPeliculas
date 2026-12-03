import { apiFetch } from "./api.js";

export async function getFavoritos() {
  const data = await apiFetch("/favoritos", { auth: true });
  return data.favoritos;
}

export function addFavorito(contenidoId) {
  return apiFetch(`/favoritos/${contenidoId}`, { method: "PUT", auth: true });
}

export function removeFavorito(contenidoId) {
  return apiFetch(`/favoritos/${contenidoId}`, { method: "DELETE", auth: true });
}
