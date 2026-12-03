import { Router } from "express";
import { addFavorito, listFavoritos, removeFavorito } from "../controllers/favoriteController.js";
import { requireAuth } from "../middlewares/auth.js";
import { idParams, validate } from "../middlewares/validate.js";

const router = Router();

router.use(requireAuth);
router.get("/", listFavoritos);
router.put("/:contenidoId", validate({ params: idParams("contenidoId") }), addFavorito);
router.delete("/:contenidoId", validate({ params: idParams("contenidoId") }), removeFavorito);

export default router;
