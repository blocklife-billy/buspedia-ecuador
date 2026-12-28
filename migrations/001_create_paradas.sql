-- ============================================================
-- Migración 001: Tablas de paradas y relación ruta_parada
-- Base de datos: buspedia-ecuador-db (Cloudflare D1 / SQLite)
-- ============================================================

CREATE TABLE IF NOT EXISTS paradas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ciudad_id INTEGER,
  codigo TEXT UNIQUE,
  nombre TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tipo_parada TEXT NOT NULL DEFAULT 'parada',
  latitud REAL NOT NULL,
  longitud REAL NOT NULL,
  direccion TEXT,
  conexion_metro INTEGER NOT NULL DEFAULT 0,
  transferencia TEXT,
  descripcion TEXT,
  estado TEXT NOT NULL DEFAULT 'activa',
  creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (ciudad_id)
    REFERENCES ciudades(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS ruta_parada (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ruta_id INTEGER NOT NULL,
  parada_id INTEGER NOT NULL,
  sentido TEXT NOT NULL,
  orden INTEGER NOT NULL,
  es_terminal INTEGER NOT NULL DEFAULT 0,
  sentido_unico TEXT,
  observaciones TEXT,
  creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (ruta_id)
    REFERENCES rutas(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (parada_id)
    REFERENCES paradas(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  UNIQUE (ruta_id, sentido, orden)
);

CREATE INDEX IF NOT EXISTS idx_paradas_ciudad_id
  ON paradas(ciudad_id);

CREATE INDEX IF NOT EXISTS idx_paradas_nombre
  ON paradas(nombre);

CREATE INDEX IF NOT EXISTS idx_ruta_parada_ruta_sentido_orden
  ON ruta_parada(ruta_id, sentido, orden);

CREATE INDEX IF NOT EXISTS idx_ruta_parada_parada_id
  ON ruta_parada(parada_id);
