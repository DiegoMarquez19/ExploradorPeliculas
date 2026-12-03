import useDialog from "../hooks/useDialog.js";
import { formatMoney } from "../utils/format.js";
import { CheckIcon, CloseIcon, CrownIcon, HeartIcon } from "./Icons.jsx";
import Poster from "./Poster.jsx";

/**
 * access: "comprado" | "membresia" | null
 * onBuy(movie): abre el modal de compra individual
 * onSubscribe(): abre el modal de membresías
 */
export default function MovieModal({ movie, isFavorite, access, onClose, onToggleFavorite, onBuy, onSubscribe }) {
  // Cerrar con Escape y bloquear el scroll del fondo mientras está abierto
  useDialog(onClose);

  const isSerie = movie.type === "serie";

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal glass" role="dialog" aria-modal="true"
           aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Cerrar">
          <CloseIcon />
        </button>

        <div className="modal__poster">
          <Poster src={movie.image} title={movie.title} />
        </div>

        <div className="modal__info">
          <div className="modal__tags">
            <span className="badge glass">{isSerie ? "Serie" : "Película"}</span>
            <span className="badge glass">{movie.genre}</span>
          </div>

          <h2 id="modal-title" className="modal__title">{movie.title}</h2>

          <dl className="facts">
            <div><dt>Año</dt><dd>{movie.year}</dd></div>
            <div>
              <dt>{isSerie ? "Temporadas" : "Duración"}</dt>
              <dd>{isSerie ? movie.seasons : movie.duration}</dd>
            </div>
            <div><dt>Género</dt><dd>{movie.genre}</dd></div>
            {!access && movie.price != null && (
              <div><dt>Precio</dt><dd>{formatMoney(movie.price)}</dd></div>
            )}
          </dl>

          <p className="modal__synopsis">{movie.synopsis}</p>

          {access && (
            <p className={`access-pill access-pill--${access}`} role="status">
              {access === "comprado" ? <CheckIcon /> : <CrownIcon />}
              {access === "comprado" ? "Ya es tuyo · disponible sin límite" : "Incluido en tu membresía"}
            </p>
          )}

          <div className="modal__actions">
            {!access && (
              <>
                <button className="btn-buy" onClick={() => onBuy(movie)}>
                  Comprar · {formatMoney(movie.price)}
                </button>
                <button className="btn-primary" onClick={onSubscribe}>
                  <CrownIcon /> Ver membresías
                </button>
              </>
            )}

            <button className={`btn-fav ${isFavorite ? "is-on" : ""}`}
                    aria-pressed={isFavorite} onClick={() => onToggleFavorite(movie.id)}>
              <HeartIcon filled={isFavorite} />
              {isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
