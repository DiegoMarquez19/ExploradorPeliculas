import { useEffect, useRef } from "react";

// Pila de diálogos abiertos: Escape solo cierra el de arriba
// (p. ej. el modal de compra abierto encima del de detalles).
const stack = [];
let previousOverflow = "";

/** Cierra con Escape y bloquea el scroll del fondo mientras el diálogo está abierto. */
export default function useDialog(onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const id = Symbol("dialog");
    stack.push(id);
    if (stack.length === 1) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const onKey = (e) => {
      if (e.key === "Escape" && stack[stack.length - 1] === id) onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(id), 1);
      if (stack.length === 0) document.body.style.overflow = previousOverflow;
    };
  }, []);
}
