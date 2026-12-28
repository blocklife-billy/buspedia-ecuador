-- ============================================================
-- Migración 008: Limpiar autobús de prueba (128 / PEI-7890)
-- e incorporar marcas, modelos y unidades reales representativas
-- de la EPMTPQ (Quito: Trolebús y Ecovía).
-- ============================================================

-- 1. Eliminar la unidad de prueba/simulación id=2 (numero_flota='128', matricula='PEI-7890')
DELETE FROM autobus_ruta
WHERE autobus_id IN (
  SELECT id FROM autobuses WHERE numero_flota = '128' AND matricula = 'PEI-7890'
);

DELETE FROM autobuses
WHERE numero_flota = '128' AND matricula = 'PEI-7890';

-- 2. Agregar fabricantes reales del sistema BRT de Quito (conservando Mercedes-Benz y Marcopolo)
INSERT OR IGNORE INTO marcas (nombre, slug, pais_origen, sitio_web, descripcion)
VALUES (
  'Yutong',
  'yutong',
  'China',
  'https://www.yutong.com',
  'Fabricante chino líder en autobuses y trolebuses eléctricos. Proveedor de la flota de 60 trolebuses 100% eléctricos incorporados por la EPMTPQ en Quito en 2025.'
);

INSERT OR IGNORE INTO marcas (nombre, slug, pais_origen, sitio_web, descripcion)
VALUES (
  'Volvo',
  'volvo',
  'Suecia',
  'https://www.volvobuses.com',
  'Fabricante sueco de chasis y autobuses de alta capacidad, amplia presencia histórica en los corredores Ecovía y Trolebús de Quito (series B10M, B12M y biarticulados B340M).'
);

INSERT OR IGNORE INTO marcas (nombre, slug, pais_origen, sitio_web, descripcion)
VALUES (
  'Hispano Carrocera',
  'hispano-carrocera',
  'España',
  NULL,
  'Histórica carrocera española (Zaragoza) responsable del carrozado de la flota original de 113 trolebuses articulados inaugurada en Quito en 1995 sobre chasis Mercedes-Benz.'
);

-- 3. Agregar modelos reales emblemáticos de la EPMTPQ (conservando Marcopolo Gran Viale BRT Articulado)
INSERT OR IGNORE INTO modelos (
  marca_id, nombre, slug, tipo_vehiculo, tipo_carroceria,
  longitud_metros, capacidad_pasajeros, tipo_combustible, norma_emisiones, descripcion
)
SELECT
  m.id,
  'ZK6180BE (Trolebús Eléctrico)',
  'yutong-zk6180be-trolebus',
  'Trolebús Articulado',
  'Yutong Integral',
  18.42,
  160,
  'Eléctrico (catenaria + batería auxiliar 75 km)',
  'Cero Emisiones',
  'Trolebús articulado 100% eléctrico de 18,42 m incorporado por la EPMTPQ en marzo de 2025 (lote de 60 unidades). Equipado con baterías de respaldo de 75 km de autonomía, 20 cámaras de seguridad, puertos USB y pantallas de información.'
FROM marcas m
WHERE m.slug = 'yutong';

INSERT OR IGNORE INTO modelos (
  marca_id, nombre, slug, tipo_vehiculo, tipo_carroceria,
  longitud_metros, capacidad_pasajeros, tipo_combustible, norma_emisiones, descripcion
)
SELECT
  m.id,
  'B340M / Marcopolo Gran Viale BRT Biarticulado',
  'volvo-b340m-gran-viale-brt-biarticulado',
  'Biarticulado BRT',
  'Marcopolo Gran Viale BRT (Superpolo)',
  27.0,
  250,
  'Diésel',
  'Euro III',
  'Autobús biarticulado de 27 metros y 250 pasajeros de capacidad sobre chasis Volvo B340M (340 HP, transmisión ZF Ecolife) con carrocería Marcopolo Gran Viale BRT. Lote de 80 unidades incorporado por la EPMTPQ en 2016.'
FROM marcas m
WHERE m.slug = 'volvo';

INSERT OR IGNORE INTO modelos (
  marca_id, nombre, slug, tipo_vehiculo, tipo_carroceria,
  longitud_metros, capacidad_pasajeros, tipo_combustible, norma_emisiones, descripcion
)
SELECT
  m.id,
  'O405GTZ / Hispano Carrocera',
  'mercedes-benz-o405gtz-hispano',
  'Trolebús Articulado',
  'Hispano Carrocera',
  18.0,
  160,
  'Eléctrico (catenaria + generador auxiliar)',
  'Eléctrico',
  'Emblemático trolebús articulado original del Corredor Trolebús de Quito (inaugurado el 17 de diciembre de 1995). Chasis Mercedes-Benz, equipo eléctrico Kiepe y carrocería española Hispano Carrocera (flota inicial 001–113).'
FROM marcas m
WHERE m.slug = 'mercedes-benz';

