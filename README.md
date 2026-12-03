# CinePolito · Explorador de películas y series

Explorador de películas y series con estética Apple Liquid Glass.
**Unidad 4 — Programación del lado del servidor.**

El frontend en React + Vite consume una API REST en Node.js + Express. La API guarda usuarios, catálogo, favoritos y compras simuladas en PostgreSQL (Neon).

| Capa | Tecnología | Carpeta |
|---|---|---|
| Frontend | React 18 + Vite 5, `fetch()` | `/` (raíz) |
| Backend | Node.js 20+, Express 5, `pg` (Pool + SSL), JWT, bcrypt | `/backend` |
| Base de datos | PostgreSQL en Neon | `/backend/db/schema.sql` |
| Despliegue | Render o Railway (API) · Cloudflare Pages o Vercel (web) | `render.yaml` |

Funcionalidades:

- Catálogo, búsqueda por título (sin importar acentos ni mayúsculas), filtro por tipo y por género, y vista de detalles. Todo se consulta en la base de datos.
- Registro e inicio de sesión con correo o nombre de usuario. La sesión usa JWT en `Authorization: Bearer`.
- Favoritos por usuario, guardados en PostgreSQL (antes estaban en `localStorage`).
- Compra simulada **individual** de un título, o **membresía mensual o anual** con acceso a todo el catálogo. Si renuevas antes de que venza, el nuevo periodo empieza cuando termina el actual.
- Vista **Mis compras**: estado de la membresía, totales, historial con folio y estado, y los títulos comprados.
- Distintivos en las tarjetas y en el detalle: **Comprado** o **Incluido** en la membresía.

---

## Estructura

```
├── index.html
├── package.json                 Frontend (Vite)
├── .env.example                 VITE_API_URL
├── render.yaml                  Blueprint de Render para la API
├── docs/
│   └── diagrama-er.md           Diagrama entidad-relación (Mermaid)
├── src/
│   ├── App.jsx                  Vistas, filtros, modales y flujo "inicia sesión y continúa"
│   ├── main.jsx                 <AuthProvider> envuelve la app
│   ├── index.css                Estilos Liquid Glass (+ login, compra, historial)
│   ├── context/AuthContext.jsx  Usuario, login, registro, logout
│   ├── services/                Cliente fetch centralizado y servicios por recurso
│   │   ├── api.js               URL base, Bearer token, manejo de errores
│   │   ├── authService.js · catalogService.js · purchaseService.js · favoritesService.js
│   ├── hooks/
│   │   ├── useCatalog.js        Catálogo y búsqueda contra la API
│   │   ├── useFavorites.js      Favoritos en el servidor (misma interfaz que antes)
│   │   ├── useAccess.js         Membresía, títulos comprados, compra
│   │   └── useDialog.js         Escape y bloqueo de scroll con modales apilados
│   ├── utils/format.js          Moneda MXN y fechas es-MX
│   └── components/
│       ├── Navbar.jsx           + pestaña Mis compras y sesión del usuario
│       ├── MovieCard.jsx        + distintivo Comprado / Incluido
│       ├── MovieModal.jsx       + botones Comprar / Ver membresías
│       ├── AuthModal.jsx        Iniciar sesión / Crear cuenta
│       ├── PurchaseModal.jsx    Compra individual o membresía (revisar → procesar → folio)
│       ├── PurchasesView.jsx    Historial y estado de membresía
│       └── FilterBar · SearchBar · MovieGrid · FavoritesView · Poster · Icons
└── backend/
    ├── package.json · .env.example
    ├── db/schema.sql            Tablas, restricciones, índices y datos semilla
    ├── db/reset.sql             Borra todo (solo desarrollo)
    ├── scripts/initDb.js        npm run db:init / db:reset
    ├── tests/api.test.js        23 pruebas de extremo a extremo (npm test)
    └── src/
        ├── server.js · app.js   Arranque, helmet, CORS dinámico, JSON
        ├── config/              env.js (variables) · db.js (Pool de pg con SSL)
        ├── routes/              auth · catálogo · compras · usuarios · favoritos
        ├── controllers/         Lógica de cada ruta (SQL parametrizado)
        ├── middlewares/         auth (JWT + ensureSelf) · validate · errorHandler · rateLimit
        ├── services/            accessService (membresía vigente, títulos comprados)
        └── utils/               HttpError · serializers (sin password_hash)
```

---

## 1. Crear la base de datos en Neon

1. Entra a <https://console.neon.tech> y crea un proyecto (por ejemplo `cinepolito`). Elige una región cercana, como *AWS US East*.
2. En el panel del proyecto pulsa **Connect**. Activa **Connection pooling** y copia la cadena. Se ve así:
   ```
   postgresql://neondb_owner:xxxx@ep-algo-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```
3. Guárdala. Será tu `DATABASE_URL`.

## 2. Ejecutar el script SQL

Elige **una** de estas dos opciones:

