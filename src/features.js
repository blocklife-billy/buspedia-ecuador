/**
 * Buspedia Ecuador — Buspedia.top Parity APIs:
 * - City Hub Dashboard (GET /api/ciudades/:slugOrId)
 * - Transit History & Recent Events Timeline (GET /api/eventos)
 * - Spotting Photo Gallery & Photographer Profiles (GET /api/fotos)
 * - Random Page Discovery (GET /api/aleatorio)
 */

function parseTags(raw) {
  return String(raw || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export async function handleCityDashboard(slugOrId, env, jsonResponse, formatPhoto) {
  try {
    const isNum = /^\d+$/.test(String(slugOrId));
    const ciudad = await env.DB.prepare(`
      SELECT
        ciudades.id,
        ciudades.nombre,
        ciudades.slug,
        ciudades.descripcion,
        ciudades.latitud,
        ciudades.longitud,
        ciudades.provincia_id,
        provincias.nombre AS provincia,
        provincias.region AS region
      FROM ciudades
      LEFT JOIN provincias ON ciudades.provincia_id = provincias.id
      WHERE ${isNum ? "ciudades.id = ?" : "LOWER(ciudades.slug) = LOWER(?)"}
      LIMIT 1
    `)
      .bind(isNum ? Number(slugOrId) : String(slugOrId))
      .first();

    if (!ciudad) {
      return jsonResponse({ success: false, error: "Ciudad no encontrada" }, 404);
    }

    const cid = ciudad.id;

    const [
      counts,
      brandDist,
      empresasRows,
      modelosRows,
      rutasRows,
      eventosRows,
      fotosRows
    ] = await Promise.all([
      env.DB.prepare(`
        SELECT
          (SELECT COUNT(*) FROM empresas WHERE ciudad_id = ?) AS empresas,
          (SELECT COUNT(*) FROM rutas WHERE ciudad_id = ?) AS rutas,
          (SELECT COUNT(*) FROM rutas WHERE ciudad_id = ? AND LOWER(COALESCE(estado, '')) NOT LIKE '%planific%' AND LOWER(COALESCE(estado, '')) NOT LIKE '%inactiv%') AS rutas_activas,
          (SELECT COUNT(*) FROM paradas WHERE ciudad_id = ?) AS paradas,
          (SELECT COUNT(*) FROM autobuses WHERE ciudad_id = ?) AS autobuses,
          (SELECT COUNT(*) FROM autobuses WHERE ciudad_id = ? AND LOWER(COALESCE(estado, 'activo')) IN ('activo', 'en servicio', 'operativo')) AS autobuses_activos,
          (SELECT COUNT(DISTINCT modelo_id) FROM autobuses WHERE ciudad_id = ? AND modelo_id IS NOT NULL) AS modelos,
          (SELECT COUNT(*) FROM fotos WHERE ciudad_id = ? AND COALESCE(estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')) AS fotos
      `)
        .bind(cid, cid, cid, cid, cid, cid, cid, cid)
        .first(),

      env.DB.prepare(`
        SELECT
          marcas.id AS marca_id,
          marcas.nombre AS marca,
          marcas.pais_origen,
          COUNT(autobuses.id) AS total,
          SUM(CASE WHEN LOWER(COALESCE(autobuses.estado, 'activo')) IN ('activo', 'en servicio', 'operativo') THEN 1 ELSE 0 END) AS activos
        FROM autobuses
        JOIN modelos ON autobuses.modelo_id = modelos.id
        JOIN marcas ON modelos.marca_id = marcas.id
        WHERE autobuses.ciudad_id = ?
        GROUP BY marcas.id, marcas.nombre, marcas.pais_origen
        ORDER BY activos DESC, total DESC, marcas.nombre ASC
      `)
        .bind(cid)
        .all(),

      env.DB.prepare(`
        SELECT
          empresas.id,
          empresas.nombre,
          empresas.nombre_corto,
          empresas.slug,
          empresas.tipo,
          empresas.estado,
          (SELECT COUNT(*) FROM rutas WHERE rutas.empresa_id = empresas.id) AS total_rutas,
          (SELECT COUNT(*) FROM autobuses WHERE autobuses.empresa_id = empresas.id) AS total_autobuses,
          (SELECT COUNT(*) FROM autobuses WHERE autobuses.empresa_id = empresas.id AND LOWER(COALESCE(autobuses.estado, 'activo')) IN ('activo', 'en servicio', 'operativo')) AS autobuses_activos
        FROM empresas
        WHERE empresas.ciudad_id = ?
        ORDER BY total_autobuses DESC, total_rutas DESC, empresas.nombre ASC
        LIMIT 80
      `)
        .bind(cid)
        .all(),

      env.DB.prepare(`
        SELECT
          modelos.id AS modelo_id,
          modelos.nombre AS modelo,
          modelos.tipo_vehiculo,
          modelos.tipo_combustible,
          marcas.id AS marca_id,
          marcas.nombre AS marca,
          COUNT(autobuses.id) AS total,
          SUM(CASE WHEN LOWER(COALESCE(autobuses.estado, 'activo')) IN ('activo', 'en servicio', 'operativo') THEN 1 ELSE 0 END) AS activos,
          MIN(autobuses.ano_fabricacion) AS anio_min,
          MAX(autobuses.ano_fabricacion) AS anio_max,
          GROUP_CONCAT(DISTINCT COALESCE(empresas.nombre_corto, empresas.nombre)) AS operadores
        FROM autobuses
        JOIN modelos ON autobuses.modelo_id = modelos.id
        JOIN marcas ON modelos.marca_id = marcas.id
        LEFT JOIN empresas ON autobuses.empresa_id = empresas.id
        WHERE autobuses.ciudad_id = ?
        GROUP BY modelos.id, modelos.nombre, modelos.tipo_vehiculo, modelos.tipo_combustible, marcas.id, marcas.nombre
        ORDER BY activos DESC, total DESC
      `)
        .bind(cid)
        .all(),

      env.DB.prepare(`
        SELECT
          rutas.id,
          rutas.nombre,
          rutas.nombre_corto,
          rutas.origen,
          rutas.destino,
          rutas.tipo_ruta,
          rutas.estado,
          empresas.nombre_corto AS empresa_nombre_corto,
          empresas.nombre AS empresa,
          (SELECT COUNT(DISTINCT parada_id) FROM ruta_parada WHERE ruta_parada.ruta_id = rutas.id) AS total_paradas,
          (SELECT COUNT(DISTINCT autobus_id) FROM autobus_ruta WHERE autobus_ruta.ruta_id = rutas.id) AS total_autobuses
        FROM rutas
        LEFT JOIN empresas ON rutas.empresa_id = empresas.id
        WHERE rutas.ciudad_id = ?
        ORDER BY
          CASE
            WHEN LOWER(COALESCE(rutas.tipo_ruta, '')) LIKE '%troncal%' OR LOWER(COALESCE(rutas.tipo_ruta, '')) LIKE '%brt%' THEN 1
            WHEN LOWER(COALESCE(rutas.tipo_ruta, '')) LIKE '%aeropuerto%' OR rutas.nombre_corto IN ('198','199','200') THEN 2
            ELSE 3
          END,
          total_autobuses DESC,
          total_paradas DESC,
          rutas.nombre_corto ASC
        LIMIT 30
      `)
        .bind(cid)
        .all(),

      env.DB.prepare(`
        SELECT
          e.id, e.fecha, e.anio, e.mes, e.dia, e.titulo, e.descripcion, e.tipo, e.fuente,
          e.ruta_id, r.nombre_corto AS ruta_nombre_corto, r.nombre AS ruta_nombre,
          e.empresa_id, emp.nombre_corto AS empresa_nombre_corto, emp.nombre AS empresa_nombre
        FROM eventos_historia e
        LEFT JOIN rutas r ON e.ruta_id = r.id
        LEFT JOIN empresas emp ON e.empresa_id = emp.id
        WHERE e.ciudad_id = ?
        ORDER BY e.fecha DESC, e.id DESC
        LIMIT 30
      `)
        .bind(cid)
        .all(),

      env.DB.prepare(`
        SELECT
          f.id, f.clave_r2, f.nombre_archivo, f.fotografo, f.fecha_toma,
          f.descripcion, f.licencia, f.etiquetas, f.ubicacion, f.fuente_url,
          f.autobus_id, f.ruta_id, f.empresa_id, f.modelo_id, f.ciudad_id,
          a.numero_flota, a.matricula,
          r.nombre_corto AS ruta_nombre_corto, r.nombre AS ruta_nombre,
          emp.nombre_corto AS empresa_nombre_corto, emp.nombre AS empresa_nombre,
          m.nombre AS modelo_nombre
        FROM fotos f
        LEFT JOIN autobuses a ON f.autobus_id = a.id
        LEFT JOIN rutas r ON f.ruta_id = r.id
        LEFT JOIN empresas emp ON f.empresa_id = emp.id
        LEFT JOIN modelos m ON COALESCE(f.modelo_id, a.modelo_id) = m.id
        WHERE f.ciudad_id = ?
          AND COALESCE(f.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')
        ORDER BY COALESCE(f.fecha_toma, f.creado_en) DESC, f.id DESC
        LIMIT 24
      `)
        .bind(cid)
        .all()
    ]);

    const totalFleet = Number(counts?.autobuses || 0);
    const totalActive = Number(counts?.autobuses_activos || 0);
    const distribucion_marcas = (brandDist.results || []).map((b) => ({
      ...b,
      porcentaje_total: totalFleet > 0 ? Math.round((Number(b.total) / totalFleet) * 1000) / 10 : 0,
      porcentaje_activos: totalActive > 0 ? Math.round((Number(b.activos) / totalActive) * 1000) / 10 : 0
    }));

    return jsonResponse({
      success: true,
      data: {
        ciudad,
        resumen: counts || {},
        distribucion_marcas,
        empresas: empresasRows.results || [],
        modelos: modelosRows.results || [],
        rutas_destacadas: rutasRows.results || [],
        eventos: eventosRows.results || [],
        fotos: (fotosRows.results || []).map((f) => ({
          ...formatPhoto(f),
          etiquetas_lista: parseTags(f.etiquetas)
        }))
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

export async function handleEventsTimeline(url, env, jsonResponse) {
  try {
    const modo = (url.searchParams.get("modo") || "recientes").toLowerCase();
    const ciudadId = url.searchParams.get("ciudad_id");
    const autobusId = url.searchParams.get("autobus_id");
    const rutaId = url.searchParams.get("ruta_id");
    const empresaId = url.searchParams.get("empresa_id");
    const tipo = (url.searchParams.get("tipo") || "").trim();
    const limitRaw = Number(url.searchParams.get("limit") || 25);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 100) : 25;

    let sql = `
      SELECT
        e.id, e.fecha, e.anio, e.mes, e.dia, e.titulo, e.descripcion, e.tipo, e.fuente,
        e.ciudad_id, c.nombre AS ciudad, c.slug AS ciudad_slug,
        e.ruta_id, r.nombre_corto AS ruta_nombre_corto, r.nombre AS ruta_nombre,
        e.empresa_id, emp.nombre_corto AS empresa_nombre_corto, emp.nombre AS empresa_nombre
      FROM eventos_historia e
      LEFT JOIN ciudades c ON e.ciudad_id = c.id
      LEFT JOIN rutas r ON e.ruta_id = r.id
      LEFT JOIN empresas emp ON e.empresa_id = emp.id
      WHERE 1 = 1
    `;
    const params = [];

    if (ciudadId && /^\d+$/.test(ciudadId)) {
      sql += ` AND e.ciudad_id = ?`;
      params.push(Number(ciudadId));
    }
    if (rutaId && /^\d+$/.test(rutaId)) {
      sql += ` AND e.ruta_id = ?`;
      params.push(Number(rutaId));
    }
    if (empresaId && /^\d+$/.test(empresaId)) {
      sql += ` AND e.empresa_id = ?`;
      params.push(Number(empresaId));
    }
    if (tipo) {
      sql += ` AND e.tipo = ?`;
      params.push(tipo);
    }

    if (modo === "hoy") {
      // Current Ecuador (UTC-5) month & day
      const nowEc = new Date(Date.now() - 5 * 3600 * 1000);
      const curMes = nowEc.getUTCMonth() + 1;
      const curDia = nowEc.getUTCDate();
      sql += `
        ORDER BY
          CASE WHEN e.mes = ? AND e.dia = ? THEN 0
               WHEN e.mes = ? THEN 1
               ELSE 2 END,
          ABS((e.mes * 31 + e.dia) - (? * 31 + ?)) ASC,
          e.anio ASC
        LIMIT ?
      `;
      params.push(curMes, curDia, curMes, curMes, curDia, limit);
    } else {
      sql += ` ORDER BY e.fecha DESC, e.id DESC LIMIT ?`;
      params.push(limit);
    }

    const [rows, cityCounts] = await Promise.all([
      env.DB.prepare(sql).bind(...params).all(),
      env.DB.prepare(`
        SELECT c.id, c.nombre, c.slug, COUNT(e.id) AS total
        FROM eventos_historia e
        JOIN ciudades c ON e.ciudad_id = c.id
        GROUP BY c.id, c.nombre, c.slug
        ORDER BY total DESC, c.nombre ASC
      `).all()
    ]);

    return jsonResponse({
      success: true,
      data: rows.results || [],
      meta: {
        modo,
        ciudades: cityCounts.results || []
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

export async function handlePhotoGallery(url, env, jsonResponse, formatPhoto) {
  try {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const ciudadId = url.searchParams.get("ciudad_id");
    const autobusId = url.searchParams.get("autobus_id");
    const rutaId = url.searchParams.get("ruta_id");
    const empresaId = url.searchParams.get("empresa_id");
    const modeloId = url.searchParams.get("modelo_id");
    const autor = (url.searchParams.get("autor") || "").trim();
    const etiqueta = (url.searchParams.get("etiqueta") || "").trim().replace(/^#/, "");
    const anio = (url.searchParams.get("anio") || "").trim();
    const limitRaw = Number(url.searchParams.get("limit") || 48);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 120) : 48;

    let sql = `
      SELECT
        f.id, f.clave_r2, f.nombre_archivo, f.fotografo, f.fecha_toma,
        f.descripcion, f.licencia, f.ancho, f.alto, f.estado, f.creado_en,
        f.etiquetas, f.ubicacion, f.fuente_url,
        f.autobus_id, f.ruta_id, f.empresa_id, f.modelo_id, f.ciudad_id,
        c.nombre AS ciudad, c.slug AS ciudad_slug,
        a.numero_flota, a.matricula, a.tipo_placa,
        r.nombre_corto AS ruta_nombre_corto, r.nombre AS ruta_nombre,
        emp.nombre_corto AS empresa_nombre_corto, emp.nombre AS empresa_nombre,
        m.nombre AS modelo_nombre,
        ma.nombre AS marca_nombre
      FROM fotos f
      LEFT JOIN ciudades c ON f.ciudad_id = c.id
      LEFT JOIN autobuses a ON f.autobus_id = a.id
      LEFT JOIN rutas r ON f.ruta_id = r.id
      LEFT JOIN empresas emp ON COALESCE(f.empresa_id, a.empresa_id, r.empresa_id) = emp.id
      LEFT JOIN modelos m ON COALESCE(f.modelo_id, a.modelo_id) = m.id
      LEFT JOIN marcas ma ON m.marca_id = ma.id
      WHERE COALESCE(f.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')
    `;
    const params = [];

    if (ciudadId && /^\d+$/.test(ciudadId)) {
      sql += ` AND f.ciudad_id = ?`;
      params.push(Number(ciudadId));
    }
    if (autobusId && /^\d+$/.test(autobusId)) {
      sql += ` AND f.autobus_id = ?`;
      params.push(Number(autobusId));
    }
    if (rutaId && /^\d+$/.test(rutaId)) {
      sql += ` AND f.ruta_id = ?`;
      params.push(Number(rutaId));
    }
    if (empresaId && /^\d+$/.test(empresaId)) {
      sql += ` AND COALESCE(f.empresa_id, a.empresa_id, r.empresa_id) = ?`;
      params.push(Number(empresaId));
    }
    if (modeloId && /^\d+$/.test(modeloId)) {
      sql += ` AND COALESCE(f.modelo_id, a.modelo_id) = ?`;
      params.push(Number(modeloId));
    }
    if (autor) {
      sql += ` AND LOWER(COALESCE(f.fotografo, '')) = LOWER(?)`;
      params.push(autor);
    }
    if (etiqueta) {
      sql += ` AND LOWER(COALESCE(f.etiquetas, '')) LIKE ?`;
      params.push(`%${etiqueta.toLowerCase()}%`);
    }
    if (anio && /^\d{4}$/.test(anio)) {
      sql += ` AND substr(COALESCE(f.fecha_toma, f.creado_en), 1, 4) = ?`;
      params.push(anio);
    }
    if (q) {
      const like = `%${q}%`;
      sql += ` AND (
        LOWER(COALESCE(f.descripcion, '')) LIKE ?
        OR LOWER(COALESCE(f.fotografo, '')) LIKE ?
        OR LOWER(COALESCE(f.ubicacion, '')) LIKE ?
        OR LOWER(COALESCE(f.etiquetas, '')) LIKE ?
        OR LOWER(COALESCE(c.nombre, '')) LIKE ?
        OR LOWER(COALESCE(r.nombre, '')) LIKE ?
        OR LOWER(COALESCE(r.nombre_corto, '')) LIKE ?
        OR LOWER(COALESCE(emp.nombre, '')) LIKE ?
        OR LOWER(COALESCE(m.nombre, '')) LIKE ?
        OR LOWER(COALESCE(a.matricula, '')) LIKE ?
      )`;
      params.push(like, like, like, like, like, like, like, like, like, like);
    }

    sql += ` ORDER BY COALESCE(f.fecha_toma, f.creado_en) DESC, f.id DESC LIMIT ?`;
    params.push(limit);

    const [rows, allMetaRows] = await Promise.all([
      env.DB.prepare(sql).bind(...params).all(),
      env.DB.prepare(`
        SELECT f.ciudad_id, c.nombre AS ciudad, f.fotografo, f.etiquetas, substr(COALESCE(f.fecha_toma, f.creado_en), 1, 4) AS anio
        FROM fotos f
        LEFT JOIN ciudades c ON f.ciudad_id = c.id
        WHERE COALESCE(f.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')
      `).all()
    ]);

    // Build clean facets for tags, cities, photographers, years
    const tagMap = new Map();
    const cityMap = new Map();
    const authorMap = new Map();
    const yearMap = new Map();

    for (const row of allMetaRows.results || []) {
      if (row.ciudad_id && row.ciudad) {
        const cur = cityMap.get(row.ciudad_id) || { id: row.ciudad_id, nombre: row.ciudad, count: 0 };
        cur.count++;
        cityMap.set(row.ciudad_id, cur);
      }
      if (row.fotografo) {
        authorMap.set(row.fotografo, (authorMap.get(row.fotografo) || 0) + 1);
      }
      if (row.anio && /^\d{4}$/.test(row.anio)) {
        yearMap.set(row.anio, (yearMap.get(row.anio) || 0) + 1);
      }
      for (const t of parseTags(row.etiquetas)) {
        tagMap.set(t, (tagMap.get(t) || 0) + 1);
      }
    }

    const photos = (rows.results || []).map((f) => ({
      ...formatPhoto(f),
      etiquetas_lista: parseTags(f.etiquetas)
    }));

    return jsonResponse({
      success: true,
      data: photos,
      facets: {
        total_general: (allMetaRows.results || []).length,
        ciudades: [...cityMap.values()].sort((a, b) => b.count - a.count),
        etiquetas: [...tagMap.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count).slice(0, 20),
        fotografos: [...authorMap.entries()].map(([nombre, count]) => ({ nombre, count })).sort((a, b) => b.count - a.count),
        anios: [...yearMap.entries()].map(([anioVal, count]) => ({ anio: anioVal, count })).sort((a, b) => b.anio.localeCompare(a.anio))
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

export async function handleRandomEntity(env, jsonResponse) {
  try {
    // Weighted pick across rich entities: 45% routes with stops, 30% buses, 15% companies with buses/routes, 10% models
    const r = Math.random();
    if (r < 0.45) {
      const row = await env.DB.prepare(`
        SELECT id, nombre, nombre_corto FROM rutas
        WHERE EXISTS (SELECT 1 FROM ruta_parada rp WHERE rp.ruta_id = rutas.id)
        ORDER BY RANDOM() LIMIT 1
      `).first();
      if (row) return jsonResponse({ success: true, data: { tipo: "ruta", url: `/rutas/${row.id}`, titulo: row.nombre_corto || row.nombre } });
    } else if (r < 0.75) {
      const row = await env.DB.prepare(`
        SELECT id, numero_flota, matricula FROM autobuses ORDER BY RANDOM() LIMIT 1
      `).first();
      if (row) return jsonResponse({ success: true, data: { tipo: "autobus", url: `/autobuses/${row.id}`, titulo: `Unidad ${row.numero_flota || row.id}` } });
    } else if (r < 0.90) {
      const row = await env.DB.prepare(`
        SELECT id, nombre FROM empresas
        WHERE EXISTS (SELECT 1 FROM rutas rt WHERE rt.empresa_id = empresas.id)
           OR EXISTS (SELECT 1 FROM autobuses ab WHERE ab.empresa_id = empresas.id)
        ORDER BY RANDOM() LIMIT 1
      `).first();
      if (row) return jsonResponse({ success: true, data: { tipo: "empresa", url: `/empresas/${row.id}`, titulo: row.nombre } });
    }
    const row = await env.DB.prepare(`SELECT id, nombre FROM modelos ORDER BY RANDOM() LIMIT 1`).first();
    if (row) return jsonResponse({ success: true, data: { tipo: "modelo", url: `/modelos/${row.id}`, titulo: row.nombre } });
    return jsonResponse({ success: true, data: { tipo: "ruta", url: "/rutas/2", titulo: "Trolebús C1" } });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
