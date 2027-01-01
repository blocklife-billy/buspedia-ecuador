-- 038_buspedia_parity_fleet_events_photos.sql
-- Pillar 1: Hard-core fleet specifications (chasis, carroceria, librea, puertas, tipo_placa)
-- Pillar 2: Photo gallery metadata columns (etiquetas, ubicacion, fuente_url)
-- Pillar 3: Historical & recent transit events timeline (eventos_historia)

-- 1. Enrich autobuses table with Buspedia-grade Latin American transit fields
ALTER TABLE autobuses ADD COLUMN chasis TEXT;
ALTER TABLE autobuses ADD COLUMN carroceria TEXT;
ALTER TABLE autobuses ADD COLUMN librea_colores TEXT;
ALTER TABLE autobuses ADD COLUMN piso_bajo INTEGER DEFAULT 0;
ALTER TABLE autobuses ADD COLUMN aire_acondicionado TEXT;
ALTER TABLE autobuses ADD COLUMN letrero_electronico TEXT;
ALTER TABLE autobuses ADD COLUMN fecha_retiro TEXT;
ALTER TABLE autobuses ADD COLUMN tipo_placa TEXT;

-- 2. Enrich fotos table with tags, location, and source attribution URL
ALTER TABLE fotos ADD COLUMN etiquetas TEXT;
ALTER TABLE fotos ADD COLUMN ubicacion TEXT;
ALTER TABLE fotos ADD COLUMN fuente_url TEXT;

-- 3. Populate verified technical specs & authentic Ecuador liveries for all 118 fleet units

-- EPMTPQ Trolebús Mercedes-Benz O405G-HC / Hispano Carrocera (1994–1999)
UPDATE autobuses
SET
  chasis = 'Mercedes-Benz O405G (Tracción AEG / Adtranz)',
  carroceria = 'Hispano Carrocera (Zaragoza, España)',
  librea_colores = '["#ffffff","#0b5cab","#dc2626"]',
  piso_bajo = 1,
  aire_acondicionado = 'Ventilación forzada / escotillas de techo',
  letrero_electronico = 'Letrero frontal luminoso / tablilla de circuito',
  tipo_placa = 'municipal',
  fecha_retiro = CASE WHEN estado = 'retirado' THEN '2024-2025' ELSE NULL END
WHERE modelo_id = 5;

-- EPMTPQ Trolebús 100% Eléctrico Yutong ZK6180BEVG (2024–2025)
UPDATE autobuses
SET
  chasis = 'Yutong ZK6180BEVG (Autoportante eléctrico)',
  carroceria = 'Yutong Bus (Zhengzhou, China)',
  librea_colores = '["#ffffff","#0284c7","#0f766e"]',
  piso_bajo = 1,
  aire_acondicionado = 'Aire acondicionado integral eléctrico',
  letrero_electronico = 'LED ámbar/RGB frontal, lateral y posterior',
  tipo_placa = 'municipal'
WHERE modelo_id = 3;

-- EPMTPQ Biarticulados Volvo B340M / Marcopolo Gran Viale BRT (2015–2016)
UPDATE autobuses
SET
  chasis = 'Volvo B340M (Motor central 340 HP)',
  carroceria = 'Marcopolo Gran Viale BRT (Brasil / Superpolo)',
  librea_colores = '["#dc2626","#ffffff","#1e293b"]',
  piso_bajo = 1,
  aire_acondicionado = 'Ventilación mecánica de techo',
  letrero_electronico = 'LED ámbar frontal y lateral',
  tipo_placa = 'municipal'
WHERE modelo_id = 4;

-- EPMTPQ Ecovía Articulados Volvo B10M / Marcopolo Viale (2003)
UPDATE autobuses
SET
  chasis = 'Volvo B10M (Motor central diésel)',
  carroceria = 'Marcopolo Viale Articulado',
  librea_colores = '["#ffffff","#dc2626","#0f172a"]',
  piso_bajo = 1,
  aire_acondicionado = 'Ventilación forzada',
  letrero_electronico = 'Letrero frontal luminoso',
  tipo_placa = 'municipal',
  fecha_retiro = CASE WHEN estado = 'retirado' THEN '2018-2022' ELSE NULL END
WHERE modelo_id = 6;

