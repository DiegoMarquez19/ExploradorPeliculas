import { apiFetch } from "./api.js";

export function login(identifier, password) {
  return apiFetch("/auth/login", { method: "POST", body: { identifier, password } });
}

export function register({ email, username, password }) {
  return apiFetch("/auth/register", { method: "POST", body: { email, username, password } });
}

export async function me() {
  const data = await apiFetch("/auth/me", { auth: true });
  return data.usuario;
}
