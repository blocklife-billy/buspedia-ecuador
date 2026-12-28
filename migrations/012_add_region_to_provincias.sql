-- 012_add_region_to_provincias.sql
-- Add natural geographic region (costa, sierra, amazonia, insular) to provincias

ALTER TABLE provincias ADD COLUMN region TEXT;

CREATE INDEX IF NOT EXISTS idx_provincias_region
  ON provincias(region);

UPDATE provincias
SET region = 'sierra'
WHERE slug = 'pichincha' OR codigo = 'EC-P';
