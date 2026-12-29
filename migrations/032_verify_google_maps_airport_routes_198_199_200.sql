-- 032_verify_google_maps_airport_routes_198_199_200.sql
-- Exact Google Maps (Secretaría de Movilidad DMQ GTFS) stop lists for Quito's 3 semi-direct airport routes:
--   - Route 198 (#253): 7 Ida + 7 Retorno (Sotranor, every 10-20 min)
--   - Route 199 (#254): 8 Ida + 8 Retorno (Sotranor, every 15 min)
--   - Route 200 (#255): 8 Ida + 8 Retorno (Alborada Compañía de Transportes S.A., every 20 min)

-- 1. Add 2 OSM-verified Santa María (Tumbaco) bidirectional stops & refine Pifo / Redondel Alpachaca coordinates
INSERT OR IGNORE INTO paradas (ciudad_id, nombre, slug, codigo, tipo_parada, latitud, longitud, direccion, conexion_metro, estado)
VALUES (1, 'Santa María (Tumbaco)', 'uio-air-santa-maria-tumbaco-e', 'OSM-AIR-STMARIA-E', 'parada', -0.215032, -78.405976, 'Av. Interoceánica, sector Santa María (Tumbaco, sentido Oriente)', 0, 'activa');

INSERT OR IGNORE INTO paradas (ciudad_id, nombre, slug, codigo, tipo_parada, latitud, longitud, direccion, conexion_metro, estado)
VALUES (1, 'Santa María (Tumbaco)', 'uio-air-santa-maria-tumbaco-w', 'OSM-AIR-STMARIA-W', 'parada', -0.214899, -78.406048, 'Av. Interoceánica, sector Santa María (Tumbaco, sentido Occidente)', 0, 'activa');

UPDATE paradas
SET nombre = 'Entrada a Pifo (Semáforo E35)',
    latitud = -0.223410,
    longitud = -78.341041,
    direccion = 'Av. Interoceánica / Semáforo Entrada a Pifo (E35)'
WHERE codigo = 'UIO-PIFO-E35';

UPDATE paradas
SET nombre = 'Redondel Alpachaca (Tababela)',
    latitud = -0.173228,
    longitud = -78.342111,
    direccion = 'Conector Alpachaca / Redondel Alpachaca (Tababela)'
WHERE codigo = 'UIO-TABABELA-E35';

-- Polish reused DMQ stop names cleanly for the 3 airport corridors
UPDATE paradas SET nombre = 'Oswaldo Guayasamín y S1 (Cumbayá)' WHERE codigo = 'DMQ-1978';
UPDATE paradas SET nombre = 'María Angélica Idrobo y Oe4 (Cumbayá)' WHERE codigo = 'DMQ-1986';
UPDATE paradas SET nombre = 'La "Y" de Puembo' WHERE codigo IN ('DMQ-4613', 'DMQ-4614');
UPDATE paradas SET nombre = 'Quicentro Sur (Av. Morán Valverde)' WHERE codigo = 'DMQ-4077';
UPDATE paradas SET nombre = 'Morán Valverde (Quicentro Sur)' WHERE codigo = 'DMQ-4068';
UPDATE paradas SET nombre = 'Gonzalo Pérez Bustamante y Aurelio Guerrero' WHERE codigo = 'DMQ-0372';
UPDATE paradas SET nombre = 'Gonzalo Pérez Bustamante y E2A' WHERE codigo = 'DMQ-0367';
UPDATE paradas SET nombre = 'Simón Bolívar y Juan Bautista Aguirre' WHERE codigo = 'DMQ-0391';
UPDATE paradas SET nombre = 'Simón Bolívar y General Rumiñahui' WHERE codigo IN ('DMQ-0393', 'DMQ-0382');
UPDATE paradas SET nombre = 'Panamericana Norte (Sector Cayapas)' WHERE codigo = 'DMQ-3164';
UPDATE paradas SET nombre = 'Panamericana Norte y Cayapas' WHERE codigo = 'DMQ-3146';
UPDATE paradas SET nombre = 'Panamericana Norte y Oe10' WHERE codigo IN ('DMQ-3183', 'DMQ-3170');
UPDATE paradas SET nombre = 'Panamericana Norte y Carapungo' WHERE codigo IN ('DMQ-3177', 'DMQ-3157');
UPDATE paradas SET nombre = 'Panamericana Norte y San Miguel' WHERE codigo = 'DMQ-3179';
UPDATE paradas SET nombre = 'Panamericana Norte y E3' WHERE codigo = 'DMQ-3159';
UPDATE paradas SET nombre = 'Panamericana Norte y Paqueloma' WHERE codigo IN ('DMQ-3181', 'DMQ-3161');
UPDATE paradas SET nombre = 'Panamericana Norte (Acceso Vía Collas)' WHERE codigo IN ('DMQ-3145', 'DMQ-4354');

-- 2. Update metadata (including Route 200 operator -> Alborada Compañía de Transportes S.A.)
UPDATE rutas
SET descripcion = 'Servicio público semidirecto al Aeropuerto Internacional Mariscal Sucre (NAIQ / Tababela) desde la Terminal Interparroquial Río Coca vía Av. Oswaldo Guayasamín, Tumbaco, Puembo, Pifo y Conector Alpachaca. Operadora: Sotranor (frecuencia aprox. cada 10–20 min · duración ~62 min). Las 7 paradas oficiales por sentido fueron verificadas contra Google Maps (GTFS Secretaría de Movilidad DMQ), DMQ y OpenStreetMap.'
WHERE id = 253;

UPDATE rutas
SET descripcion = 'Servicio público semidirecto al Aeropuerto Internacional Mariscal Sucre (NAIQ / Tababela) desde la Terminal Terrestre Quitumbe vía Quicentro Sur, Av. Simón Bolívar, Ruta Viva, Entrada a Pifo y Redondel Alpachaca. Operadora: Sotranor (frecuencia aprox. cada 15 min · duración ~80 min). Las 8 paradas oficiales por sentido fueron verificadas contra Google Maps (GTFS Secretaría de Movilidad DMQ), DMQ y OpenStreetMap.'
WHERE id = 254;

UPDATE rutas
SET empresa_id = 27,
    descripcion = 'Servicio público semidirecto al Aeropuerto Internacional Mariscal Sucre (NAIQ / Tababela) desde la Terminal Terrestre Carcelén vía Panamericana Norte, Carapungo y Vía Collas. Operadora: Alborada Compañía de Transportes S.A. (frecuencia aprox. cada 20 min · duración ~40–45 min). Las 8 paradas oficiales por sentido fueron verificadas contra Google Maps (GTFS Secretaría de Movilidad DMQ), DMQ y OpenStreetMap.'
WHERE id = 255;

-- 3. Route 198 (#253): 7 Ida + 7 Retorno
DELETE FROM ruta_parada WHERE ruta_id = 253;
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, 128, 'ida', 1, 1, 'Terminal Interparroquial Río Coca · Salida cada ~10 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'DMQ-1978'), 'ida', 2, 0, 'Sector Cumbayá (Av. Oswaldo Guayasamín)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'OSM-AIR-STMARIA-E'), 'ida', 3, 0, 'Tumbaco · Sentido Oriente');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'DMQ-4613'), 'ida', 4, 0, 'Interoceánica · La "Y" de Puembo');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-PIFO-E35'), 'ida', 5, 0, 'Semáforo Entrada a Pifo (O-E)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-TABABELA-E35'), 'ida', 6, 0, 'Conector Alpachaca (Tababela)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'ida', 7, 1, 'Terminal de Pasajeros · Aeropuerto Internacional Mariscal Sucre');

INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'retorno', 1, 1, 'Salida Aeropuerto Internacional · cada ~20 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-TABABELA-E35'), 'retorno', 2, 0, 'Redondel Alpachaca (N-S)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'UIO-PIFO-E35'), 'retorno', 3, 0, 'Entrada a Pifo');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'DMQ-4614'), 'retorno', 4, 0, 'La "Y" de Puembo · Sentido Quito');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'OSM-AIR-STMARIA-W'), 'retorno', 5, 0, 'Tumbaco · Sentido Occidente (E-O)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, (SELECT id FROM paradas WHERE codigo = 'DMQ-1986'), 'retorno', 6, 0, 'Sector Cumbayá');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (253, 128, 'retorno', 7, 1, 'Llegada Terminal Interparroquial Río Coca (Conexión Ecovía)');

-- 4. Route 199 (#254): 8 Ida + 8 Retorno
DELETE FROM ruta_parada WHERE ruta_id = 254;
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, 127, 'ida', 1, 1, 'Terminal Terrestre Quitumbe (Conexión Metro) · Salida cada ~15 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-4077'), 'ida', 2, 0, 'Sector Quicentro Sur');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0372'), 'ida', 3, 0, 'Av. Gonzalo Pérez Bustamante');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0391'), 'ida', 4, 0, 'Autopista Simón Bolívar');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0393'), 'ida', 5, 0, 'Intercambiador Simón Bolívar y Autopista Gral. Rumiñahui (O-E)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-PIFO-E35'), 'ida', 6, 0, 'Entrada a Pifo (O-E)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-TABABELA-E35'), 'ida', 7, 0, 'Redondel Alpachaca');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'ida', 8, 1, 'Terminal de Pasajeros · Aeropuerto Internacional Mariscal Sucre');

INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'retorno', 1, 1, 'Salida Aeropuerto Internacional · cada ~15 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-TABABELA-E35'), 'retorno', 2, 0, 'Redondel Alpachaca (N-S)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'UIO-PIFO-E35'), 'retorno', 3, 0, 'Entrada a Pifo');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0382'), 'retorno', 4, 0, 'Intercambiador Simón Bolívar y Gral. Rumiñahui');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0391'), 'retorno', 5, 0, 'Autopista Simón Bolívar (E-O)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-0367'), 'retorno', 6, 0, 'Av. Gonzalo Pérez Bustamante');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, (SELECT id FROM paradas WHERE codigo = 'DMQ-4068'), 'retorno', 7, 0, 'Sector Quicentro Sur');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (254, 127, 'retorno', 8, 1, 'Llegada Terminal Terrestre Quitumbe (Conexión Metro / Trolebús)');

-- 5. Route 200 (#255): 8 Ida + 8 Retorno
DELETE FROM ruta_parada WHERE ruta_id = 255;
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, 5249, 'ida', 1, 1, 'Terminal Terrestre Carcelén · Salida cada ~20 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3164'), 'ida', 2, 0, 'Panamericana Norte');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3183'), 'ida', 3, 0, 'Panamericana Norte y Oe10');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3177'), 'ida', 4, 0, 'Sector Carapungo');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3179'), 'ida', 5, 0, 'Sector San Miguel / Calderón');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3181'), 'ida', 6, 0, 'Sector Paqueloma');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3145'), 'ida', 7, 0, 'Panamericana Norte · Acceso Vía Collas');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'ida', 8, 1, 'Terminal de Pasajeros · Aeropuerto Internacional Mariscal Sucre');

INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'UIO-NAIQ'), 'retorno', 1, 1, 'Salida Aeropuerto Internacional (Vía Collas) · cada ~20 min');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-4354'), 'retorno', 2, 0, 'Panamericana Norte (S-N) · Salida Vía Collas');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3161'), 'retorno', 3, 0, 'Sector Paqueloma (N-S)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3159'), 'retorno', 4, 0, 'Panamericana Norte y E3');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3157'), 'retorno', 5, 0, 'Sector Carapungo (E-O)');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3170'), 'retorno', 6, 0, 'Panamericana Norte y Oe10');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, (SELECT id FROM paradas WHERE codigo = 'DMQ-3146'), 'retorno', 7, 0, 'Sector Cayapas');
INSERT INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, observaciones) VALUES (255, 5249, 'retorno', 8, 1, 'Llegada Terminal Terrestre Carcelén');
