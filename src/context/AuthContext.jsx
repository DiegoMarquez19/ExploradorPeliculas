import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AUTH_EXPIRED_EVENT, getToken, setToken } from "../services/api.js";
import * as authService from "../services/authService.js";

const AuthContext = createContext(null);

/**
 * Estado de autenticación de toda la app.
 * - El JWT se guarda en localStorage (services/api.js) y se manda como Bearer.
 * - Al abrir la app se valida el token con GET /auth/me.
 * - Si cualquier petición privada responde 401, se cierra la sesión sola.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    authService
      .me()
      .then((u) => !cancelled && setUser(u))
      .catch(() => {
        /* 401: api.js ya borró el token. Sin red: lo conservamos para el siguiente intento. */
      })
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (identifier, password) => {
    const { token, usuario } = await authService.login(identifier, password);
    setToken(token);
    setUser(usuario);
    return usuario;
  }, []);

  const register = useCallback(async (datos) => {
    const { token, usuario } = await authService.register(datos);
    setToken(token);
    setUser(usuario);
    return usuario;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), checking, login, register, logout }),
    [user, checking, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
