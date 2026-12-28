-- 011_add_catalog_indexes.sql
-- Composite indexes for scalable server-side filtering, faceting, and pagination in /api/catalogo/:tipo

CREATE INDEX IF NOT EXISTS idx_autobuses_ciudad_estado_flota
  ON autobuses(ciudad_id, estado, numero_flota);

CREATE INDEX IF NOT EXISTS idx_autobuses_empresa_modelo_estado
  ON autobuses(empresa_id, modelo_id, estado);

CREATE INDEX IF NOT EXISTS idx_autobuses_ano_fabricacion
  ON autobuses(ano_fabricacion DESC);

CREATE INDEX IF NOT EXISTS idx_autobuses_combustible
  ON autobuses(tipo_combustible);

CREATE INDEX IF NOT EXISTS idx_rutas_ciudad_estado_codigo
  ON rutas(ciudad_id, estado, nombre_corto);

CREATE INDEX IF NOT EXISTS idx_rutas_tipo_ruta
  ON rutas(tipo_ruta);

CREATE INDEX IF NOT EXISTS idx_paradas_ciudad_tipo_metro
  ON paradas(ciudad_id, tipo_parada, conexion_metro);

CREATE INDEX IF NOT EXISTS idx_modelos_combustible
  ON modelos(tipo_combustible);

CREATE INDEX IF NOT EXISTS idx_marcas_pais_origen
  ON marcas(pais_origen);
