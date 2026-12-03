import { Router } from "express";
import { createCompra, getCompra } from "../controllers/purchaseController.js";
import { requireAuth } from "../middlewares/auth.js";
import { compraSchema, idParams, validate } from "../middlewares/validate.js";

const router = Router();

router.use(requireAuth);
router.post("/", validate({ body: compraSchema }), createCompra);
router.get("/:id", validate({ params: idParams("id") }), getCompra);

export default router;
