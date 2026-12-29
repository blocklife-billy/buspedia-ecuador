-- 027_create_reportes_comunidad.sql
-- Community verification & error reporting table for Buspedia Ecuador

CREATE TABLE IF NOT EXISTS reportes_comunidad (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  ciudad TEXT,
  referencia TEXT,
  ruta_id INTEGER,
  url_pagina TEXT,
  descripcion TEXT NOT NULL,
  fuente TEXT,
  autor TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reportes_comunidad_estado_fecha
  ON reportes_comunidad (estado, creado_en DESC);
