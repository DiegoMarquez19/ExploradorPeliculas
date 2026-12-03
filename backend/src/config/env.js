import "dotenv/config";

const isProduction = process.env.NODE_ENV === "production";

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Falta la variable de entorno ${name}. Revisa tu archivo .env (usa .env.example como guía).`);
  }
  return value.trim();
}

const jwtSecret = required("JWT_SECRET");
if (isProduction && jwtSecret.length < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres en producción.");
}

export const env = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required("DATABASE_URL"),
  dbSsl: process.env.DB_SSL !== "false",
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  // El requisito pide al menos 10 rondas: nunca bajamos de ahí
  bcryptRounds: Math.max(10, Number(process.env.BCRYPT_ROUNDS) || 12),
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean),
};
