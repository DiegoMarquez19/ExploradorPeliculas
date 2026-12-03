import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import routes from "./routes/index.js";

// ---------------------------------------------------------------------
// CORS dinámico: los orígenes salen de CORS_ORIGINS (separados por coma).
// Admite comodín para los previews de Cloudflare/Vercel: https://*.mi-app.pages.dev
// ---------------------------------------------------------------------
const escapeRegex = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const allowed = env.corsOrigins.map((origin) =>
  origin.includes("*") ? new RegExp(`^${origin.split("*").map(escapeRegex).join("[a-z0-9-]+")}$`, "i") : origin
);

const corsOptions = {
  origin(origin, callback) {
    // Sin header Origin: curl, Postman o el health check de Render
    if (!origin) return callback(null, true);
    const ok = allowed.some((rule) => (rule instanceof RegExp ? rule.test(origin) : rule === origin));
    callback(null, ok); // si no está permitido, simplemente no se envían cabeceras CORS
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
};

export const app = express();

app.set("trust proxy", 1); // Render/Railway van detrás de un proxy: necesario para el rate limit por IP
app.disable("x-powered-by");
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "20kb" }));

app.get("/", (_req, res) => res.json({ nombre: "CinePolito API", docs: "/api/health" }));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ estado: "ok", baseDeDatos: "conectada" });
  } catch {
    res.status(503).json({ estado: "error", baseDeDatos: "sin conexión" });
  }
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);
