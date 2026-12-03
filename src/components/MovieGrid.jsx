import MovieCard from "./MovieCard.jsx";

const noAccess = () => null;

export default function MovieGrid({ items, isFavorite, onOpen, onToggleFavorite, accessFor = noAccess }) {
  return (
    <div className="grid">
      {items.map((movie) => (
        <MovieCard key={movie.id} movie={movie} isFavorite={isFavorite(movie.id)}
                   access={accessFor(movie.id)}
                   onOpen={onOpen} onToggleFavorite={onToggleFavorite} />
      ))}
    </div>
  );
}
