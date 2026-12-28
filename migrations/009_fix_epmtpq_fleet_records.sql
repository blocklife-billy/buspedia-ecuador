-- ============================================================
-- Migración 009: Corregir numeración de flota, modelos y placas
-- verificadas de la EPMTPQ (Quito) según registros reales
-- (TransPhoto / Buses Ecuador / Fotobus).
-- ============================================================

-- 1. Corregir biarticulado Volvo B340M: B01 -> V01 (placa verificada PMA-7486)
UPDATE autobuses
SET numero_flota = 'V01',
    matricula = 'PMA-7486',
    descripcion = 'Unidad cabecera (V01) de la flota de 80 autobuses biarticulados Volvo B340M / Marcopolo Gran Viale BRT incorporados por la EPMTPQ en 2016.',
    actualizado_en = CURRENT_TIMESTAMP
WHERE numero_flota = 'B01'
  AND empresa_id = (SELECT id FROM empresas WHERE slug = 'epmtpq' LIMIT 1);

-- 2. Completar matrícula verificada de ET01 (PMA-8987)
UPDATE autobuses
SET matricula = 'PMA-8987',
    actualizado_en = CURRENT_TIMESTAMP
WHERE numero_flota = 'ET01'
  AND empresa_id = (SELECT id FROM empresas WHERE slug = 'epmtpq' LIMIT 1);

-- 3. Ajustar unidad fundacional 001 -> 01 (fabricación 1994, inicio de servicio 1995-12-17)
UPDATE autobuses
SET numero_flota = '01',
    ano_fabricacion = 1994,
    descripcion = 'Primera unidad histórica (n.º 01) del sistema Trolebús de Quito, fabricada en 1994 e inaugurada el 17 de diciembre de 1995; preservada como patrimonio histórico tras casi tres décadas de servicio.',
    actualizado_en = CURRENT_TIMESTAMP
WHERE numero_flota = '001'
  AND empresa_id = (SELECT id FROM empresas WHERE slug = 'epmtpq' LIMIT 1);

-- 4. Afinar denominaciones de modelo según registro técnico
UPDATE modelos
SET nombre = 'ZK6180BEVG (Trolebús Eléctrico)',
    actualizado_en = CURRENT_TIMESTAMP
WHERE slug = 'yutong-zk6180be-trolebus';

UPDATE modelos
SET nombre = 'O405G-HC / Hispano Carrocera',
    actualizado_en = CURRENT_TIMESTAMP
WHERE slug = 'mercedes-benz-o405gtz-hispano';
