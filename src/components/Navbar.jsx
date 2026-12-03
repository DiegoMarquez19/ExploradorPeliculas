import { BagIcon, CrownIcon, FilmIcon, HeartIcon, LogoutIcon, UserIcon } from "./Icons.jsx";
import SearchBar from "./SearchBar.jsx";

export default function Navbar({
  view, onViewChange, favoritesCount, query, onQueryChange,
  user, isMember, onLogin, onLogout,
}) {
  return (
    <header className="navbar glass">
      <div className="navbar__brand">
        <span className="navbar__logo"><FilmIcon /></span>
        <span className="navbar__name">CinePolito</span>
      </div>

      {view === "explorar" && <SearchBar value={query} onChange={onQueryChange} />}

      <nav className="navbar__tabs" aria-label="Secciones">
        <button className={`tab ${view === "explorar" ? "is-active" : ""}`}
                aria-pressed={view === "explorar"} onClick={() => onViewChange("explorar")}>
          Explorar
        </button>
        <button className={`tab ${view === "favoritos" ? "is-active" : ""}`}
                aria-pressed={view === "favoritos"} onClick={() => onViewChange("favoritos")}>
          <HeartIcon filled={view === "favoritos"} />
          Favoritos
          {favoritesCount > 0 && <span className="tab__badge">{favoritesCount}</span>}
        </button>
        <button className={`tab ${view === "compras" ? "is-active" : ""}`}
                aria-pressed={view === "compras"} onClick={() => onViewChange("compras")}>
          <BagIcon />
          Mis compras
        </button>
      </nav>

      <div className="navbar__user">
        {user ? (
          <>
            <span className="user-chip" title={user.email}>
              <span className="user-chip__avatar" aria-hidden="true">{user.username.charAt(0).toUpperCase()}</span>
              <span className="user-chip__name">{user.username}</span>
              {isMember && (
                <span className="user-chip__member" title="Membresía activa"><CrownIcon /></span>
              )}
            </span>
            <button className="icon-btn" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
              <LogoutIcon />
            </button>
          </>
        ) : (
          <button className="btn-login" onClick={onLogin}>
            <UserIcon /> Iniciar sesión
          </button>
        )}
      </div>
    </header>
  );
}
