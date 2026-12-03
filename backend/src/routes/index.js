import { Router } from "express";
import authRoutes from "./authRoutes.js";
import catalogRoutes from "./catalogRoutes.js";
import favoriteRoutes from "./favoriteRoutes.js";
import purchaseRoutes from "./purchaseRoutes.js";
import userRoutes from "./userRoutes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/", catalogRoutes); // /contenidos, /generos, /planes
router.use("/compras", purchaseRoutes);
router.use("/usuarios", userRoutes);
router.use("/favoritos", favoriteRoutes);

export default router;
