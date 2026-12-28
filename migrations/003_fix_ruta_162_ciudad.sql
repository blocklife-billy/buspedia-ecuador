-- ============================================================
-- Migración 003: Asignar ciudad Quito (id = 1) a la Línea 162
-- ============================================================

UPDATE rutas
SET ciudad_id = (SELECT id FROM ciudades WHERE slug = 'quito' LIMIT 1),
    actualizado_en = CURRENT_TIMESTAMP
WHERE slug = 'san-juan-de-calderon-naciones-unidas'
  AND ciudad_id IS NULL;