- **Desde el proyecto (recomendado).** Primero configura el backend (paso 3) y luego:
  ```bash
  cd backend
  npm run db:init
  ```
  Debe terminar con `✔ Base de datos lista: { generos: 9, contenidos: 26, planes: 2, ... }`.
- **Desde Neon.** Abre **SQL Editor**, pega el contenido de `backend/db/schema.sql` y pulsa **Run**.

El script es idempotente: puedes ejecutarlo varias veces sin borrar usuarios ni compras. Para empezar de cero en desarrollo usa `npm run db:reset`, que **borra todo**.

## 3. Correr el backend en local

Requisitos: Node.js 20 o superior.

```bash
cd backend
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Edita `backend/.env`:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La cadena de Neon del paso 1 |
| `JWT_SECRET` | Un secreto aleatorio. Genéralo con `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `CORS_ORIGINS` | `http://localhost:5173` en local |
| `BCRYPT_ROUNDS` | `12` (el servidor nunca usa menos de 10) |

```bash
npm run db:init   # si aún no lo hiciste
npm run dev       # http://localhost:4000  (se reinicia al guardar)
```

Comprueba que responde: <http://localhost:4000/api/health> → `{"estado":"ok","baseDeDatos":"conectada"}`.

Pruebas automáticas: `npm test`. Las pruebas crean usuarios `t_xxxxxx` y los borran al terminar.

## 4. Correr el frontend en local

En otra terminal, desde la raíz del repositorio:

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm run dev                 # http://localhost:5173
```

`.env` contiene `VITE_API_URL=http://localhost:4000/api`.

---

## 5. Desplegar el backend

### Opción A: Render

1. Sube el repositorio a GitHub.
2. En <https://dashboard.render.com> ve a **New → Blueprint** y elige el repositorio. Render lee `render.yaml`, que ya define `rootDir: backend`, `npm ci`, `npm start` y el *health check* `/api/health`.
3. Cuando lo pida, completa `DATABASE_URL` (la de Neon) y `CORS_ORIGINS` (la URL del frontend del paso 6; puedes poner un valor temporal y cambiarlo después). `JWT_SECRET` se genera solo.
4. Al terminar, la API queda en `https://cinepolito-api.onrender.com`.

> En el plan gratuito Render apaga el servicio tras 15 minutos sin uso. La primera petición después tarda unos 30 a 50 segundos; el frontend muestra "Cargando catálogo…" mientras tanto.

Si prefieres no usar el Blueprint, crea un **Web Service** con *Root Directory* `backend`, *Build* `npm ci`, *Start* `npm start` y las mismas variables.

### Opción B: Railway

**New Project → Deploy from GitHub repo**. En *Settings* pon *Root Directory* = `backend`. En *Variables* agrega `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` y `NODE_ENV=production`. Railway detecta `npm start` y asigna `PORT` por su cuenta. En *Networking* pulsa *Generate Domain*.

## 6. Desplegar el frontend

### Opción A: Cloudflare Pages

**Workers & Pages → Create → Pages → Connect to Git**, y elige el repositorio.

| Campo | Valor |
|---|---|
| Framework preset | Vite (o "None") |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(vacío: la raíz)* |
| Variable de entorno | `VITE_API_URL` = `https://cinepolito-api.onrender.com/api` |

Cuando termine tendrás una URL como `https://cinepolito.pages.dev`.

### Opción B: Vercel

**Add New → Project**, importa el repositorio y deja el preset **Vite**. Agrega la variable `VITE_API_URL` y despliega.

### 7. Conectar ambos (CORS)

En Render o Railway cambia `CORS_ORIGINS` por la URL real del frontend. Puedes poner varias separadas por coma, y usar un comodín para los previews:

```
CORS_ORIGINS=https://cinepolito.pages.dev,https://*.cinepolito.pages.dev
```

> `VITE_API_URL` se incrusta al compilar. Si la cambias, vuelve a desplegar el frontend.

---

## 8. Rutas HTTP

URL base: `http://localhost:4000/api` en local, o `https://<tu-api>/api` en producción.
Las rutas con 🔒 requieren el header `Authorization: Bearer <token>`.

