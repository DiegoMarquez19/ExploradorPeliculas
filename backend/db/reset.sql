-- CUIDADO: borra TODAS las tablas del proyecto y sus datos (usuarios y compras incluidos).
-- Úsalo solo en desarrollo, y después vuelve a ejecutar schema.sql.
DROP TABLE IF EXISTS favoritos, compras, planes_membresia, contenidos, generos, usuarios CASCADE;
DROP FUNCTION IF EXISTS f_normalizar(TEXT);
