-- 044_photo_submissions_table.sql
-- Feature #4: Community Bus-Spotting Photo Submissions Queue (fotos_envios)

CREATE TABLE IF NOT EXISTS fotos_envios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  fotografo TEXT NOT NULL,
  contacto TEXT,
  fecha_toma TEXT,
  ciudad TEXT,
  ubicacion TEXT,
  ruta_ref TEXT,
  unidad_ref TEXT,
  modelo_ref TEXT,
  licencia TEXT NOT NULL DEFAULT 'CC BY-SA 4.0',
  imagen_url TEXT NOT NULL,
  descripcion TEXT,
  etiquetas TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_fotos_envios_estado ON fotos_envios(estado, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_fotos_envios_fotografo ON fotos_envios(fotografo);
