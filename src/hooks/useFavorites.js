import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { addFavorito, getFavoritos, removeFavorito } from "../services/favoritesService.js";

/**
 * Favoritos del usuario guardados en PostgreSQL (antes en localStorage).
 * Misma interfaz que la versión anterior: { favorites, toggleFavorite, isFavorite }.
 * Sin sesión la lista está vacía; App pide iniciar sesión antes de marcar uno.
 */
export default function useFavorites() {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);

  const refresh = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      return;
    }
    try {
      setFavorites(await getFavoritos());
    } catch {
      /* si falla la red se mantiene la lista actual */
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Siempre la versión más reciente: un toggle pedido antes de iniciar sesión
  // se ejecuta justo después del login y debe sincronizar con el usuario nuevo.
  const latest = useRef({ favorites, refresh });
  latest.current = { favorites, refresh };

  const toggleFavorite = useCallback(
    async (id) => {
      const wasFavorite = latest.current.favorites.includes(id);
      // Actualización optimista: el corazón responde al instante
      setFavorites((prev) => (wasFavorite ? prev.filter((f) => f !== id) : [id, ...prev]));
      try {
        if (wasFavorite) await removeFavorito(id);
        else await addFavorito(id);
      } finally {
        // Se sincroniza con el servidor (también revierte si la petición falló)
        await latest.current.refresh();
      }
    },
    []
  );

  const isFavorite = useCallback((id) => favorites.includes(id), [favorites]);

  return { favorites, toggleFavorite, isFavorite };
}
