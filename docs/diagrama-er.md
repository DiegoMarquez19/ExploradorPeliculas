# Diagrama Entidad-Relación · CinePolito

Modelo de datos en PostgreSQL (Neon). El script que lo crea está en `backend/db/schema.sql`.

```mermaid
erDiagram
    USUARIOS ||--o{ COMPRAS : "realiza"
    USUARIOS ||--o{ FAVORITOS : "marca"
    GENEROS ||--o{ CONTENIDOS : "clasifica"
    CONTENIDOS |o--o{ COMPRAS : "se compra (individual)"
    CONTENIDOS ||--o{ FAVORITOS : "aparece en"
    PLANES_MEMBRESIA |o--o{ COMPRAS : "se contrata (mensual/anual)"

    USUARIOS {
        integer id PK "identity"
        varchar email UK "254, formato correo, unico sin mayusculas"
        varchar username UK "30, letras numeros _ ."
        char password_hash "60, hash bcrypt"
        timestamptz creado_en "default now()"
    }

    GENEROS {
        smallint id PK "identity"
        varchar nombre UK "40"
    }

    CONTENIDOS {
        integer id PK "identity"
        varchar titulo "150"
        varchar tipo "CHECK pelicula o serie"
        smallint genero_id FK "generos.id"
        smallint anio "CHECK 1888 a 2100"
        smallint duracion_min "solo peliculas, mayor a 0"
        smallint temporadas "solo series, mayor a 0"
        text imagen_url
        text sinopsis
        numeric precio "8,2 CHECK mayor o igual a 0"
        boolean activo "default true"
        timestamptz creado_en
    }

    PLANES_MEMBRESIA {
        varchar codigo PK "CHECK mensual o anual"
        varchar nombre "40"
        numeric precio "8,2 CHECK mayor a 0"
        smallint duracion_meses "CHECK mayor a 0"
        text descripcion
    }

    COMPRAS {
        integer id PK "identity"
        integer usuario_id FK "usuarios.id"
        varchar tipo "CHECK individual, mensual o anual"
        integer contenido_id FK "contenidos.id, solo individual"
        varchar plan_codigo FK "planes_membresia.codigo, solo membresia"
        numeric monto "8,2 CHECK mayor o igual a 0"
        char moneda "3, default MXN"
        varchar estado "CHECK pendiente, completada, fallida, reembolsada"
        varchar referencia UK "folio simulado"
        timestamptz fecha "default now()"
        timestamptz vigencia_inicio "solo membresia"
        timestamptz vigencia_fin "solo membresia, mayor a inicio"
    }

    FAVORITOS {
        integer usuario_id PK, FK "usuarios.id"
        integer contenido_id PK, FK "contenidos.id"
        timestamptz creado_en
    }
```

## Cardinalidades

| Relación | Cardinalidad | Regla |
|---|---|---|
| usuarios → compras | 1 : N | Un usuario tiene cero o más compras; cada compra pertenece a un solo usuario (`ON DELETE CASCADE`). |
| usuarios → favoritos | 1 : N | Tabla puente; la PK compuesta impide repetir un favorito. |
| generos → contenidos | 1 : N | Todo contenido tiene exactamente un género (`NOT NULL`, `ON DELETE RESTRICT`). |
| contenidos → compras | 0..1 : N | Solo las compras `individual` apuntan a un contenido. |
| planes_membresia → compras | 0..1 : N | Solo las compras `mensual` / `anual` apuntan a un plan. |
| usuarios ↔ contenidos | N : M | Se resuelve con `favoritos` y con `compras` (tipo individual). |

## Restricciones clave

- `compras_coherencia` (CHECK): una compra individual **debe** tener `contenido_id` y **no** puede tener vigencia; una membresía **debe** tener `plan_codigo = tipo`, sin contenido, y `vigencia_fin > vigencia_inicio`.
- `ux_compras_individual_unica` (índice único parcial): un usuario no puede comprar dos veces el mismo título.
- `contenidos_campos_por_tipo` (CHECK): las películas llevan `duracion_min` y las series `temporadas`, nunca ambos.
- `ux_usuarios_email` / `ux_usuarios_username`: únicos sin distinguir mayúsculas (`lower(...)`).
- `ix_contenidos_titulo_trgm` (GIN + `pg_trgm`): acelera la búsqueda por título sin importar acentos.