| Método | Endpoint | Descripción | Auth | Ejemplo de payload / query |
|---|---|---|---|---|
| GET | `/health` | Estado de la API y de la conexión a Neon | — | — |
| POST | `/auth/register` | Crea una cuenta y devuelve `{ token, usuario }` | — | `{ "email": "ana@correo.mx", "username": "ana_g", "password": "Secreta123" }` |
| POST | `/auth/login` | Inicia sesión con correo **o** usuario | — | `{ "identifier": "ana@correo.mx", "password": "Secreta123" }` |
| GET | `/auth/me` | Perfil del dueño del token | 🔒 | — |
| GET | `/contenidos` | Catálogo con búsqueda y filtros | — | `?q=matrix&tipo=pelicula&genero=Ciencia%20ficción` |
| GET | `/contenidos/:id` | Detalle de un título | — | `/contenidos/3` |
| GET | `/generos` | Géneros con al menos un título | — | — |
| GET | `/planes` | Planes de membresía y precios | — | — |
| POST | `/compras` | Compra simulada (individual o membresía) | 🔒 | `{ "tipo": "individual", "contenidoId": 3 }` ó `{ "tipo": "anual" }` |
| GET | `/compras/:id` | Detalle de una compra propia (404 si es de otro) | 🔒 | `/compras/12` |
| GET | `/usuarios/:id` | Perfil privado (solo el propio `:id`) | 🔒 | `/usuarios/5` |
| GET | `/usuarios/:id/compras` | Historial de compras y total gastado | 🔒 | `/usuarios/5/compras` |
| GET | `/usuarios/:id/membresia` | Estado de la membresía | 🔒 | `/usuarios/5/membresia` |
| GET | `/usuarios/:id/acceso` | Membresía + IDs de títulos comprados | 🔒 | `/usuarios/5/acceso` |
| GET | `/favoritos` | IDs de favoritos del usuario | 🔒 | — |
| PUT | `/favoritos/:contenidoId` | Agrega un favorito (idempotente) | 🔒 | `/favoritos/7` |
| DELETE | `/favoritos/:contenidoId` | Quita un favorito | 🔒 | `/favoritos/7` |

Ejemplos de respuesta:

```jsonc
// POST /api/compras  → 201
{
  "compra": {
    "id": 8, "tipo": "mensual", "monto": 149, "moneda": "MXN", "estado": "completada",
    "referencia": "SIM-20261203-8F3K2Q", "fecha": "2026-12-03T14:39:10.512Z",
    "vigenciaInicio": "2026-12-03T14:39:10.512Z", "vigenciaFin": "2027-01-03T14:39:10.512Z",
    "contenido": null, "plan": { "codigo": "mensual", "nombre": "Membresía mensual" }
  },
  "acceso": {
    "membresia": {
      "activa": true, "plan": "mensual", "planNombre": "Membresía mensual",
      "desde": "2026-12-03T14:39:10.512Z", "hasta": "2027-01-03T14:39:10.512Z", "renovacionesProgramadas": 0
    },
    "contenidosComprados": [3]
  }
}

// Error de validación → 400
{ "error": "Datos inválidos.", "detalles": { "email": "El correo no tiene un formato válido." } }
```

Códigos de respuesta:

| Código | Cuándo |
|---|---|
| `400` | Validación fallida |
| `401` | Sin token, token inválido o vencido |
| `403` | Intentas ver datos de otro usuario |
| `404` | El recurso no existe |
| `409` | Duplicado: correo, usuario o título ya comprado |
| `429` | Demasiados intentos de login o registro |

---

## 9. Seguridad: cómo se cumple cada requisito

| Requisito | Implementación |
|---|---|
| **SQL Injection** | Todas las consultas usan `$1, $2…` con `pool.query(text, params)`. Los filtros dinámicos de `/contenidos` solo agregan placeholders, nunca texto del usuario. Además se escapan `%` y `_` en la búsqueda. Hay una prueba que manda `' OR 1=1; DROP TABLE usuarios; --`. |
| **Contraseñas** | `bcrypt.hash(password, BCRYPT_ROUNDS)` con un mínimo forzado de 10 (por defecto 12). `password_hash` solo se lee en el login; los serializadores no lo incluyen nunca. El login compara contra un hash de relleno cuando el usuario no existe, para no revelar qué cuentas existen. |
| **Validación de entrada** | `middlewares/validate.js`: campos obligatorios, formato de correo y de usuario, longitud y complejidad de la contraseña, tipos de dato (rechaza arreglos u objetos donde se espera texto), IDs enteros positivos y modalidades válidas (`individual`, `mensual`, `anual`). La base de datos repite las reglas críticas con `CHECK`. |
| **Autorización** | `requireAuth` valida el JWT (solo `HS256`). En todas las rutas `/usuarios/:id/...`, `ensureSelf("id")` compara `:id` con el usuario del token y responde 403 si no coinciden. Compras y favoritos usan siempre `req.user.id`, nunca un ID enviado por el cliente. |
| **Montos** | El precio lo pone el servidor desde `contenidos.precio` o `planes_membresia.precio`; si el cliente manda un `monto`, se ignora. |
| **Extras** | `helmet`, límite de 20 intentos cada 15 min en login y registro, body JSON de 20 KB como máximo, CORS con lista blanca, SSL verificado hacia Neon y transacción con `FOR UPDATE` para que dos compras simultáneas no se pisen. |

## 10. Modelo de datos

El diagrama ER (Mermaid) está en [`docs/diagrama-er.md`](docs/diagrama-er.md). GitHub lo dibuja automáticamente, y para Teams puedes exportarlo desde <https://mermaid.live>.

Precios semilla (MXN): películas de 49 a 79 según el año, series 99, membresía mensual 149 y anual 1,490.
