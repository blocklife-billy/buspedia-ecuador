-- 022_fix_r61_carcelen_terminal_coords.sql
-- Snap Carcelen Bajo terminal (Calle M y Psj 2) and Iglesia San Lucas stops directly onto the verified BRouter bidirectional tracks:
--   - Calle M y Psj 2: (-0.076171, -78.456985) exact shared start of SUR and end of NORTE on E12 / N90B
--   - Iglesia San Lucas: (-0.075375, -78.463988) exact point on NORTE track along N91 / E5B

UPDATE paradas
SET latitud = -0.076171,
    longitud = -78.456985,
    direccion = 'Calle E12 (Calle M) y N90B, Estación Carcelén Bajo'
WHERE codigo = 'OSM-R61-CALLEM';

UPDATE paradas
SET latitud = -0.075375,
    longitud = -78.463988,
    direccion = 'Calle N91 y E5B, sector Iglesia San Lucas (Carcelén Bajo)'
WHERE codigo = 'OSM-R61-SANLUCAS';

UPDATE ruta_parada
SET observaciones = 'Terminal Norte Carcelén Bajo · Inicio recorrido Norte-Sur (E12 y N90B)'
WHERE ruta_id = 4 AND sentido = 'sur' AND orden = 1;

UPDATE ruta_parada
SET observaciones = 'Terminal Norte Carcelén Bajo · Fin recorrido Sur-Norte (E12 y N90B)'
WHERE ruta_id = 4 AND sentido = 'norte' AND orden = 46;
