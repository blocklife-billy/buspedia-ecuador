// ============================================================
// Buspedia Ecuador — Scalable Paginated & Faceted Catalog API
// Route: GET /api/catalogo/:tipo
// ============================================================

const VALID_TYPES = new Set([
  "autobuses",
  "rutas",
  "paradas",
  "empresas",
  "modelos",
  "marcas",
  "ciudades",
  "provincias"
]);

const SYSTEM_LABELS = {
  trolebus: "Trolebús",
  ecovia: "Ecovía",
  "central-norte": "Central Norte",
  "sur-occidental": "Sur Occidental",
  metrovia: "Metrovía",
  urbano: "Urbano convencional"
};

const REGIONS = [
  { value: "costa", label: "Costa" },
  { value: "sierra", label: "Sierra" },
  { value: "amazonia", label: "Amazonía" }
];

const VALID_REGIONS = new Set(REGIONS.map((r) => r.value));

function normSql(col) {
  return `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(LOWER(COALESCE(${col}, '')),'á','a'),'é','e'),'í','i'),'ó','o'),'ú','u'),'ñ','n')`;
}

function normQuery(q) {
  return `%${String(q || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()}%`;
}

function corridorExpr(slugCol = "rutas.slug", nameCol = "rutas.nombre") {
  return `
    CASE
      WHEN LOWER(COALESCE(${slugCol}, '')) LIKE 'trolebus%' OR LOWER(COALESCE(${nameCol}, '')) LIKE '%troleb%' THEN 'trolebus'
      WHEN LOWER(COALESCE(${slugCol}, '')) LIKE 'ecovia%' OR LOWER(COALESCE(${nameCol}, '')) LIKE '%ecov%' THEN 'ecovia'
      WHEN LOWER(COALESCE(${slugCol}, '')) LIKE 'central-norte%' OR LOWER(COALESCE(${nameCol}, '')) LIKE '%central norte%' THEN 'central-norte'
      WHEN LOWER(COALESCE(${slugCol}, '')) LIKE 'sur-occidental%' OR LOWER(COALESCE(${nameCol}, '')) LIKE '%sur occidental%' THEN 'sur-occidental'
      WHEN LOWER(COALESCE(${slugCol}, '')) LIKE 'metrovia%' OR LOWER(COALESCE(${nameCol}, '')) LIKE '%metrov%' THEN 'metrovia'
      ELSE 'urbano'
    END
  `;
}

function naturalSortSql(col, dir = "ASC") {
  const d = dir === "DESC" ? "DESC" : "ASC";
  return `
    CASE WHEN COALESCE(${col}, '') != '' AND COALESCE(${col}, '') NOT GLOB '*[^0-9]*' THEN 0 ELSE 1 END ${d},
    CASE WHEN COALESCE(${col}, '') != '' AND COALESCE(${col}, '') NOT GLOB '*[^0-9]*' THEN CAST(${col} AS INTEGER) ELSE 0 END ${d},
    RTRIM(COALESCE(${col}, ''), '0123456789') ${d},
    LENGTH(COALESCE(${col}, '')) ${d},
    COALESCE(${col}, '') ${d}
  `;
}

