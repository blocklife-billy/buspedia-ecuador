-- 017_add_r162_naciones_unidas_stops.sql
-- Attach verified OSM & DMQ roadside bus stops along Route 162's Av. Naciones Unidas segment
-- (between Av. 6 de Diciembre / Estadio Olímpico and Terminal Naciones Unidas - La Carolina)

-- 1. Create the 3 OSM-recorded stops not yet present in paradas
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, direccion, conexion_metro, transferencia, descripcion, estado)
VALUES
  (
    1, 'OSM-R162-ESTADIO-S', 'Estadio Olímpico (Naciones Unidas y 6 de Diciembre)', 'r162-estadio-olimpico-sur',
    'parada', -0.177013, -78.478810, 'Av. Naciones Unidas y Av. 6 de Diciembre', 0,
    'Cercanía Ecovía (Estación Naciones Unidas)', 'Parada registrada en OSM frente al Estadio Olímpico Atahualpa (sentido Oeste).', 'activa'
  ),
  (
    1, 'OSM-R162-ESTADIO-N', 'Estadio Olímpico (Naciones Unidas y 6 de Diciembre)', 'r162-estadio-olimpico-norte',
    'parada', -0.177252, -78.478847, 'Av. Naciones Unidas y Av. 6 de Diciembre', 0,
    'Cercanía Ecovía (Estación Naciones Unidas)', 'Parada registrada en OSM frente al Estadio Olímpico Atahualpa (sentido Este).', 'activa'
  ),
  (
    1, 'OSM-R162-JAPON-S', 'Naciones Unidas y Japón', 'r162-naciones-unidas-japon-sur',
    'parada', -0.175958, -78.484299, 'Av. Naciones Unidas y Calle Japón', 1,
    'Conexión Metro de Quito (Estación Iñaquito)', 'Parada registrada en OSM (Naciones Unidas - Japón E-0), acceso directo a Parque La Carolina y Metro Iñaquito.', 'activa'
  );

-- 2. Enrich existing DMQ stops along Av. Naciones Unidas with clean transfer/landmark context
UPDATE paradas
SET conexion_metro = 1,
    transferencia = 'Conexión Metro de Quito (Estación Iñaquito)'
WHERE codigo = 'DMQ-2664';

UPDATE paradas
SET nombre = 'Naciones Unidas y De los Shyris (La Carolina)',
    descripcion = 'Parada convencional DMQ junto a Parque La Carolina y sector Movistar (Av. Naciones Unidas y Shyris).'
WHERE codigo IN ('DMQ-4049', 'DMQ-4050');

UPDATE paradas
SET nombre = 'Naciones Unidas y República de El Salvador',
    descripcion = 'Parada convencional DMQ en zona comercial Quicentro Shopping (Av. Naciones Unidas).'
WHERE codigo = 'DMQ-2665';

UPDATE paradas
SET nombre = 'Naciones Unidas y De los Shyris (Quicentro)',
    descripcion = 'Parada convencional DMQ en zona comercial Quicentro Shopping (Av. Naciones Unidas).'
WHERE codigo = 'DMQ-2660';

UPDATE paradas
SET nombre = 'Naciones Unidas y Japón (Metro Iñaquito)',
    conexion_metro = 1,
    transferencia = 'Conexión Metro de Quito (Estación Iñaquito)'
WHERE codigo = 'DMQ-2664';

UPDATE paradas
SET nombre = 'Naciones Unidas y Amazonas (Club de Leones)',
    descripcion = 'Parada convencional DMQ junto a Club de Leones / Av. Amazonas (Av. Naciones Unidas).'
WHERE codigo = 'DMQ-2658';

-- 3. Update Route 162 (ruta_id = 3) — Sentido Norte-Sur ('sur'):
-- Shift Terminal Naciones Unidas (orden 19 -> 24) and insert 5 verified roadside stops (orden 19..23)
UPDATE ruta_parada
SET orden = 24
WHERE ruta_id = 3 AND sentido = 'sur' AND orden = 19 AND parada_id = 57;

INSERT OR IGNORE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones)
VALUES
  (3, (SELECT id FROM paradas WHERE slug = 'r162-estadio-olimpico-sur'), 'sur', 19, 0, 'OSM · Estadio Olímpico Atahualpa'),
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-2660'), 'sur', 20, 0, 'DMQ · Sector Quicentro'),
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-4049'), 'sur', 21, 0, 'DMQ / OSM · Parque La Carolina (Movistar)'),
  (3, (SELECT id FROM paradas WHERE slug = 'r162-naciones-unidas-japon-sur'), 'sur', 22, 0, 'OSM · Acceso Metro Iñaquito'),
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-2658'), 'sur', 23, 0, 'DMQ / OSM · Club de Leones / Amazonas');

-- 4. Update Route 162 (ruta_id = 3) — Sentido Sur-Norte ('norte'):
-- Shift existing stops orden 2..19 -> 6..23 safely (using +100 temporary offset to avoid UNIQUE collisions)
UPDATE ruta_parada
SET orden = orden + 100
WHERE ruta_id = 3 AND sentido = 'norte' AND orden >= 2 AND orden <= 19;

UPDATE ruta_parada
SET orden = orden - 96
WHERE ruta_id = 3 AND sentido = 'norte' AND orden >= 102 AND orden <= 119;

INSERT OR IGNORE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones)
VALUES
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-2664'), 'norte', 2, 0, 'DMQ · Acceso Metro Iñaquito'),
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-4050'), 'norte', 3, 0, 'DMQ · Parque La Carolina'),
  (3, (SELECT id FROM paradas WHERE codigo = 'DMQ-2665'), 'norte', 4, 0, 'DMQ · Sector Quicentro / Rep. de El Salvador'),
  (3, (SELECT id FROM paradas WHERE slug = 'r162-estadio-olimpico-norte'), 'norte', 5, 0, 'OSM · Estadio Olímpico Atahualpa');
