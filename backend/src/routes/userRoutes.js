import { Router } from "express";
import { listComprasUsuario } from "../controllers/purchaseController.js";
import { getAccesoUsuario, getMembresiaUsuario, getUsuario } from "../controllers/userController.js";
import { ensureSelf, requireAuth } from "../middlewares/auth.js";
import { idParams, validate } from "../middlewares/validate.js";

const router = Router();

// Cadena para TODAS las rutas /usuarios/:id/...:
//   1) requireAuth   -> hay un token válido
//   2) validate      -> :id es un entero positivo
//   3) ensureSelf    -> :id es el mismo usuario del token (si no, 403)
const soloElPropioUsuario = [requireAuth, validate({ params: idParams("id") }), ensureSelf("id")];

router.get("/:id", soloElPropioUsuario, getUsuario);
router.get("/:id/compras", soloElPropioUsuario, listComprasUsuario);
router.get("/:id/membresia", soloElPropioUsuario, getMembresiaUsuario);
router.get("/:id/acceso", soloElPropioUsuario, getAccesoUsuario);

export default router;
