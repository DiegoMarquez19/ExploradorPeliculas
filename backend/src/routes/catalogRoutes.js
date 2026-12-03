import { Router } from "express";
import { getContenido, listContenidos, listGeneros, listPlanes } from "../controllers/catalogController.js";
import { catalogQuerySchema, idParams, validate } from "../middlewares/validate.js";

// Rutas públicas: cualquiera puede explorar el catálogo sin iniciar sesión
const router = Router();

router.get("/contenidos", validate({ query: catalogQuerySchema }), listContenidos);
router.get("/contenidos/:id", validate({ params: idParams("id") }), getContenido);
router.get("/generos", listGeneros);
router.get("/planes", listPlanes);

export default router;
