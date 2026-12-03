import { useCallback, useEffect, useMemo, useState } from "react";
import { getHistorial } from "../services/purchaseService.js";
import { formatDate, formatDateTime, formatMoney } from "../utils/format.js";
import { BagIcon, CrownIcon } from "./Icons.jsx";
import MovieGrid from "./MovieGrid.jsx";
import Poster from "./Poster.jsx";

const TIPO_LABEL = { individual: "Compra individual", mensual: "Membresía mensual", anual: "Membresía anual" };
const ESTADO_LABEL = { completada: "Completada", pendiente: "Pendiente", fallida: "Fallida", reembolsada: "Reembolsada" };

/** Historial de compras + estado de la membresía del usuario autenticado. */
export default function PurchasesView({
  user, membership, ownedIds, byId, version,
  isFavorite, onOpen, onToggleFavorite, accessFor, onSubscribe, onExplore,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getHistorial(user.id));
    } catch (err) {
      setError(err.message);
    }
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load, version]);

  const ownedItems = useMemo(() => ownedIds.map((id) => byId.get(id)).filter(Boolean), [ownedIds, byId]);

  return (
    <>
      <h2 className="section-title">Mis compras {data && <span>{data.total}</span>}</h2>

      <section className={`membership glass ${membership?.activa ? "is-active" : ""}`} aria-label="Membresía">
        <span className="membership__icon"><CrownIcon /></span>
        <div className="membership__body">
          {membership?.activa ? (
            <>
              <p className="eyebrow">Membresía activa</p>
              <h3 className="membership__title">{membership.planNombre}</h3>
              <p className="membership__text">
                Acceso a todo el catálogo hasta el <strong>{formatDate(membership.hasta)}</strong>
                {membership.renovacionesProgramadas > 0 &&
                  ` · incluye ${membership.renovacionesProgramadas} periodo(s) ya pagado(s)`}
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow">Sin membresía</p>
              <h3 className="membership__title">Desbloquea todo el catálogo</h3>
              <p className="membership__text">
                {membership?.ultimaVencida
                  ? `Tu membresía ${membership.ultimaVencida.plan} venció el ${formatDate(membership.ultimaVencida.vencioEl)}.`
                  : "Con una membresía mensual o anual ves cualquier película o serie."}
              </p>
            </>
          )}
        </div>
        <button className="btn-buy" onClick={onSubscribe}>
          {membership?.activa ? "Extender" : "Ver planes"}
        </button>
      </section>

      {error && (
        <div className="empty glass">
          <h2>No pudimos cargar tu historial</h2>
          <p>{error}</p>
          <button className="btn-primary" onClick={load}>Reintentar</button>
        </div>
      )}

      {!error && !data && <p className="results-count">Cargando historial…</p>}

      {data && data.total === 0 && (
        <div className="empty glass">
          <h2>Aún no tienes compras</h2>
          <p>Compra un título o suscríbete para verlo aquí.</p>
          <button className="btn-primary" onClick={onExplore}>Explorar el catálogo</button>
        </div>
      )}

      {data && data.total > 0 && (
        <>
          <div className="stats">
            <div className="stat glass"><span>Transacciones</span><strong>{data.total}</strong></div>
            <div className="stat glass"><span>Títulos comprados</span><strong>{ownedIds.length}</strong></div>
            <div className="stat glass"><span>Total gastado</span><strong>{formatMoney(data.totalGastado)}</strong></div>
          </div>

          <h3 className="subsection-title">Historial</h3>
          <ul className="tx-list">
            {data.compras.map((c) => (
              <li key={c.id} className="tx glass">
                <div className="tx__thumb">
                  {c.contenido ? (
                    <Poster src={c.contenido.imagenUrl} title={c.contenido.titulo} />
                  ) : (
                    <span className="tx__icon"><CrownIcon /></span>
                  )}
                </div>
                <div className="tx__main">
                  <p className="tx__title">{c.contenido ? c.contenido.titulo : c.plan?.nombre}</p>
                  <p className="tx__meta">
                    {TIPO_LABEL[c.tipo]} · {formatDateTime(c.fecha)}
                    {c.vigenciaFin && ` · vigente del ${formatDate(c.vigenciaInicio)} al ${formatDate(c.vigenciaFin)}`}
                  </p>
                  <p className="tx__ref mono">{c.referencia}</p>
                </div>
                <div className="tx__side">
                  <strong className="tx__amount">{formatMoney(c.monto)}</strong>
                  <span className={`status status--${c.estado}`}>{ESTADO_LABEL[c.estado] ?? c.estado}</span>
                </div>
              </li>
            ))}
          </ul>

          {ownedItems.length > 0 && (
            <>
              <h3 className="subsection-title"><BagIcon /> Tus títulos</h3>
              <MovieGrid items={ownedItems} isFavorite={isFavorite} onOpen={onOpen}
                         onToggleFavorite={onToggleFavorite} accessFor={accessFor} />
            </>
          )}
        </>
      )}
    </>
  );
}
