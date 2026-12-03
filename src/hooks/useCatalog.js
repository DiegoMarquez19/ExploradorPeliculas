import { useCallback, useEffect, useMemo, useState } from "react";
import { getContenidos, getGeneros } from "../services/catalogService.js";

/**
 * Catálogo desde la API.
 * - `all`: catálogo completo (se carga una vez; lo usan Favoritos, Mis compras y el modal).
 * - `items`: resultado de búsqueda/filtros, consultado al backend
 *   (con un pequeño retraso mientras el usuario escribe para no saturar la API).
 */
export default function useCatalog({ query, type, genre }) {
  const [all, setAll] = useState([]);
  const [genres, setGenres] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const load = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const [items, gens] = await Promise.all([getContenidos(), getGeneros()]);
      setAll(items);
      setGenres(gens);
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const q = query.trim();
  const isFiltered = q !== "" || type !== "todas" || genre !== "todos";

  useEffect(() => {
    if (!isFiltered || status !== "ready") {
      setResults(null);
      setSearchError(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await getContenidos({ q, tipo: type, genero: genre }, controller.signal);
        setResults(data);
        setSearchError(null);
      } catch (err) {
        if (err.name !== "AbortError") setSearchError(err.message);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, q ? 250 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, type, genre, isFiltered, status]);

  const byId = useMemo(() => new Map(all.map((m) => [m.id, m])), [all]);

  return {
    all,
    byId,
    genres,
    items: isFiltered ? results ?? all : all,
    status,
    error,
    searching,
    searchError,
    reload: load,
  };
}
