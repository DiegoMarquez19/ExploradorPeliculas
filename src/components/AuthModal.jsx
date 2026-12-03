import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import useDialog from "../hooks/useDialog.js";
import { CloseIcon, FilmIcon } from "./Icons.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[A-Za-z0-9_.]{3,30}$/;

// Mismas reglas que el servidor: aquí solo sirven para avisar antes de enviar.
// La validación que manda es la del backend.
function validateForm(mode, f) {
  const e = {};
  if (mode === "login") {
    if (!f.identifier.trim()) e.identifier = "Escribe tu correo o nombre de usuario.";
    if (!f.password) e.password = "Escribe tu contraseña.";
    return e;
  }
  if (!EMAIL_RE.test(f.email.trim())) e.email = "Escribe un correo válido.";
  if (!USERNAME_RE.test(f.username.trim())) e.username = "De 3 a 30 caracteres: letras, números, punto o guion bajo.";
  if (f.password.length < 8) e.password = "Mínimo 8 caracteres.";
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "Incluye al menos una letra y un número.";
  if (f.confirm !== f.password) e.confirm = "Las contraseñas no coinciden.";
  return e;
}

const MODES = [
  { value: "login", label: "Iniciar sesión" },
  { value: "register", label: "Crear cuenta" },
];

export default function AuthModal({ initialMode = "login", reason, onClose, onSuccess }) {
  useDialog(onClose);
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ identifier: "", email: "", username: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setServerError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateForm(mode, form);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const user =
        mode === "login"
          ? await login(form.identifier.trim(), form.password)
          : await register({ email: form.email.trim(), username: form.username.trim(), password: form.password });
      onSuccess(user);
    } catch (err) {
      // Errores por campo que manda el backend (400/409) se muestran bajo cada input
      if (err.details) setErrors(err.details);
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  const field = (name, label, props = {}) => (
    <label className={`field ${errors[name] ? "has-error" : ""}`}>
      <span className="field__label">{label}</span>
      <input
        className="field__input"
        value={form[name]}
        onChange={set(name)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...props}
      />
      {errors[name] && <span id={`${name}-error`} className="field__error">{errors[name]}</span>}
    </label>
  );

  return (
    <div className="overlay overlay--top" onClick={onClose}>
      <div className="sheet glass" role="dialog" aria-modal="true" aria-labelledby="auth-title"
           onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Cerrar"><CloseIcon /></button>

        <div className="sheet__head">
          <span className="navbar__logo"><FilmIcon /></span>
          <h2 id="auth-title" className="sheet__title">
            {mode === "login" ? "Bienvenido de vuelta" : "Crea tu cuenta"}
          </h2>
          <p className="sheet__subtitle">
            {reason || (mode === "login" ? "Inicia sesión para comprar y guardar favoritos." : "Es gratis y toma menos de un minuto.")}
          </p>
        </div>

        <div className="segmented glass sheet__switch" role="tablist" aria-label="Modo">
          {MODES.map((m) => (
            <button key={m.value} type="button" role="tab" aria-selected={mode === m.value}
                    className={`segmented__btn ${mode === m.value ? "is-active" : ""}`}
                    onClick={() => switchMode(m.value)}>
              {m.label}
            </button>
          ))}
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          {mode === "login" ? (
            <>
              {field("identifier", "Correo o usuario", { type: "text", autoComplete: "username", autoFocus: true })}
              {field("password", "Contraseña", { type: "password", autoComplete: "current-password" })}
            </>
          ) : (
            <>
              {field("email", "Correo electrónico", { type: "email", autoComplete: "email", autoFocus: true })}
              {field("username", "Nombre de usuario", { type: "text", autoComplete: "username", maxLength: 30 })}
              {field("password", "Contraseña", { type: "password", autoComplete: "new-password" })}
              {field("confirm", "Confirmar contraseña", { type: "password", autoComplete: "new-password" })}
            </>
          )}

          {serverError && <p className="alert" role="alert">{serverError}</p>}

          <button className="btn-buy btn-block" type="submit" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? "Un momento…" : mode === "login" ? "Entrar" : "Crear cuenta"}
          </button>
        </form>
      </div>
    </div>
  );
}
