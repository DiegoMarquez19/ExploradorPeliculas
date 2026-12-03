import { Router } from "express";
import { login, me, register } from "../controllers/authController.js";
import { requireAuth } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { loginSchema, registerSchema, validate } from "../middlewares/validate.js";

const router = Router();

router.post("/register", authLimiter, validate({ body: registerSchema }), register);
router.post("/login", authLimiter, validate({ body: loginSchema }), login);
router.get("/me", requireAuth, me);

export default router;