INSERT OR IGNORE INTO modelos (
  marca_id, nombre, slug, tipo_vehiculo, tipo_carroceria,
  longitud_metros, capacidad_pasajeros, tipo_combustible, norma_emisiones, descripcion
)
SELECT
  m.id,
  'B10M / Marcopolo Viale Articulado',
  'volvo-b10m-marcopolo-viale',
  'Articulado BRT',
  'Marcopolo Viale',
  18.0,
  160,
  'Diésel',
  'Euro II',
  'Autobús articulado clásico de piso alto del Corredor Ecovía de Quito, con motor central Volvo B10M y carrocería Marcopolo Viale adaptado a estaciones elevadas con puertas en el costado izquierdo.'
FROM marcas m
WHERE m.slug = 'volvo';

-- 4. Insertar unidades reales documentadas de la EPMTPQ (sin matrículas ficticias)
INSERT INTO autobuses (
  empresa_id, modelo_id, ciudad_id, numero_flota, matricula,
  ano_fabricacion, fecha_inicio_servicio, tipo_combustible,
  configuracion_puertas, color, estado, descripcion
)
SELECT
  e.id, mo.id, 1, 'ET01', NULL,
  2025, '2025-03-31', 'Eléctrico',
  'Doble costado (izquierdo plataforma BRT + derecho)', 'Blanco y Azul (EPMTPQ)', 'activo',
  'Primera unidad insignia del lote de 60 trolebuses 100% eléctricos Yutong ZK6180BE incorporados al Corredor Trolebús de Quito en 2025.'
FROM empresas e, modelos mo
WHERE e.slug = 'epmtpq'
  AND mo.slug = 'yutong-zk6180be-trolebus'
  AND NOT EXISTS (SELECT 1 FROM autobuses WHERE empresa_id = e.id AND numero_flota = 'ET01');

INSERT INTO autobuses (
  empresa_id, modelo_id, ciudad_id, numero_flota, matricula,
  ano_fabricacion, fecha_inicio_servicio, tipo_combustible,
  configuracion_puertas, color, estado, descripcion
)
SELECT
  e.id, mo.id, 1, 'B01', NULL,
  2016, '2016-07-01', 'Diésel',
  '9 puertas (doble costado)', 'Rojo y Blanco (EPMTPQ)', 'activo',
  'Unidad cabecera de la flota de 80 autobuses biarticulados Volvo B340M / Marcopolo Gran Viale BRT incorporados en 2016 para reforzar los corredores de alta demanda de Quito.'
FROM empresas e, modelos mo
WHERE e.slug = 'epmtpq'
  AND mo.slug = 'volvo-b340m-gran-viale-brt-biarticulado'
  AND NOT EXISTS (SELECT 1 FROM autobuses WHERE empresa_id = e.id AND numero_flota = 'B01');

INSERT INTO autobuses (
  empresa_id, modelo_id, ciudad_id, numero_flota, matricula,
  ano_fabricacion, fecha_inicio_servicio, tipo_combustible,
  configuracion_puertas, color, estado, descripcion
)
SELECT
  e.id, mo.id, 1, '001', NULL,
  1995, '1995-12-17', 'Eléctrico',
  '3 puertas lado izquierdo', 'Blanco, Azul y Rojo (Librea Histórica)', 'preservado',
  'Primera unidad histórica del sistema Trolebús de Quito (inaugurado el 17 de diciembre de 1995), preservada tras casi tres décadas de servicio continuo en la capital.'
FROM empresas e, modelos mo
WHERE e.slug = 'epmtpq'
  AND mo.slug = 'mercedes-benz-o405gtz-hispano'
  AND NOT EXISTS (SELECT 1 FROM autobuses WHERE empresa_id = e.id AND numero_flota = '001');

-- 5. Vincular las unidades reales a sus rutas troncales
INSERT OR IGNORE INTO autobus_ruta (autobus_id, ruta_id, fecha_inicio, observaciones)
SELECT a.id, r.id, '2025-03-31', 'Operación en el Corredor Trolebús con flota 100% eléctrica.'
FROM autobuses a, rutas r
WHERE a.numero_flota = 'ET01' AND r.slug IN ('trolebus-c1', 'trolebus-c2', 'trolebus-c4');

INSERT OR IGNORE INTO autobus_ruta (autobus_id, ruta_id, fecha_inicio, observaciones)
SELECT a.id, r.id, '2016-07-01', 'Servicio de alta capacidad con unidades biarticuladas de 27 metros.'
FROM autobuses a, rutas r
WHERE a.numero_flota = 'B01' AND r.slug IN ('trolebus-c1', 'ecovia-e2');

INSERT OR IGNORE INTO autobus_ruta (autobus_id, ruta_id, fecha_inicio, fecha_fin, observaciones)
SELECT a.id, r.id, '1995-12-17', '2025-03-31', 'Unidad fundacional del Corredor Trolebús (1995–2025), preservada como patrimonio histórico.'
FROM autobuses a, rutas r
WHERE a.numero_flota = '001' AND r.slug = 'trolebus-c1';
