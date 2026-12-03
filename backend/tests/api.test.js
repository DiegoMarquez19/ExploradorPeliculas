/*
 * Pruebas de extremo a extremo de la API.
 * Usan la base de DATABASE_URL (crean usuarios con nombre aleatorio "t_xxxxxx").
 * Ejecuta:  npm test   (con la base ya inicializada por npm run db:init)
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { app } from "../src/app.js";
import { pool } from "../src/config/db.js";

let server;
let base;

const rnd = () => Math.random().toString(36).slice(2, 8);

async function api(path, { method = "GET", token, body, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null, raw: text };
}

async function nuevoUsuario() {
  const u = `t_${rnd()}`;
  const r = await api("/api/auth/register", {
    method: "POST",
    body: { email: `${u}@prueba.mx`, username: u, password: "Secreta123" },
  });
  assert.equal(r.status, 201, r.raw);
  return { ...r.body, username: u, email: `${u}@prueba.mx` };
}

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await pool.query(`DELETE FROM usuarios WHERE username LIKE 't\\_%'`);
  server.close();
  await pool.end();
});

describe("Autenticación", () => {
  test("registro válido devuelve token y nunca el hash", async () => {
    const u = await nuevoUsuario();
    assert.ok(u.token);
    assert.equal(u.usuario.username, u.username);
    assert.ok(!/password|hash/i.test(JSON.stringify(u.usuario)));
  });

  test("registro con datos inválidos devuelve 400 con detalle por campo", async () => {
    const r = await api("/api/auth/register", {
      method: "POST",
      body: { email: "no-es-correo", username: "a", password: "corta" },
    });
    assert.equal(r.status, 400);
    assert.deepEqual(Object.keys(r.body.detalles).sort(), ["email", "password", "username"]);
  });

  test("tipos de dato incorrectos se rechazan", async () => {
    const r = await api("/api/auth/register", {
      method: "POST",
      body: { email: ["a@b.com"], username: 123, password: { x: 1 } },
    });
    assert.equal(r.status, 400);
  });

  test("correo duplicado (sin importar mayúsculas) devuelve 409", async () => {
    const u = await nuevoUsuario();
    const r = await api("/api/auth/register", {
      method: "POST",
      body: { email: u.email.toUpperCase(), username: `t_${rnd()}`, password: "Secreta123" },
    });
    assert.equal(r.status, 409);
    assert.ok(r.body.detalles.email);
  });

  test("login con correo o usuario; contraseña incorrecta da 401", async () => {
    const u = await nuevoUsuario();
    const a = await api("/api/auth/login", { method: "POST", body: { identifier: u.email, password: "Secreta123" } });
    const b = await api("/api/auth/login", { method: "POST", body: { identifier: u.username.toUpperCase(), password: "Secreta123" } });
    const c = await api("/api/auth/login", { method: "POST", body: { identifier: u.email, password: "Otra12345" } });
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(c.status, 401);
  });

  test("/auth/me exige un Bearer válido", async () => {
    const u = await nuevoUsuario();
    assert.equal((await api("/api/auth/me")).status, 401);
    assert.equal((await api("/api/auth/me", { token: "basura" })).status, 401);
    const ok = await api("/api/auth/me", { token: u.token });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.usuario.id, u.usuario.id);
  });

  test("la contraseña se guarda con bcrypt de al menos 10 rondas", async () => {
    const u = await nuevoUsuario();
    const { rows } = await pool.query("SELECT password_hash FROM usuarios WHERE id = $1", [u.usuario.id]);
    const [, , cost] = rows[0].password_hash.split("$");
    assert.ok(Number(cost) >= 10);
  });

  test("JSON mal formado devuelve 400", async () => {
    const r = await api("/api/auth/login", { method: "POST", body: "{no es json" });
    assert.equal(r.status, 400);
  });
});

describe("Catálogo", () => {
  test("lista completa con los campos esperados", async () => {
    const r = await api("/api/contenidos");
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 26);
    const c = r.body.contenidos[0];
    for (const k of ["id", "titulo", "tipo", "genero", "anio", "imagenUrl", "sinopsis", "precio"]) assert.ok(k in c, k);
  });

  test("búsqueda sin acentos ni mayúsculas", async () => {
    const r = await api("/api/contenidos?q=" + encodeURIComponent("CHÍHIRO"));
    assert.deepEqual(r.body.contenidos.map((c) => c.titulo), ["El viaje de Chihiro"]);
  });

  test("filtro por tipo y género combinados", async () => {
    const r = await api("/api/contenidos?tipo=serie&genero=" + encodeURIComponent("Crimen"));
    assert.ok(r.body.total > 0);
    assert.ok(r.body.contenidos.every((c) => c.tipo === "serie" && c.genero === "Crimen"));
  });

  test("inyección SQL en la búsqueda no hace nada", async () => {
    const r = await api("/api/contenidos?q=" + encodeURIComponent("' OR 1=1; DROP TABLE usuarios; --"));
    assert.equal(r.status, 200);
    assert.equal(r.body.total, 0);
    const { rows } = await pool.query("SELECT to_regclass('usuarios') AS t");
    assert.equal(rows[0].t, "usuarios");
  });

  test("los comodines % y _ se buscan como texto literal", async () => {
    assert.equal((await api("/api/contenidos?q=%25")).body.total, 0);
    assert.equal((await api("/api/contenidos?q=_")).body.total, 0);
  });

  test("tipo inválido devuelve 400 y id inexistente 404", async () => {
    assert.equal((await api("/api/contenidos?tipo=documental")).status, 400);
    assert.equal((await api("/api/contenidos/99999")).status, 404);
    assert.equal((await api("/api/contenidos/abc")).status, 400);
  });

  test("géneros en orden alfabético y planes con precio", async () => {
    const g = await api("/api/generos");
    const nombres = g.body.generos.map((x) => x.nombre);
    assert.deepEqual(nombres, [...nombres].sort((a, b) => a.localeCompare(b, "es")));
    const p = await api("/api/planes");
    assert.deepEqual(p.body.planes.map((x) => x.codigo), ["mensual", "anual"]);
  });
});

describe("Compras y control de acceso", () => {
  test("comprar sin sesión devuelve 401", async () => {
    const r = await api("/api/compras", { method: "POST", body: { tipo: "individual", contenidoId: 1 } });
    assert.equal(r.status, 401);
  });

  test("compra individual: el monto lo pone el servidor y no se puede repetir", async () => {
    const u = await nuevoUsuario();
    const r = await api("/api/compras", {
      method: "POST",
      token: u.token,
      body: { tipo: "individual", contenidoId: 3, monto: 0.01 },
    });
    assert.equal(r.status, 201, r.raw);
    const { rows } = await pool.query("SELECT precio FROM contenidos WHERE id = 3");
    assert.equal(r.body.compra.monto, rows[0].precio);
    assert.equal(r.body.compra.estado, "completada");
    assert.match(r.body.compra.referencia, /^SIM-\d{8}-[0-9A-F]{6}$/);
    assert.deepEqual(r.body.acceso.contenidosComprados, [3]);

    const dup = await api("/api/compras", { method: "POST", token: u.token, body: { tipo: "individual", contenidoId: 3 } });
    assert.equal(dup.status, 409);
  });

  test("modalidades inválidas se rechazan", async () => {
    const u = await nuevoUsuario();
    const casos = [
      { tipo: "semanal" },
      { tipo: "individual" },
      { tipo: "individual", contenidoId: "3; DROP TABLE compras" },
      { tipo: "mensual", contenidoId: 3 },
      { tipo: "individual", contenidoId: 99999 },
    ];
    const esperados = [400, 400, 400, 400, 404];
    for (const [i, body] of casos.entries()) {
      const r = await api("/api/compras", { method: "POST", token: u.token, body });
      assert.equal(r.status, esperados[i], JSON.stringify(body));
    }
  });

  test("membresía mensual y luego anual: se encadenan", async () => {
    const u = await nuevoUsuario();
    const m = await api("/api/compras", { method: "POST", token: u.token, body: { tipo: "mensual" } });
    assert.equal(m.status, 201, m.raw);
    assert.equal(m.body.acceso.membresia.activa, true);
    assert.equal(m.body.acceso.membresia.plan, "mensual");

    const a = await api("/api/compras", { method: "POST", token: u.token, body: { tipo: "anual" } });
    assert.equal(a.status, 201);
    assert.equal(a.body.compra.vigenciaInicio, m.body.compra.vigenciaFin);
    assert.equal(a.body.acceso.membresia.renovacionesProgramadas, 1);
    assert.equal(a.body.acceso.membresia.hasta, a.body.compra.vigenciaFin);
  });

  test("historial propio con total gastado", async () => {
    const u = await nuevoUsuario();
    await api("/api/compras", { method: "POST", token: u.token, body: { tipo: "individual", contenidoId: 1 } });
    await api("/api/compras", { method: "POST", token: u.token, body: { tipo: "mensual" } });
    const h = await api(`/api/usuarios/${u.usuario.id}/compras`, { token: u.token });
    assert.equal(h.status, 200);
    assert.equal(h.body.total, 2);
    assert.equal(h.body.compras[0].tipo, "mensual"); // más reciente primero
    assert.equal(h.body.compras[1].contenido.titulo, "Inception");
    assert.ok(h.body.totalGastado > 0);
  });

  test("nadie puede ver el historial ni los datos de otro usuario", async () => {
    const ana = await nuevoUsuario();
    const beto = await nuevoUsuario();
    const compra = await api("/api/compras", { method: "POST", token: ana.token, body: { tipo: "individual", contenidoId: 2 } });

    for (const ruta of ["", "/compras", "/membresia", "/acceso"]) {
      const r = await api(`/api/usuarios/${ana.usuario.id}${ruta}`, { token: beto.token });
      assert.equal(r.status, 403, ruta);
    }
    // La compra concreta de Ana tampoco es visible para Beto
    assert.equal((await api(`/api/compras/${compra.body.compra.id}`, { token: beto.token })).status, 404);
    assert.equal((await api(`/api/compras/${compra.body.compra.id}`, { token: ana.token })).status, 200);
  });
});

describe("Favoritos", () => {
  test("agregar, listar y quitar (idempotente)", async () => {
    const u = await nuevoUsuario();
    assert.equal((await api("/api/favoritos/5", { method: "PUT", token: u.token })).status, 204);
    assert.equal((await api("/api/favoritos/5", { method: "PUT", token: u.token })).status, 204);
    assert.equal((await api("/api/favoritos/7", { method: "PUT", token: u.token })).status, 204);
    assert.deepEqual((await api("/api/favoritos", { token: u.token })).body.favoritos.sort(), [5, 7]);
    assert.equal((await api("/api/favoritos/5", { method: "DELETE", token: u.token })).status, 204);
    assert.deepEqual((await api("/api/favoritos", { token: u.token })).body.favoritos, [7]);
    assert.equal((await api("/api/favoritos/99999", { method: "PUT", token: u.token })).status, 404);
  });
});

describe("CORS", () => {
  test("permite orígenes configurados y rechaza los demás", async () => {
    const ok = await api("/api/generos", { headers: { Origin: "http://localhost:5173" } });
    assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
    const no = await api("/api/generos", { headers: { Origin: "https://sitio-malicioso.com" } });
    assert.equal(no.headers.get("access-control-allow-origin"), null);
  });
});
