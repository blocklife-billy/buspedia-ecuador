-- 030_clarify_naiq_airport_names.sql
-- Clarify the local abbreviation "NAIQ" to "Aeropuerto Internacional (NAIQ / Tababela)"
-- across Quito's 3 airport routes (198, 199, 200) and any stops referencing NAIQ.

UPDATE rutas
SET nombre = REPLACE(nombre, 'NAIQ', 'Aeropuerto Internacional (NAIQ / Tababela)'),
    destino = REPLACE(destino, 'NAIQ', 'Aeropuerto Internacional (NAIQ / Tababela)'),
    descripcion = REPLACE(descripcion, 'NAIQ', 'Aeropuerto Internacional Mariscal Sucre (NAIQ / Tababela)')
WHERE nombre LIKE '%NAIQ%' OR destino LIKE '%NAIQ%';

UPDATE paradas
SET nombre = REPLACE(nombre, 'NAIQ', 'Aeropuerto Internacional (NAIQ / Tababela)')
WHERE nombre LIKE '%NAIQ%';