function parseIntParam(raw, fallback = null) {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

async function getGeoAndCounts(env, region, provinciaId, ciudadId) {
  const buildGeo = (tableAlias) => {
    const conds = [];
    const params = [];
    if (ciudadId) {
      conds.push(`${tableAlias}.ciudad_id = ?`);
      params.push(ciudadId);
    } else if (provinciaId) {
      conds.push("ciudades.provincia_id = ?");
      params.push(provinciaId);
    } else if (region) {
      conds.push("LOWER(COALESCE(provincias.region, '')) = ?");
      params.push(region);
    }
    return {
      whereSql: conds.length ? `WHERE ${conds.join(" AND ")}` : "",
      params
    };
  };

  const busGeo = buildGeo("autobuses");
  const rutaGeo = buildGeo("rutas");
  const paradaGeo = buildGeo("paradas");
  const empGeo = buildGeo("empresas");

  const ciudadConds = [];
  const ciudadParams = [];
  if (provinciaId) {
    ciudadConds.push("ciudades.provincia_id = ?");
    ciudadParams.push(provinciaId);
  } else if (region) {
    ciudadConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    ciudadParams.push(region);
  }
  const ciudadWhereSql = ciudadConds.length ? `WHERE ${ciudadConds.join(" AND ")}` : "";

  const provWhereSql = region ? "WHERE LOWER(COALESCE(provincias.region, '')) = ?" : "";
  const provParams = region ? [region] : [];

  const [
    provinciasGeo,
    ciudadesGeo,
    cAutobuses,
    cRutas,
    cParadas,
    cEmpresas,
    cModelos,
    cMarcas,
    cCiudades,
    cProvincias
  ] = await Promise.all([
    env.DB.prepare(`
      SELECT id, nombre, codigo, region
      FROM provincias
      ORDER BY nombre ASC
    `).all(),

    env.DB.prepare(`
      SELECT
        ciudades.id,
        ciudades.nombre,
        ciudades.provincia_id,
        provincias.nombre AS provincia,
        provincias.region AS region
      FROM ciudades
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      ORDER BY ciudades.nombre ASC
    `).all(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM autobuses
      LEFT JOIN ciudades ON autobuses.ciudad_id = ciudades.id
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      ${busGeo.whereSql}
    `).bind(...busGeo.params).first(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM rutas
      LEFT JOIN ciudades ON rutas.ciudad_id = ciudades.id
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      ${rutaGeo.whereSql}
    `).bind(...rutaGeo.params).first(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM (
        SELECT 1
        FROM paradas
        LEFT JOIN ciudades ON paradas.ciudad_id = ciudades.id
        LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
        ${paradaGeo.whereSql}
        GROUP BY paradas.ciudad_id, LOWER(TRIM(paradas.nombre))
      )
    `).bind(...paradaGeo.params).first(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM empresas
      LEFT JOIN ciudades ON empresas.ciudad_id = ciudades.id
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      ${empGeo.whereSql}
    `).bind(...empGeo.params).first(),

    env.DB.prepare("SELECT COUNT(*) AS total FROM modelos").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM marcas").first(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM ciudades
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      ${ciudadWhereSql}
    `).bind(...ciudadParams).first(),

    env.DB.prepare(`
      SELECT COUNT(*) AS total
      FROM provincias
      ${provWhereSql}
    `).bind(...provParams).first()
  ]);

  return {
    geo: {
      regiones: REGIONS,
      provincias: provinciasGeo.results,
      ciudades: ciudadesGeo.results
    },
    counts: {
      autobuses: cAutobuses?.total || 0,
      rutas: cRutas?.total || 0,
      paradas: cParadas?.total || 0,
      empresas: cEmpresas?.total || 0,
      modelos: cModelos?.total || 0,
      marcas: cMarcas?.total || 0,
      ciudades: cCiudades?.total || 0,
      provincias: cProvincias?.total || 0
    }
  };
}

async function queryAutobuses(env, sp, { region, provinciaId, ciudadId, q, limit, offset }) {
  const empresaId = parseIntParam(sp.get("empresa_id"));
  const modeloId = parseIntParam(sp.get("modelo_id"));
  const marcaId = parseIntParam(sp.get("marca_id"));
  const rutaId = parseIntParam(sp.get("ruta_id"));
  const estado = (sp.get("estado") || "").trim();
  const combustible = (sp.get("combustible") || "").trim();
  const sort = sp.get("sort") || "flota_asc";

  const baseFrom = `
    FROM autobuses
    LEFT JOIN empresas ON autobuses.empresa_id = empresas.id
    LEFT JOIN modelos ON autobuses.modelo_id = modelos.id
    LEFT JOIN marcas ON modelos.marca_id = marcas.id
    LEFT JOIN ciudades ON autobuses.ciudad_id = ciudades.id
    LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
  `;

  // Scope + search (used for facet counts so users can switch values freely within scope)
  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (ciudadId) {
    scopeConds.push("autobuses.ciudad_id = ?");
    scopeParams.push(ciudadId);
  } else if (provinciaId) {
    scopeConds.push("ciudades.provincia_id = ?");
    scopeParams.push(provinciaId);
  } else if (region) {
    scopeConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    scopeParams.push(region);
  }
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("autobuses.numero_flota")} LIKE ?
      OR ${normSql("autobuses.matricula")} LIKE ?
      OR ${normSql("modelos.nombre")} LIKE ?
      OR ${normSql("marcas.nombre")} LIKE ?
      OR ${normSql("empresas.nombre")} LIKE ?
      OR ${normSql("empresas.nombre_corto")} LIKE ?
    )`);
    scopeParams.push(p, p, p, p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  // Full filter conditions
  const conds = [...scopeConds];
  const params = [...scopeParams];

  if (empresaId) {
    conds.push("autobuses.empresa_id = ?");
    params.push(empresaId);
  }
  if (modeloId) {
    conds.push("autobuses.modelo_id = ?");
    params.push(modeloId);
  }
  if (marcaId) {
    conds.push("modelos.marca_id = ?");
    params.push(marcaId);
  }
  if (estado) {
    conds.push("autobuses.estado = ?");
    params.push(estado);
  }
  if (combustible) {
    conds.push("COALESCE(autobuses.tipo_combustible, modelos.tipo_combustible) = ?");
    params.push(combustible);
  }
  if (rutaId) {
    conds.push(`EXISTS (SELECT 1 FROM autobus_ruta ar WHERE ar.autobus_id = autobuses.id AND ar.ruta_id = ?)`);
    params.push(rutaId);
  }

  const whereSql = conds.join(" AND ");

  let orderSql;
  switch (sort) {
    case "flota_desc":
      orderSql = `${naturalSortSql("autobuses.numero_flota", "DESC")}, autobuses.id DESC`;
      break;
    case "anio_desc":
      orderSql = `COALESCE(autobuses.ano_fabricacion, 0) DESC, ${naturalSortSql("autobuses.numero_flota", "ASC")}`;
      break;
    case "anio_asc":
      orderSql = `CASE WHEN autobuses.ano_fabricacion IS NULL THEN 1 ELSE 0 END ASC, autobuses.ano_fabricacion ASC, ${naturalSortSql("autobuses.numero_flota", "ASC")}`;
      break;
    case "matricula_asc":
      orderSql = `CASE WHEN COALESCE(autobuses.matricula, '') = '' THEN 1 ELSE 0 END ASC, autobuses.matricula ASC, ${naturalSortSql("autobuses.numero_flota", "ASC")}`;
      break;
    case "recientes":
      orderSql = `autobuses.id DESC`;
      break;
    case "flota_asc":
    default:
      orderSql = `${naturalSortSql("autobuses.numero_flota", "ASC")}, autobuses.id ASC`;
      break;
  }

  const [
    totalRes,
    itemsRes,
    fEmpresas,
    fModelos,
    fMarcas,
    fEstados,
    fCombustibles
  ] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`).bind(...params).first(),

    env.DB.prepare(`
      SELECT
        autobuses.id,
        autobuses.numero_flota,
        autobuses.matricula,
        autobuses.ano_fabricacion,
        COALESCE(autobuses.tipo_combustible, modelos.tipo_combustible) AS tipo_combustible,
        autobuses.estado,
        autobuses.empresa_id,
        empresas.nombre AS empresa,
        empresas.nombre_corto AS empresa_nombre_corto,
        autobuses.modelo_id,
        modelos.nombre AS modelo,
        modelos.marca_id,
        marcas.nombre AS marca,
        autobuses.ciudad_id,
        ciudades.nombre AS ciudad,
        (
          SELECT COUNT(DISTINCT ar.ruta_id)
          FROM autobus_ruta ar
          WHERE ar.autobus_id = autobuses.id
        ) AS total_rutas
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),

    env.DB.prepare(`
      SELECT
        empresas.id AS value,
        COALESCE(NULLIF(empresas.nombre_corto, ''), empresas.nombre) AS label,
        empresas.nombre AS full_label,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND autobuses.empresa_id IS NOT NULL
      GROUP BY empresas.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT
        modelos.id AS value,
        modelos.nombre AS label,
        marcas.nombre AS sub,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND autobuses.modelo_id IS NOT NULL
      GROUP BY modelos.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT
        marcas.id AS value,
        marcas.nombre AS label,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND modelos.marca_id IS NOT NULL
      GROUP BY marcas.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT
        autobuses.estado AS value,
        autobuses.estado AS label,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(autobuses.estado, '') != ''
      GROUP BY autobuses.estado
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT
        COALESCE(autobuses.tipo_combustible, modelos.tipo_combustible) AS value,
        COALESCE(autobuses.tipo_combustible, modelos.tipo_combustible) AS label,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(autobuses.tipo_combustible, modelos.tipo_combustible, '') != ''
      GROUP BY value
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      empresas: fEmpresas.results,
      modelos: fModelos.results,
      marcas: fMarcas.results,
      estados: fEstados.results,
      combustibles: fCombustibles.results
    }
  };
}

async function queryRutas(env, sp, { region, provinciaId, ciudadId, q, limit, offset }) {
  const empresaId = parseIntParam(sp.get("empresa_id"));
  const sistema = (sp.get("sistema") || "").trim().toLowerCase();
  const tipoRuta = (sp.get("tipo_ruta") || "").trim();
  const estado = (sp.get("estado") || "").trim();
  const sort = sp.get("sort") || "codigo_asc";

  const sysExpr = corridorExpr("rutas.slug", "rutas.nombre");
  const baseFrom = `
    FROM rutas
    LEFT JOIN ciudades ON rutas.ciudad_id = ciudades.id
    LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
    LEFT JOIN empresas ON rutas.empresa_id = empresas.id
  `;

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (ciudadId) {
    scopeConds.push("rutas.ciudad_id = ?");
    scopeParams.push(ciudadId);
  } else if (provinciaId) {
    scopeConds.push("ciudades.provincia_id = ?");
    scopeParams.push(provinciaId);
  } else if (region) {
    scopeConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    scopeParams.push(region);
  }
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("rutas.nombre")} LIKE ?
      OR ${normSql("rutas.nombre_corto")} LIKE ?
      OR ${normSql("rutas.origen")} LIKE ?
      OR ${normSql("rutas.destino")} LIKE ?
      OR ${normSql("empresas.nombre")} LIKE ?
      OR ${normSql("empresas.nombre_corto")} LIKE ?
    )`);
    scopeParams.push(p, p, p, p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const conds = [...scopeConds];
  const params = [...scopeParams];

  if (empresaId) {
    conds.push("rutas.empresa_id = ?");
    params.push(empresaId);
  }
  if (sistema) {
    conds.push(`(${sysExpr}) = ?`);
    params.push(sistema);
  }
  if (tipoRuta) {
    conds.push("rutas.tipo_ruta = ?");
    params.push(tipoRuta);
  }
  if (estado) {
    conds.push("rutas.estado = ?");
    params.push(estado);
  }
  const whereSql = conds.join(" AND ");

  let orderSql;
  switch (sort) {
    case "nombre_asc":
      orderSql = `rutas.nombre ASC, rutas.id ASC`;
      break;
    case "paradas_desc":
      orderSql = `total_paradas DESC, ${naturalSortSql("rutas.nombre_corto", "ASC")}`;
      break;
    case "flota_desc":
      orderSql = `total_autobuses DESC, ${naturalSortSql("rutas.nombre_corto", "ASC")}`;
      break;
    case "codigo_asc":
    default:
      orderSql = `${naturalSortSql("COALESCE(rutas.nombre_corto, rutas.nombre)", "ASC")}, rutas.id ASC`;
      break;
  }

  const [totalRes, itemsRes, fSistemas, fEmpresas, fTipos, fEstados] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`).bind(...params).first(),

    env.DB.prepare(`
      SELECT
        rutas.id,
        rutas.nombre,
        rutas.nombre_corto,
        rutas.slug,
        rutas.origen,
        rutas.destino,
        rutas.tipo_ruta,
        rutas.primera_salida,
        rutas.ultima_salida,
        rutas.estado,
        rutas.descripcion,
        rutas.ciudad_id,
        ciudades.nombre AS ciudad,
        rutas.empresa_id,
        empresas.nombre AS empresa,
        empresas.nombre_corto AS empresa_nombre_corto,
        (${sysExpr}) AS sistema,
        (
          SELECT COUNT(DISTINCT ar.autobus_id)
          FROM autobus_ruta ar
          WHERE ar.ruta_id = rutas.id
        ) AS total_autobuses,
        (
          SELECT COUNT(DISTINCT rp.parada_id)
          FROM ruta_parada rp
          WHERE rp.ruta_id = rutas.id
        ) AS total_paradas
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),

    env.DB.prepare(`
      SELECT (${sysExpr}) AS value, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere}
      GROUP BY value
      ORDER BY count DESC, value ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT
        empresas.id AS value,
        COALESCE(NULLIF(empresas.nombre_corto, ''), empresas.nombre) AS label,
        COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND rutas.empresa_id IS NOT NULL
      GROUP BY empresas.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT rutas.tipo_ruta AS value, rutas.tipo_ruta AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(rutas.tipo_ruta, '') != ''
      GROUP BY rutas.tipo_ruta
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      SELECT rutas.estado AS value, rutas.estado AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(rutas.estado, '') != ''
      GROUP BY rutas.estado
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      sistemas: fSistemas.results.map((r) => ({
        value: r.value,
        label: SYSTEM_LABELS[r.value] || r.value,
        count: r.count
      })),
      empresas: fEmpresas.results,
      tipos: fTipos.results,
      estados: fEstados.results
    }
  };
}

async function queryParadas(env, sp, { region, provinciaId, ciudadId, q, limit, offset }) {
  const tipoParada = (sp.get("tipo_parada") || "").trim().toLowerCase();
  const conexionMetro = sp.get("conexion_metro") === "1";
  const rutaId = parseIntParam(sp.get("ruta_id"));
  const sort = sp.get("sort") || "relevancia";

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (ciudadId) {
    scopeConds.push("paradas.ciudad_id = ?");
    scopeParams.push(ciudadId);
  } else if (provinciaId) {
    scopeConds.push("ciudades.provincia_id = ?");
    scopeParams.push(provinciaId);
  } else if (region) {
    scopeConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    scopeParams.push(region);
  }
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("paradas.nombre")} LIKE ?
      OR ${normSql("paradas.codigo")} LIKE ?
      OR ${normSql("paradas.transferencia")} LIKE ?
      OR ${normSql("paradas.descripcion")} LIKE ?
    )`);
    scopeParams.push(p, p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const groupCte = `
    WITH grouped_paradas AS (
      SELECT
        MIN(paradas.id) AS id,
        paradas.ciudad_id,
        MAX(ciudades.nombre) AS ciudad,
        MIN(paradas.nombre) AS nombre,
        CASE
          WHEN MAX(CASE WHEN paradas.tipo_parada = 'terminal' THEN 1 ELSE 0 END) = 1 THEN 'terminal'
          WHEN MAX(CASE WHEN paradas.tipo_parada = 'estacion' THEN 1 ELSE 0 END) = 1 THEN 'estacion'
          ELSE 'parada'
        END AS tipo_parada,
        MAX(COALESCE(paradas.conexion_metro, 0)) AS conexion_metro,
        MAX(NULLIF(paradas.transferencia, '')) AS transferencia,
        MAX(NULLIF(paradas.descripcion, '')) AS descripcion,
        MAX(NULLIF(paradas.direccion, '')) AS direccion,
        COUNT(DISTINCT paradas.id) AS plataformas,
        COUNT(DISTINCT ruta_parada.ruta_id) AS total_rutas,
        GROUP_CONCAT(DISTINCT rutas.nombre_corto) AS rutas_codigos
      FROM paradas
      LEFT JOIN ciudades ON paradas.ciudad_id = ciudades.id
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      LEFT JOIN ruta_parada ON ruta_parada.parada_id = paradas.id
      LEFT JOIN rutas ON rutas.id = ruta_parada.ruta_id
      WHERE ${scopeWhere}
      GROUP BY paradas.ciudad_id, LOWER(TRIM(paradas.nombre))
    )
  `;

  // Filter on grouped stations (note: ruta_id filter applies to underlying platforms before grouping OR via EXISTS)
  const filterConds = ["1 = 1"];
  const filterParams = [];

  if (tipoParada === "terminal") {
    filterConds.push("gp.tipo_parada = 'terminal'");
  } else if (tipoParada === "estacion") {
    filterConds.push("gp.tipo_parada = 'estacion'");
  } else if (tipoParada === "parada") {
    filterConds.push("gp.tipo_parada = 'parada'");
  }
  if (conexionMetro) {
    filterConds.push("gp.conexion_metro = 1");
  }
  if (rutaId) {
    filterConds.push(`EXISTS (
      SELECT 1
      FROM paradas p2
      JOIN ruta_parada rp2 ON rp2.parada_id = p2.id
      WHERE p2.ciudad_id = gp.ciudad_id
        AND LOWER(TRIM(p2.nombre)) = LOWER(TRIM(gp.nombre))
        AND rp2.ruta_id = ?
    )`);
    filterParams.push(rutaId);
  }
  const filterWhere = filterConds.join(" AND ");

  let orderSql;
  switch (sort) {
    case "nombre_asc":
      orderSql = `gp.nombre ASC`;
      break;
    case "nombre_desc":
      orderSql = `gp.nombre DESC`;
      break;
    case "rutas_desc":
      orderSql = `gp.total_rutas DESC, gp.nombre ASC`;
      break;
    case "relevancia":
    default:
      orderSql = `
        CASE
          WHEN gp.tipo_parada = 'terminal' THEN 1
          WHEN gp.conexion_metro = 1 THEN 2
          WHEN gp.tipo_parada = 'estacion' THEN 3
          ELSE 4
        END ASC,
        gp.total_rutas DESC,
        gp.nombre ASC
      `;
      break;
  }

  const [totalRes, itemsRes, fTipos, fMetro, fRutas] = await Promise.all([
    env.DB.prepare(`${groupCte} SELECT COUNT(*) AS total FROM grouped_paradas gp WHERE ${filterWhere}`)
      .bind(...scopeParams, ...filterParams)
      .first(),

    env.DB.prepare(`
      ${groupCte}
      SELECT *
      FROM grouped_paradas gp
      WHERE ${filterWhere}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...scopeParams, ...filterParams, limit, offset).all(),

    env.DB.prepare(`
      ${groupCte}
      SELECT tipo_parada AS value, COUNT(*) AS count
      FROM grouped_paradas
      GROUP BY tipo_parada
      ORDER BY CASE tipo_parada WHEN 'terminal' THEN 0 WHEN 'estacion' THEN 1 ELSE 2 END ASC
    `).bind(...scopeParams).all(),

    env.DB.prepare(`
      ${groupCte}
      SELECT COUNT(*) AS count
      FROM grouped_paradas
      WHERE conexion_metro = 1
    `).bind(...scopeParams).first(),

    env.DB.prepare(`
      SELECT
        rutas.id AS value,
        COALESCE(NULLIF(rutas.nombre_corto, ''), rutas.nombre) AS label,
        rutas.nombre AS full_label,
        COUNT(DISTINCT paradas.ciudad_id || '|' || LOWER(TRIM(paradas.nombre))) AS count
      FROM paradas
      LEFT JOIN ciudades ON paradas.ciudad_id = ciudades.id
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      JOIN ruta_parada ON ruta_parada.parada_id = paradas.id
      JOIN rutas ON rutas.id = ruta_parada.ruta_id
      WHERE ${scopeWhere}
      GROUP BY rutas.id
      ORDER BY ${naturalSortSql("COALESCE(rutas.nombre_corto, rutas.nombre)", "ASC")}
    `).bind(...scopeParams).all()
  ]);

  const items = itemsRes.results.map((r) => ({
    ...r,
    conexion_metro: Boolean(r.conexion_metro),
    rutas_lista: r.rutas_codigos
      ? String(r.rutas_codigos)
          .split(",")
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
      : []
  }));

  return {
    items,
    total: totalRes?.total || 0,
    facets: {
      tipos: fTipos.results.map((r) => ({
        value: r.value,
        label:
          r.value === "terminal"
            ? "Terminales"
            : r.value === "estacion"
              ? "Estaciones BRT"
              : "Paradas convencionales",
        count: r.count
      })),
      metro_count: fMetro?.count || 0,
      rutas: fRutas.results
    }
  };
}

async function queryEmpresas(env, sp, { region, provinciaId, ciudadId, q, limit, offset }) {
  const tipo = (sp.get("empresa_tipo") || sp.get("tipo") || "").trim();
  const estado = (sp.get("estado") || "").trim();
  const sort = sp.get("sort") || "nombre_asc";

  const baseFrom = `
    FROM empresas
    LEFT JOIN ciudades ON empresas.ciudad_id = ciudades.id
    LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
  `;

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (ciudadId) {
    scopeConds.push("empresas.ciudad_id = ?");
    scopeParams.push(ciudadId);
  } else if (provinciaId) {
    scopeConds.push("ciudades.provincia_id = ?");
    scopeParams.push(provinciaId);
  } else if (region) {
    scopeConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    scopeParams.push(region);
  }
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("empresas.nombre")} LIKE ?
      OR ${normSql("empresas.nombre_corto")} LIKE ?
      OR ${normSql("empresas.tipo")} LIKE ?
      OR ${normSql("empresas.descripcion")} LIKE ?
    )`);
    scopeParams.push(p, p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const conds = [...scopeConds];
  const params = [...scopeParams];
  if (tipo) {
    conds.push("empresas.tipo = ?");
    params.push(tipo);
  }
  if (estado) {
    conds.push("empresas.estado = ?");
    params.push(estado);
  }
  const whereSql = conds.join(" AND ");

  let orderSql = "empresas.nombre ASC";
  if (sort === "rutas_desc") orderSql = "total_rutas DESC, empresas.nombre ASC";
  else if (sort === "flota_desc") orderSql = "total_autobuses DESC, empresas.nombre ASC";

  const [totalRes, itemsRes, fTipos, fEstados] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`
      SELECT
        empresas.id,
        empresas.nombre,
        empresas.nombre_corto,
        empresas.slug,
        empresas.tipo,
        empresas.descripcion,
        empresas.estado,
        empresas.ciudad_id,
        ciudades.nombre AS ciudad,
        (SELECT COUNT(*) FROM rutas WHERE rutas.empresa_id = empresas.id) AS total_rutas,
        (SELECT COUNT(*) FROM autobuses WHERE autobuses.empresa_id = empresas.id) AS total_autobuses
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),
    env.DB.prepare(`
      SELECT empresas.tipo AS value, empresas.tipo AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(empresas.tipo, '') != ''
      GROUP BY empresas.tipo
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),
    env.DB.prepare(`
      SELECT empresas.estado AS value, empresas.estado AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(empresas.estado, '') != ''
      GROUP BY empresas.estado
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      tipos: fTipos.results,
      estados: fEstados.results
    }
  };
}

async function queryModelos(env, sp, { q, limit, offset }) {
  const marcaId = parseIntParam(sp.get("marca_id"));
  const combustible = (sp.get("combustible") || "").trim();
  const tipoVehiculo = (sp.get("tipo_vehiculo") || "").trim();
  const sort = sp.get("sort") || "nombre_asc";

  const baseFrom = `
    FROM modelos
    JOIN marcas ON modelos.marca_id = marcas.id
  `;

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("modelos.nombre")} LIKE ?
      OR ${normSql("marcas.nombre")} LIKE ?
      OR ${normSql("modelos.tipo_vehiculo")} LIKE ?
      OR ${normSql("modelos.tipo_carroceria")} LIKE ?
      OR ${normSql("modelos.tipo_combustible")} LIKE ?
    )`);
    scopeParams.push(p, p, p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const conds = [...scopeConds];
  const params = [...scopeParams];
  if (marcaId) {
    conds.push("modelos.marca_id = ?");
    params.push(marcaId);
  }
  if (combustible) {
    conds.push("modelos.tipo_combustible = ?");
    params.push(combustible);
  }
  if (tipoVehiculo) {
    conds.push("modelos.tipo_vehiculo = ?");
    params.push(tipoVehiculo);
  }
  const whereSql = conds.join(" AND ");

  let orderSql = "modelos.nombre ASC";
  if (sort === "flota_desc") orderSql = "total_autobuses DESC, modelos.nombre ASC";
  else if (sort === "capacidad_desc") orderSql = "COALESCE(modelos.capacidad_pasajeros, 0) DESC, modelos.nombre ASC";
  else if (sort === "longitud_desc") orderSql = "COALESCE(modelos.longitud_metros, 0) DESC, modelos.nombre ASC";

  const [totalRes, itemsRes, fMarcas, fCombustibles, fTipos] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`
      SELECT
        modelos.id,
        modelos.nombre,
        modelos.slug,
        modelos.tipo_vehiculo,
        modelos.tipo_carroceria,
        modelos.longitud_metros,
        modelos.capacidad_pasajeros,
        modelos.tipo_combustible,
        modelos.norma_emisiones,
        modelos.descripcion,
        modelos.marca_id,
        marcas.nombre AS marca,
        (SELECT COUNT(*) FROM autobuses WHERE autobuses.modelo_id = modelos.id) AS total_autobuses
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),
    env.DB.prepare(`
      SELECT marcas.id AS value, marcas.nombre AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere}
      GROUP BY marcas.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),
    env.DB.prepare(`
      SELECT modelos.tipo_combustible AS value, modelos.tipo_combustible AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(modelos.tipo_combustible, '') != ''
      GROUP BY modelos.tipo_combustible
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all(),
    env.DB.prepare(`
      SELECT modelos.tipo_vehiculo AS value, modelos.tipo_vehiculo AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere} AND COALESCE(modelos.tipo_vehiculo, '') != ''
      GROUP BY modelos.tipo_vehiculo
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      marcas: fMarcas.results,
      combustibles: fCombustibles.results,
      tipos: fTipos.results
    }
  };
}

async function queryMarcas(env, sp, { q, limit, offset }) {
  const pais = (sp.get("pais") || "").trim();
  const sort = sp.get("sort") || "nombre_asc";

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(
      ${normSql("marcas.nombre")} LIKE ?
      OR ${normSql("marcas.pais_origen")} LIKE ?
      OR ${normSql("marcas.descripcion")} LIKE ?
    )`);
    scopeParams.push(p, p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const conds = [...scopeConds];
  const params = [...scopeParams];
  if (pais) {
    conds.push("marcas.pais_origen = ?");
    params.push(pais);
  }
  const whereSql = conds.join(" AND ");

  let orderSql = "marcas.nombre ASC";
  if (sort === "flota_desc") orderSql = "total_autobuses DESC, marcas.nombre ASC";
  else if (sort === "modelos_desc") orderSql = "total_modelos DESC, marcas.nombre ASC";

  const [totalRes, itemsRes, fPaises] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM marcas WHERE ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`
      SELECT
        marcas.id,
        marcas.nombre,
        marcas.slug,
        marcas.pais_origen,
        marcas.sitio_web,
        marcas.descripcion,
        (SELECT COUNT(*) FROM modelos WHERE modelos.marca_id = marcas.id) AS total_modelos,
        (
          SELECT COUNT(*)
          FROM autobuses
          JOIN modelos m ON autobuses.modelo_id = m.id
          WHERE m.marca_id = marcas.id
        ) AS total_autobuses
      FROM marcas
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),
    env.DB.prepare(`
      SELECT marcas.pais_origen AS value, marcas.pais_origen AS label, COUNT(*) AS count
      FROM marcas
      WHERE ${scopeWhere} AND COALESCE(marcas.pais_origen, '') != ''
      GROUP BY marcas.pais_origen
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      paises: fPaises.results
    }
  };
}

async function queryCiudades(env, sp, { region, provinciaId, q, limit, offset }) {
  const sort = sp.get("sort") || "nombre_asc";
  const baseFrom = `
    FROM ciudades
    JOIN provincias ON ciudades.provincia_id = provincias.id
  `;

  const scopeConds = ["1 = 1"];
  const scopeParams = [];
  if (region && !provinciaId) {
    scopeConds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    scopeParams.push(region);
  }
  if (q) {
    const p = normQuery(q);
    scopeConds.push(`(${normSql("ciudades.nombre")} LIKE ? OR ${normSql("provincias.nombre")} LIKE ?)`);
    scopeParams.push(p, p);
  }
  const scopeWhere = scopeConds.join(" AND ");

  const conds = [...scopeConds];
  const params = [...scopeParams];
  if (provinciaId) {
    conds.push("ciudades.provincia_id = ?");
    params.push(provinciaId);
  }
  const whereSql = conds.join(" AND ");

  let orderSql = "ciudades.nombre ASC";
  if (sort === "rutas_desc") orderSql = "total_rutas DESC, ciudades.nombre ASC";
  else if (sort === "flota_desc") orderSql = "total_autobuses DESC, ciudades.nombre ASC";

  const [totalRes, itemsRes, fProvincias] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${baseFrom} WHERE ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`
      SELECT
        ciudades.id,
        ciudades.nombre,
        ciudades.slug,
        ciudades.descripcion,
        ciudades.provincia_id,
        provincias.nombre AS provincia,
        (SELECT COUNT(*) FROM rutas WHERE rutas.ciudad_id = ciudades.id) AS total_rutas,
        (SELECT COUNT(*) FROM autobuses WHERE autobuses.ciudad_id = ciudades.id) AS total_autobuses,
        (SELECT COUNT(*) FROM empresas WHERE empresas.ciudad_id = ciudades.id) AS total_empresas
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all(),
    env.DB.prepare(`
      SELECT provincias.id AS value, provincias.nombre AS label, COUNT(*) AS count
      ${baseFrom}
      WHERE ${scopeWhere}
      GROUP BY provincias.id
      ORDER BY count DESC, label ASC
    `).bind(...scopeParams).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {
      provincias: fProvincias.results
    }
  };
}

async function queryProvincias(env, sp, { region, q, limit, offset }) {
  const sort = sp.get("sort") || "nombre_asc";
  const conds = ["1 = 1"];
  const params = [];
  if (region) {
    conds.push("LOWER(COALESCE(provincias.region, '')) = ?");
    params.push(region);
  }
  if (q) {
    const p = normQuery(q);
    conds.push(`(${normSql("provincias.nombre")} LIKE ? OR ${normSql("provincias.codigo")} LIKE ?)`);
    params.push(p, p);
  }
  const whereSql = conds.join(" AND ");

  let orderSql = "provincias.nombre ASC";
  if (sort === "ciudades_desc") orderSql = "total_ciudades DESC, provincias.nombre ASC";

  const [totalRes, itemsRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM provincias WHERE ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`
      SELECT
        provincias.id,
        provincias.nombre,
        provincias.codigo,
        provincias.slug,
        provincias.region,
        provincias.descripcion,
        (SELECT COUNT(*) FROM ciudades WHERE ciudades.provincia_id = provincias.id) AS total_ciudades,
        (
          SELECT COUNT(*)
          FROM rutas
          JOIN ciudades c ON rutas.ciudad_id = c.id
          WHERE c.provincia_id = provincias.id
        ) AS total_rutas,
        (
          SELECT COUNT(*)
          FROM autobuses
          JOIN ciudades c ON autobuses.ciudad_id = c.id
          WHERE c.provincia_id = provincias.id
        ) AS total_autobuses
      FROM provincias
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all()
  ]);

  return {
    items: itemsRes.results,
    total: totalRes?.total || 0,
    facets: {}
  };
}

export async function handleCatalogRequest(tipo, url, env, jsonResponse) {
  if (!VALID_TYPES.has(tipo)) {
    return jsonResponse(
      { success: false, error: `Tipo de catálogo no válido: ${tipo}` },
      400
    );
  }

  try {
    const sp = url.searchParams;
    const rawRegion = (sp.get("region") || "").trim().toLowerCase();
    const region = VALID_REGIONS.has(rawRegion) ? rawRegion : null;
    const provinciaId = parseIntParam(sp.get("provincia_id"));
    const ciudadId = parseIntParam(sp.get("ciudad_id"));
    const q = (sp.get("q") || "").trim();
    const limit = clamp(parseIntParam(sp.get("limit"), 24), 1, 100);
    const requestedPage = clamp(parseIntParam(sp.get("page"), 1), 1, 10000);
    const offset = (requestedPage - 1) * limit;

    const ctx = { region, provinciaId, ciudadId, q, limit, offset };

    const runner = {
      autobuses: queryAutobuses,
      rutas: queryRutas,
      paradas: queryParadas,
      empresas: queryEmpresas,
      modelos: queryModelos,
      marcas: queryMarcas,
      ciudades: queryCiudades,
      provincias: queryProvincias
    }[tipo];

    const [geoAndCounts, result] = await Promise.all([
      getGeoAndCounts(env, region, provinciaId, ciudadId),
      runner(env, sp, ctx)
    ]);

    const total = result.total;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return jsonResponse({
      success: true,
      tipo,
      data: result.items,
      pagination: {
        page: requestedPage,
        limit,
        total,
        total_pages: totalPages
      },
      facets: result.facets,
      geo: geoAndCounts.geo,
      counts: geoAndCounts.counts
    });
  } catch (error) {
    return jsonResponse(
      { success: false, error: error.message },
      500
    );
  }
}
