-- 026_mark_dmq_2025_planned_routes.sql
-- Mark all 19 DMQ 2025 restructuring planned/proposed routes as estado = 'planificada'
-- and fix tipo_ruta = 'Rural / Parroquial' on PR-01..PR-03 (previously tagged Convencional).

-- 1. Programa Chocó Andino (3 nuevas rutas rurales sin operadora)
UPDATE rutas
SET estado = 'planificada'
WHERE slug IN (
  'quito-ch-01-san-antonio-de-pichincha',
  'quito-ch-02-nanegalito-nanegal',
  'quito-ch-03-nanegalito-gualea-pacto'
);

-- 2. Programa Parroquias Rurales / Ruta Escondida (3 nuevas rutas rurales sin operadora)
UPDATE rutas
SET estado = 'planificada',
    tipo_ruta = 'Rural / Parroquial'
WHERE slug IN (
  'quito-pr-01-guayllabamba-san-jose-de',
  'quito-pr-02-puellaro-san-jose-de',
  'quito-pr-03-san-antonio-de-pichincha'
);

-- 3. Rutas Transversales Metro de Quito (4 rutas del plan de reestructuración DMQ 2025)
UPDATE rutas
SET estado = 'planificada'
WHERE slug IN (
  'quito-transversal-mt-01',
  'quito-transversal-mt-02',
  'quito-transversal-mt-03',
  'quito-transversal-mt-chilbu'
);

-- 4. Nuevos ramales planificados (9 rutas etiquetadas 'Crear Ramal' en reestructuración DMQ 2025)
UPDATE rutas
SET estado = 'planificada'
WHERE slug IN (
  'quito-003-bermeo-colmena',
  'quito-040-jardin-del-valle-auqui',
  'quito-051-atucucho-em-el-labrador',
  'quito-083-el-eden-h-eugenio',
  'quito-118-carmen-bajo-em-el-labrador',
  'quito-118-quintana-marin',
  'quito-130-la-pulida-em-el',
  'quito-219-san-alfonso-pintag-marin',
  'quito-246-amaguana-san-carlos-cataguango'
);
