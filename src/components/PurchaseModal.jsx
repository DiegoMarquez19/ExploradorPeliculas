import { useState } from "react";
import useDialog from "../hooks/useDialog.js";
import { formatDate, formatMoney } from "../utils/format.js";
import { CheckIcon, CloseIcon, CrownIcon, LockIcon } from "./Icons.jsx";
import Poster from "./Poster.jsx";

/**
 * Flujo de compra SIMULADA en tres pasos: revisar → procesando → listo (o error).
 *  mode = "individual": compra de `movie`
 *  mode = "membresia":  elección entre los planes mensual y anual
 * No se piden datos de tarjeta: el servidor registra la transacción con monto calculado por él.
 */
export default function PurchaseModal({ mode, movie, plans, membership, onClose, onConfirm, onGoToPurchases }) {
  useDialog(onClose);
  const [plan, setPlan] = useState("anual");
  const [step, setStep] = useState("review"); // review | processing | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const isIndividual = mode === "individual";
  const selectedPlan = plans.find((p) => p.codigo === plan);
  const mensual = plans.find((p) => p.codigo === "mensual");
  const anual = plans.find((p) => p.codigo === "anual");
  const ahorro = mensual && anual ? Math.round((1 - anual.precio / (mensual.precio * 12)) * 100) : 0;
  const total = isIndividual ? movie.price : selectedPlan?.precio ?? 0;

  const confirm = async () => {
    setStep("processing");
    setError(null);
    try {
      // Pequeña pausa para que el "procesando pago" se perciba; la compra ocurre en el servidor
      const [compra] = await Promise.all([
        onConfirm(isIndividual ? { tipo: "individual", contenidoId: movie.id } : { tipo: plan }),
        new Promise((r) => setTimeout(r, 900)),
      ]);
      setResult(compra);
      setStep("done");
    } catch (err) {
      setError(err.message);
      setStep("error");
    }
  };

  const busy = step === "processing";

  return (
    <div className="overlay overlay--top" onClick={busy ? undefined : onClose}>
      <div className="sheet sheet--wide glass" role="dialog" aria-modal="true" aria-labelledby="purchase-title"
           onClick={(e) => e.stopPropagation()}>
        {!busy && (
          <button className="modal__close" onClick={onClose} aria-label="Cerrar"><CloseIcon /></button>
        )}

        {step === "done" && result ? (
          <div className="purchase-done" role="status">
            <span className="purchase-done__check"><CheckIcon /></span>
            <h2 id="purchase-title" className="sheet__title">¡Compra completada!</h2>
            <p className="sheet__subtitle">
              {result.tipo === "individual"
                ? `${result.contenido?.titulo ?? movie.title} ya es tuyo.`
                : `Tu ${result.plan?.nombre?.toLowerCase() ?? "membresía"} está activa hasta el ${formatDate(result.vigenciaFin)}.`}
            </p>

            <dl className="receipt">
              <div><dt>Folio</dt><dd className="mono">{result.referencia}</dd></div>
              <div><dt>Modalidad</dt><dd>{TIPO_LABEL[result.tipo]}</dd></div>
              <div><dt>Monto</dt><dd>{formatMoney(result.monto)} {result.moneda}</dd></div>
              <div><dt>Estado</dt><dd><span className="status status--completada">Completada</span></dd></div>
            </dl>

            <div className="sheet__actions">
              <button className="btn-primary" onClick={onGoToPurchases}>Ver mis compras</button>
              <button className="btn-buy" onClick={onClose}>Seguir explorando</button>
            </div>
          </div>
        ) : (
          <>
            <div className="sheet__head sheet__head--left">
              <p className="eyebrow">{isIndividual ? "Compra individual" : "Membresía CinePolito"}</p>
              <h2 id="purchase-title" className="sheet__title">
                {isIndividual ? movie.title : "Todo el catálogo, sin límites"}
              </h2>
            </div>

            {isIndividual ? (
              <div className="purchase-item">
                <div className="purchase-item__poster"><Poster src={movie.image} title={movie.title} /></div>
                <div>
                  <p className="purchase-item__meta">
                    {movie.type === "serie" ? "Serie" : "Película"} · {movie.genre} · {movie.year}
                  </p>
                  <p className="purchase-item__text">
                    Acceso permanente a este título, aunque no tengas membresía.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {membership?.activa && (
                  <p className="note">
                    <CrownIcon /> Ya tienes membresía hasta el <strong>{formatDate(membership.hasta)}</strong>.
                    El nuevo periodo empezará cuando termine el actual.
                  </p>
                )}
                <div className="plans" role="radiogroup" aria-label="Elige un plan">
                  {plans.map((p) => (
                    <button key={p.codigo} type="button" role="radio" aria-checked={plan === p.codigo}
                            className={`plan-card glass ${plan === p.codigo ? "is-active" : ""}`}
                            onClick={() => setPlan(p.codigo)} disabled={busy}>
                      {p.codigo === "anual" && ahorro > 0 && <span className="plan-card__tag">Ahorra {ahorro}%</span>}
                      <span className="plan-card__name">{p.codigo === "anual" ? "Anual" : "Mensual"}</span>
                      <span className="plan-card__price">{formatMoney(p.precio)}</span>
                      <span className="plan-card__period">
                        {p.codigo === "anual" ? `por año · ${formatMoney(p.precio / 12)} al mes` : "por mes"}
                      </span>
                      <span className="plan-card__radio" aria-hidden="true"><CheckIcon /></span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <dl className="summary">
              <div>
                <dt>{isIndividual ? "Precio del título" : selectedPlan?.nombre}</dt>
                <dd>{formatMoney(total)}</dd>
              </div>
              <div className="summary__total"><dt>Total</dt><dd>{formatMoney(total)} MXN</dd></div>
            </dl>

            <p className="note note--muted">
              <LockIcon /> Pago simulado con fines académicos: no se solicita ni se guarda ningún dato bancario.
            </p>

            {step === "error" && <p className="alert" role="alert">{error}</p>}

            <button className="btn-buy btn-block" onClick={confirm} disabled={busy || (!isIndividual && !selectedPlan)}>
              {busy ? <><span className="spinner" aria-hidden="true" /> Procesando pago…</> : `Confirmar compra · ${formatMoney(total)}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const TIPO_LABEL = { individual: "Compra individual", mensual: "Membresía mensual", anual: "Membresía anual" };
