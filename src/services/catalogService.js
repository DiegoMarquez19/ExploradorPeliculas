import { apiFetch } from "./api.js";

/**
 * El backend responde en español (titulo, genero, imagenUrl…).
 * Aquí lo convertimos a la forma que ya usan los componentes
 * (title, genre, image…), así MovieCard y MovieModal no cambian.
 */
export function toMovie(c) {
  return {
    id: c.id,
    title: c.titulo,
    type: c.tipo,
    genre: c.genero,
    year: c.anio,
    duration: c.duracionMin ? `${c.duracionMin} min` : null,
    seasons: c.temporadas,
    image: c.imagenUrl,
    synopsis: c.sinopsis,
    price: c.precio,
  };
}

/** filtros: { q, tipo: "todas"|"pelicula"|"serie", genero: "todos"|nombre } */
export async function getContenidos(filtros = {}, signal) {
  const data = await apiFetch("/contenidos", { query: filtros, signal });
  return data.contenidos.map(toMovie);
}

export async function getContenido(id) {
  const data = await apiFetch(`/contenidos/${id}`);
  return toMovie(data.contenido);
}

export async function getGeneros() {
  const data = await apiFetch("/generos");
  return data.generos.map((g) => g.nombre);
}

export async function getPlanes() {
  const data = await apiFetch("/planes");
  return data.planes;
}
