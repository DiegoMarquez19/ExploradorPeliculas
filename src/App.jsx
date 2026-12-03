import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./context/AuthContext.jsx";
import useAccess from "./hooks/useAccess.js";
import useCatalog from "./hooks/useCatalog.js";
import useFavorites from "./hooks/useFavorites.js";
import AuthModal from "./components/AuthModal.jsx";
import FavoritesView from "./components/FavoritesView.jsx";
import FilterBar from "./components/FilterBar.jsx";
import MovieGrid from "./components/MovieGrid.jsx";
import MovieModal from "./components/MovieModal.jsx";
import Navbar from "./components/Navbar.jsx";
import PurchaseModal from "./components/PurchaseModal.jsx";
import PurchasesView from "./components/PurchasesView.jsx";

export default function App() {
  const { user, logout } = useAuth();
  const [view, setView] = useState("explorar"); // explorar | favoritos | compras
  const [query, setQuery] = useState("");
  const [type, setType] = useState("todas");
  const [genre, setGenre] = useState("todos");
  const [selectedId, setSelectedId] = useState(null);
  const [authModal, setAuthModal] = useState(null); // null | { mode, reason }
  const [purchase, setPurchase] = useState(null); // null | { mode: "individual", movie } | { mode: "membresia" }
  const [notice, setNotice] = useState(null);
  const pendingAction = useRef(null); // lo que el usuario quería hacer antes de iniciar sesión

  const catalog = useCatalog({ query, type, genre });
  const { favorites, toggleFavorite, isFavorite } = useFavorites();
  const access = useAccess();

  const notify = useCallback((text, kind = "info") => setNotice({ text, kind, id: Date.now() }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3800);
    return () => clearTimeout(t);
  }, [notice]);

  /** Ejecuta `action` si hay sesión; si no, abre el login y la ejecuta al entrar. */
  const requireLogin = useCallback(
    (action, reason) => {
      if (user) return action();
      pendingAction.current = action;
      setAuthModal({ mode: "login", reason });
    },
    [user]
  );

  const handleAuthSuccess = (u) => {
    setAuthModal(null);
    notify(`Hola, ${u.username}`, "success");
    const action = pendingAction.current;
    pendingAction.current = null;
    action?.();
  };

  const handleToggleFavorite = (id) =>
    requireLogin(
      () => toggleFavorite(id).catch((err) => notify(err.message, "error")),
      "Inicia sesión para guardar tus favoritos."
    );

  const openBuy = (movie) =>
    requireLogin(() => setPurchase({ mode: "individual", movie }), "Inicia sesión para comprar este título.");

  const openMembership = () =>
    requireLogin(() => setPurchase({ mode: "membresia" }), "Inicia sesión para suscribirte.");

  const handleLogout = () => {
    logout();
    setPurchase(null);
    if (view === "compras") setView("explorar");
    notify("Sesión cerrada");
  };

  const favoriteItems = useMemo(
    () => favorites.map((id) => catalog.byId.get(id)).filter(Boolean),
    [favorites, catalog.byId]
  );

  const selected = catalog.byId.get(selectedId) ?? null;
  const filtered = catalog.items;

  const resetFilters = () => {
    setQuery("");
    setType("todas");
    setGenre("todos");
  };

  const loginPrompt = (title, text) => (
    <div className="empty glass">
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="btn-primary" onClick={() => setAuthModal({ mode: "login" })}>Iniciar sesión</button>
    </div>
  );

  const renderExplore = () => {
    if (catalog.status === "loading") {
      return <p className="results-count" aria-live="polite">Cargando catálogo… (si el servidor estaba en reposo puede tardar unos segundos)</p>;
    }
    if (catalog.status === "error") {
      return (
        <div className="empty glass">
          <h2>No pudimos cargar el catálogo</h2>
          <p>{catalog.error}</p>
          <button className="btn-primary" onClick={catalog.reload}>Reintentar</button>
        </div>
      );
    }
    return (
      <>
        <FilterBar
          type={type}
          onTypeChange={setType}
          genres={catalog.genres}
          genre={genre}
          onGenreChange={setGenre}
        />

        <p className="results-count" aria-live="polite">
          {catalog.searching ? "Buscando…" : `${filtered.length} ${filtered.length === 1 ? "título" : "títulos"}`}
          {catalog.searchError && ` · ${catalog.searchError}`}
        </p>

        {filtered.length > 0 ? (
          <MovieGrid
            items={filtered}
            isFavorite={isFavorite}
            accessFor={access.accessFor}
            onOpen={setSelectedId}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : (
          <div className="empty glass">
            <h2>Sin resultados</h2>
            <p>Ningún título coincide con tu búsqueda y filtros actuales.</p>
            <button className="btn-primary" onClick={resetFilters}>Limpiar filtros</button>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <span className="orb orb--a" />
        <span className="orb orb--b" />
        <span className="orb orb--c" />
      </div>

      <div className="shell">
        <Navbar
          view={view}
          onViewChange={setView}
          favoritesCount={favorites.length}
          query={query}
          onQueryChange={setQuery}
          user={user}
          isMember={Boolean(access.membership?.activa)}
          onLogin={() => setAuthModal({ mode: "login" })}
          onLogout={handleLogout}
        />

        <main className="main">
          {view === "explorar" && renderExplore()}

          {view === "favoritos" &&
            (user ? (
              <FavoritesView
                items={favoriteItems}
                isFavorite={isFavorite}
                accessFor={access.accessFor}
                onOpen={setSelectedId}
                onToggleFavorite={handleToggleFavorite}
                onExplore={() => setView("explorar")}
              />
            ) : (
              loginPrompt("Tus favoritos te esperan", "Inicia sesión para guardar películas y series en tu cuenta.")
            ))}

          {view === "compras" &&
            (user ? (
              <PurchasesView
                user={user}
                membership={access.membership}
                ownedIds={access.ownedIds}
                byId={catalog.byId}
                version={access.version}
                isFavorite={isFavorite}
                accessFor={access.accessFor}
                onOpen={setSelectedId}
                onToggleFavorite={handleToggleFavorite}
                onSubscribe={openMembership}
                onExplore={() => setView("explorar")}
              />
            ) : (
              loginPrompt("Mis compras", "Inicia sesión para ver tu historial de compras y tu membresía.")
            ))}
        </main>
      </div>

      {selected && (
        <MovieModal
          movie={selected}
          isFavorite={isFavorite(selected.id)}
          access={access.accessFor(selected.id)}
          onClose={() => setSelectedId(null)}
          onToggleFavorite={handleToggleFavorite}
          onBuy={openBuy}
          onSubscribe={openMembership}
        />
      )}

      {purchase && user && (
        <PurchaseModal
          mode={purchase.mode}
          movie={purchase.movie}
          plans={access.plans}
          membership={access.membership}
          onConfirm={access.buy}
          onClose={() => setPurchase(null)}
          onGoToPurchases={() => {
            setPurchase(null);
            setSelectedId(null);
            setView("compras");
          }}
        />
      )}

      {authModal && (
        <AuthModal
          initialMode={authModal.mode}
          reason={authModal.reason}
          onClose={() => {
            pendingAction.current = null;
            setAuthModal(null);
          }}
          onSuccess={handleAuthSuccess}
        />
      )}

      {notice && (
        <div key={notice.id} className={`toast glass toast--${notice.kind}`} role="status">
          {notice.text}
        </div>
      )}
    </>
  );
}
