import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getPlanes } from "../services/catalogService.js";
import { createCompra, getAcceso } from "../services/purchaseService.js";

const EMPTY = { membresia: null, contenidosComprados: [] };

/**
 * Qué puede ver el usuario: títulos comprados + membresía vigente.
 * accessFor(id) devuelve "comprado", "membresia" o null y alimenta los distintivos.
 */
export default function useAccess() {
  const { user } = useAuth();
  const [access, setAccess] = useState(EMPTY);
  const [plans, setPlans] = useState([]);
  const [version, setVersion] = useState(0); // sube con cada compra: Mis compras se recarga

  useEffect(() => {
    getPlanes().then(setPlans).catch(() => setPlans([]));
  }, []);

  const refresh = useCallback(async () => {
    if (!user) {
      setAccess(EMPTY);
      return;
    }
    try {
      setAccess(await getAcceso(user.id));
    } catch {
      /* se reintenta en la siguiente acción */
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const owned = useMemo(() => new Set(access.contenidosComprados), [access]);
  const membershipActive = Boolean(access.membresia?.activa);

  const accessFor = useCallback(
    (id) => (owned.has(id) ? "comprado" : membershipActive ? "membresia" : null),
    [owned, membershipActive]
  );

  /** payload: { tipo: "individual", contenidoId } | { tipo: "mensual" | "anual" } */
  const buy = useCallback(async (payload) => {
    const { compra, acceso } = await createCompra(payload);
    setAccess(acceso);
    setVersion((v) => v + 1);
    return compra;
  }, []);

  return {
    plans,
    membership: access.membresia,
    ownedIds: access.contenidosComprados,
    accessFor,
    buy,
    refresh,
    version,
  };
}