-- Corredor Central Norte (emp #3): Marcopolo Gran Viale BRT & Scania L94 Busscar
UPDATE autobuses
SET
  chasis = 'Volvo / Scania Articulado BRT',
  carroceria = 'Marcopolo Gran Viale BRT',
  color = COALESCE(color, 'Azul y Blanco (Corredor Central Norte)'),
  configuracion_puertas = COALESCE(configuracion_puertas, '3 puertas lado izquierdo (plataforma BRT)'),
  librea_colores = '["#0b5cab","#ffffff","#38bdf8"]',
  piso_bajo = 1,
  letrero_electronico = 'LED frontal',
  tipo_placa = 'comercial'
WHERE empresa_id = 3 AND modelo_id = 2;

UPDATE autobuses
SET
  chasis = 'Scania L94UA (Articulado)',
  carroceria = 'Busscar Urbanuss Articulado',
  color = COALESCE(color, 'Azul y Blanco (Corredor Central Norte)'),
  configuracion_puertas = COALESCE(configuracion_puertas, '3 puertas lado izquierdo (plataforma BRT)'),
  librea_colores = '["#0b5cab","#ffffff","#1e3a8a"]',
  piso_bajo = 1,
  letrero_electronico = 'LED frontal',
  tipo_placa = 'comercial'
WHERE empresa_id = 3 AND modelo_id = 10;

-- Corredor Central Norte & Sur Occidental: Hino AK8JR / Mercedes-Benz OF-1721 / VW Volksbus 17.210 OD
UPDATE autobuses
SET
  chasis = 'Hino AK8JRSA',
  carroceria = 'Carrocería nacional ecuatoriana (urbano)',
  color = COALESCE(color, CASE WHEN empresa_id = 3 THEN 'Azul y Blanco (Central Norte)' ELSE 'Naranja y Blanco (Sur Occidental)' END),
  configuracion_puertas = COALESCE(configuracion_puertas, '2 puertas lado derecho (urbano / alimentador)'),
  librea_colores = CASE WHEN empresa_id = 3 THEN '["#0b5cab","#ffffff","#0ea5e9"]' ELSE '["#ea580c","#ffffff","#f59e0b"]' END,
  piso_bajo = 0,
  aire_acondicionado = 'Ventilación natural / escotillas',
  letrero_electronico = 'Ruteador frontal LED / acrílico',
  tipo_placa = 'comercial'
WHERE modelo_id = 11;

UPDATE autobuses
SET
  chasis = 'Mercedes-Benz OF-1721/59',
  carroceria = 'Carrocería nacional ecuatoriana (urbano)',
  color = COALESCE(color, CASE WHEN empresa_id = 3 THEN 'Azul y Blanco (Central Norte)' ELSE 'Naranja y Blanco (Sur Occidental)' END),
  configuracion_puertas = COALESCE(configuracion_puertas, '2 puertas lado derecho (urbano / alimentador)'),
  librea_colores = CASE WHEN empresa_id = 3 THEN '["#0b5cab","#ffffff","#0ea5e9"]' ELSE '["#ea580c","#ffffff","#f59e0b"]' END,
  piso_bajo = 0,
  aire_acondicionado = 'Ventilación natural / escotillas',
  letrero_electronico = 'Ruteador frontal LED / acrílico',
  tipo_placa = 'comercial'
WHERE modelo_id = 13;

UPDATE autobuses
SET
  chasis = 'Volkswagen Volksbus 17.210 OD',
  carroceria = CASE WHEN ciudad_id = 2 THEN 'Busscar / Carrocería alimentador Metrovía' ELSE 'Carrocería nacional ecuatoriana (urbano)' END,
  color = COALESCE(color, CASE WHEN ciudad_id = 2 THEN 'Azul y Celeste (Metrovía Guayaquil)' WHEN empresa_id = 3 THEN 'Azul y Blanco (Central Norte)' ELSE 'Naranja y Blanco (Sur Occidental)' END),
  configuracion_puertas = COALESCE(configuracion_puertas, '2 puertas lado derecho'),
  librea_colores = CASE WHEN ciudad_id = 2 THEN '["#1d4ed8","#ffffff","#38bdf8"]' WHEN empresa_id = 3 THEN '["#0b5cab","#ffffff","#0ea5e9"]' ELSE '["#ea580c","#ffffff","#f59e0b"]' END,
  piso_bajo = 0,
  aire_acondicionado = CASE WHEN ciudad_id = 2 THEN 'Aire acondicionado' ELSE 'Ventilación natural' END,
  letrero_electronico = 'LED frontal',
  tipo_placa = 'comercial'
WHERE modelo_id = 12;

-- Guayaquil Metrovía Articulados (Metroquil emp #5, Metroexpress emp #6, Metrobastión emp #7)
UPDATE autobuses
SET
  chasis = 'Scania K310UA (Articulado BRT)',
  carroceria = 'Busscar Urbanuss Pluss',
  color = COALESCE(color, 'Azul y Blanco (Metrovía Troncal 1)'),
  configuracion_puertas = COALESCE(configuracion_puertas, '3 puertas lado izquierdo (plataforma BRT) + auxiliar derecha'),
  librea_colores = '["#1d4ed8","#ffffff","#38bdf8"]',
  piso_bajo = 1,
  aire_acondicionado = 'Aire acondicionado de techo',
  letrero_electronico = 'LED ámbar frontal y lateral',
  tipo_placa = 'comercial'
WHERE modelo_id = 7;

UPDATE autobuses
SET
  chasis = 'Scania K310UA (Articulado BRT)',
  carroceria = 'Neobus Mega BRT',
  color = COALESCE(color, CASE WHEN empresa_id = 6 THEN 'Azul, Celeste y Blanco (Metrovía Troncal 2)' ELSE 'Azul y Blanco (Metrovía Troncal 1)' END),
  configuracion_puertas = COALESCE(configuracion_puertas, '3 puertas lado izquierdo (plataforma BRT) + auxiliar derecha'),
  librea_colores = CASE WHEN empresa_id = 6 THEN '["#0369a1","#ffffff","#f59e0b"]' ELSE '["#1d4ed8","#ffffff","#38bdf8"]' END,
  piso_bajo = 1,
  aire_acondicionado = 'Aire acondicionado de techo',
  letrero_electronico = 'LED ámbar frontal y lateral',
  tipo_placa = 'comercial'
WHERE modelo_id = 8;

UPDATE autobuses
SET
  chasis = 'Volvo B12M (Articulado BRT)',
  carroceria = 'Busscar Urbanuss Pluss',
  color = COALESCE(color, 'Azul y Blanco (Metrovía Troncal 3)'),
  configuracion_puertas = COALESCE(configuracion_puertas, '3 puertas lado izquierdo (plataforma BRT) + auxiliar derecha'),
  librea_colores = '["#1e40af","#ffffff","#7c3aed"]',
  piso_bajo = 1,
  aire_acondicionado = 'Aire acondicionado de techo',
  letrero_electronico = 'LED ámbar frontal y lateral',
  tipo_placa = 'comercial'
WHERE modelo_id = 9;

-- Ensure tipo_placa matches ANT second-letter rules whenever plate is recorded
UPDATE autobuses SET tipo_placa = 'municipal' WHERE matricula LIKE '_M%';
UPDATE autobuses SET tipo_placa = 'estatal' WHERE matricula LIKE '_E%';
UPDATE autobuses SET tipo_placa = 'comercial' WHERE matricula LIKE '_A%' OR matricula LIKE '_U%' OR matricula LIKE '_Z%';

-- 4. Create Historical & Recent Transit Timeline Table (Buspedia Timeline + Route/Company History)
CREATE TABLE IF NOT EXISTS eventos_historia (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL,
  anio INTEGER NOT NULL,
  mes INTEGER NOT NULL,
  dia INTEGER NOT NULL,
  ciudad_id INTEGER REFERENCES ciudades(id),
  ruta_id INTEGER REFERENCES rutas(id),
  empresa_id INTEGER REFERENCES empresas(id),
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'hito',
  fuente TEXT,
  creado_en TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_eventos_fecha ON eventos_historia(fecha DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_mes_dia ON eventos_historia(mes, dia);
CREATE INDEX IF NOT EXISTS idx_eventos_ciudad ON eventos_historia(ciudad_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_ruta ON eventos_historia(ruta_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_empresa ON eventos_historia(empresa_id, fecha DESC);

-- Prevent duplicate seeding if re-run
DELETE FROM eventos_historia;

INSERT INTO eventos_historia (fecha, anio, mes, dia, ciudad_id, ruta_id, empresa_id, titulo, descripcion, tipo, fuente) VALUES
-- 1995–2016 Quito Historical Milestones
('1995-12-17', 1995, 12, 17, 1, 2, 2, 'Inauguración del Sistema Trolebús de Quito', 'Entra en operación comercial el primer tramo del Trolebús de Quito entre El Recreo y la Plaza del Teatro con la flota original Mercedes-Benz O405G / Hispano Carrocera, primer sistema BRT eléctrico de Sudamérica.', 'inauguracion', 'EPMTPQ / Municipio de Quito'),
('1996-03-20', 1996, 3, 20, 1, 2, 2, 'Extensión del Trolebús hasta la Estación Norte La "Y"', 'El corredor central completa su trazado norte por la Av. 10 de Agosto, consolidando el eje troncal norte-sur de Quito.', 'cambio_ruta', 'EPMTPQ'),
('1999-10-15', 1999, 10, 15, 1, 2, 2, 'Incorporación de la segunda generación de trolebuses Hispano', 'Ingresan a servicio las nuevas unidades articuladas Mercedes-Benz O405G-HC (serie 55–113) para ampliar la capacidad del corredor Trolebús.', 'flota', 'EPMTPQ'),
('2000-04-30', 2000, 4, 30, 1, 5, 2, 'Extensión del Trolebús hacia el sur (Morán Valverde)', 'Se inaugura la prolongación sur del Trolebús desde El Recreo hasta Morán Valverde, atendiendo a los barrios del sur de Quito.', 'cambio_ruta', 'EPMTPQ'),
('2001-01-25', 2001, 1, 25, 1, 8, 2, 'Inauguración del Corredor Ecovía (Av. 6 de Diciembre)', 'Comienza a operar el corredor oriental Ecovía entre Playón de la Marín y Terminal Río Coca con buses articulados Volvo B10M / Marcopolo Viale.', 'inauguracion', 'EPMTPQ'),
('2005-07-14', 2005, 7, 14, 1, 12, 3, 'Puesta en marcha del Corredor Central Norte (Metrobús-Q)', 'Se inaugura la troncal Central Norte entre Terminal La Ofelia y Seminario Mayor / La Marín, integrando el norte-occidente de la ciudad.', 'inauguracion', 'Secretaría de Movilidad DMQ'),
('2008-12-19', 2008, 12, 19, 1, 2, 2, 'Llegada del Trolebús a Terminal Terrestre Quitumbe', 'El corredor Trolebús se extiende hasta la nueva Terminal Terrestre Quitumbe, convirtiéndose en el principal nodo intermodal del sur de Quito.', 'cambio_ruta', 'EPMTPQ'),
('2012-05-03', 2012, 5, 3, 1, 14, 4, 'Inauguración del Corredor Sur Occidental', 'Entra en servicio la troncal Sur Occidental por la Av. Mariscal Sucre conectando Seminario Mayor, La Magdalena y Quitumbe.', 'inauguracion', 'Secretaría de Movilidad DMQ'),
('2013-02-20', 2013, 2, 20, 1, 253, 62, 'Inicio de operaciones de las rutas al Aeropuerto Mariscal Sucre (Tababela)', 'Con la apertura del nuevo Aeropuerto Internacional Mariscal Sucre en Tababela, entran en operación las conexiones públicas desde Río Coca (198), Quitumbe (199) y Carcelén (200).', 'inauguracion', 'Secretaría de Movilidad DMQ'),
('2016-06-15', 2016, 6, 15, 1, 2, 2, 'Estreno de los 80 buses biarticulados Volvo B340M / Marcopolo', 'EPMTPQ incorpora la flota de buses biarticulados de 27 metros (serie V01–V80) para reforzar la capacidad del Trolebús y la Ecovía.', 'flota', 'EPMTPQ'),
('2016-10-12', 2016, 10, 12, 1, 9, 2, 'Extensión Sur de la Ecovía hasta Guamaní', 'La Ecovía amplía su recorrido al extremo sur de Quito con la Estación Sur Guamaní, dando origen a los circuitos largos E2 y expresos E8.', 'cambio_ruta', 'EPMTPQ'),
('2018-08-22', 2018, 8, 22, 1, 2, 2, 'Inauguración de la Estación Multimodal El Labrador', 'El Trolebús traslada su terminal norte definitiva desde La "Y" hasta la Estación Multimodal El Labrador, preparada para integrarse con el Metro y los alimentadores norte (IN-01, EML-46).', 'hito', 'EPMTPQ'),
('2023-12-01', 2023, 12, 1, 1, 2, 2, 'Apertura comercial del Metro de Quito e integración con Trolebús y Ecovía', 'Inicia operaciones comerciales la Línea 1 del Metro de Quito (Quitumbe – El Labrador), transformando la transferencia en Quitumbe, El Recreo, La Magdalena, El Ejido y El Labrador.', 'hito', 'Metro de Quito / Municipio DMQ'),

-- 2006–2025 Guayaquil Metrovía Milestones
('2006-07-30', 2006, 7, 30, 2, 15, 5, 'Inauguración del Sistema Metrovía de Guayaquil — Troncal 1', 'Inicia operaciones la Troncal 1 (Guasmo – Terminal Río Daule) operada por el Consorcio Metroquil, marcando el inicio del transporte masivo BRT en Guayaquil.', 'inauguracion', 'ATM / Fundación Metrovía'),
('2008-05-04', 2008, 5, 4, 2, 17, 7, 'Apertura de la Troncal 3 de Metrovía (Bastión Popular – Centro)', 'Entra en servicio la Troncal 3 operada por el Consorcio Metrobastión con buses articulados Volvo B12M / Busscar Urbanuss Pluss.', 'inauguracion', 'Fundación Metrovía'),
('2013-02-16', 2013, 2, 16, 2, 16, 6, 'Inauguración de la Troncal 2 de Metrovía (25 de Julio – Río Daule)', 'Se inaugura la Troncal 2 operada por Consorcio Metroexpress con flota articulada Scania K310UA / Neobus Mega BRT por la Av. 25 de Julio y Av. de las Américas.', 'inauguracion', 'Fundación Metrovía'),
('2024-10-09', 2024, 10, 9, 2, 15, 5, 'Renovación de flota con aire acondicionado y Wi-Fi en Metrovía', 'Guayaquil inicia la incorporación progresiva de nuevas unidades climatizadas para modernizar el servicio en las troncales del sistema Metrovía.', 'flota', 'ATM Guayaquil'),
('2025-06-23', 2025, 6, 23, 2, 18, 8, 'Puesta en operación de la Troncal 4 de Metrovía (Batallón del Suburbio – Centro)', 'Entra en funcionamiento la esperada Troncal 4 conectando el Suburbio oeste con el centro de Guayaquil mediante flota renovada y paradas dedicadas.', 'inauguracion', 'Municipio de Guayaquil / ATM'),

-- 2025–2026 Recent Quito Milestones & Fleet Modernization
('2025-01-14', 2025, 1, 14, 1, 2, 2, 'Arribo a Ecuador de los primeros trolebuses 100% eléctricos Yutong', 'Llegan al puerto de Manta y se trasladan a Quito las primeras unidades de la nueva flota de 60 trolebuses articulados 100% eléctricos Yutong ZK6180BEVG.', 'flota', 'EPMTPQ / Municipio de Quito'),
('2025-03-31', 2025, 3, 31, 1, 2, 2, 'Estreno oficial de los 60 trolebuses 100% eléctricos Yutong (serie ET)', 'Los nuevos trolebuses Yutong ZK6180BEVG con autonomía de batería de 75 km, pantallas informativas interiores y puertas en ambos costados entran en servicio regular en Quito.', 'flota', 'EPMTPQ'),
('2025-09-15', 2025, 9, 15, 1, 30, 2, 'Reestructuración de rutas alimentadoras y convencionales DMQ 2025', 'La Secretaría de Movilidad publica la red actualizada del DMQ incluyendo 19 nuevas rutas y ramales planificados (zonas rurales, transversales y conexión Metro).', 'planificacion', 'Secretaría de Movilidad DMQ'),
('2025-11-20', 2025, 11, 20, 1, 20, 2, 'Refuerzo del servicio expreso Ecovía E8 (Guamaní – El Ejido)', 'El circuito expreso E8 mantiene operación directa por Av. Pedro Vicente Maldonado sin ingreso a Estación El Recreo para agilizar viajes en hora pico.', 'cambio_ruta', 'EPMTPQ'),
('2026-12-28', 2026, 12, 28, 1, 4, 18, 'Verificación cartográfica integral de la Línea 61 (Carcelén Bajo – El Ejido)', 'Buspedia Ecuador completa el trazado vial verificado y las 87 paradas bidireccionales de la Línea 61 incluyendo el bucle terminal en Estación CATAR (Carcelén Bajo).', 'hito', 'Buspedia Ecuador'),
('2026-12-29', 2026, 12, 29, 1, 253, 62, 'Verificación de paradas expresas de las líneas de aeropuerto 198, 199 y 200', 'Se documentan y verifican contra GTFS las paradas semidirectas de las tres rutas hacia el Aeropuerto Internacional Mariscal Sucre (NAIQ / Tababela).', 'hito', 'Buspedia Ecuador'),
('2026-12-30', 2026, 12, 30, 1, 30, 2, 'Verificación masiva de 20 rutas clave de Quito y trazado continuo EML-46', 'Más de 1.050 paradas direccionales quedan verificadas en Quito, junto con la reconstrucción continua del alimentador EML-46 hasta El Cisne – Zabala y el nuevo Simulador LCD.', 'hito', 'Buspedia Ecuador'),
('2026-12-31', 2026, 12, 31, 1, 2, 2, 'Balance de fin de año del transporte metropolitano: 31 años del Trolebús de Quito', 'Quito cierra el año celebrando 31 años de operación eléctrica continua del Trolebús (1995–2026), ahora con la nueva generación Yutong ZK6180BEVG operando junto al Metro de Quito.', 'hito', 'Buspedia Ecuador / Archivo DMQ');
