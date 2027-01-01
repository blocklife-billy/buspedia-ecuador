/**
 * Buspedia Ecuador — Commuter Transit Tools Backend
 * - GET /api/paradas/cercanas  (Nearby stops + serving routes)
 * - GET /api/paradas/buscar    (Fast stop & hub autocomplete for Trip Planner)
 * - GET /api/paradas/:id       (Dedicated Stop / Hub Encyclopedia Detail)
 * - GET /api/planificar        (Point-to-point Direct + 1-Transfer Trip Planner)
 */

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normName(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function bboxForRadius(lat, lon, radiusM) {
  const dLat = radiusM / 111320;
  const dLon = radiusM / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  return {
    minLat: lat - dLat,
    maxLat: lat + dLat,
    minLon: lon - dLon,
    maxLon: lon + dLon
  };
}

// 1. Nearby Stops (GET /api/paradas/cercanas?lat=...&lon=...&radio=650&limit=25)
export async function handleNearbyStops(url, env, jsonResponse) {
  try {
    const lat = Number(url.searchParams.get("lat"));
    const lon = Number(url.searchParams.get("lon"));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return jsonResponse({ success: false, error: "Parámetros lat y lon inválidos." }, 400);
    }
    const radioRaw = Number(url.searchParams.get("radio") || 650);
    const radio = Number.isFinite(radioRaw) ? Math.min(Math.max(150, radioRaw), 3000) : 650;
    const limitRaw = Number(url.searchParams.get("limit") || 25);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 60) : 25;

    const bb = bboxForRadius(lat, lon, radio);
    const rows = await env.DB.prepare(`
      SELECT
        p.id, p.ciudad_id, c.nombre AS ciudad, c.slug AS ciudad_slug,
        p.codigo, p.nombre, p.tipo_parada, p.latitud, p.longitud,
        p.direccion, p.conexion_metro, p.transferencia,
        r.id AS ruta_id, r.nombre_corto AS ruta_codigo, r.nombre AS ruta_nombre,
        r.tipo_ruta, r.estado AS ruta_estado
      FROM paradas p
      LEFT JOIN ciudades c ON p.ciudad_id = c.id
      LEFT JOIN ruta_parada rp ON rp.parada_id = p.id
      LEFT JOIN rutas r ON r.id = rp.ruta_id
      WHERE p.latitud BETWEEN ? AND ?
        AND p.longitud BETWEEN ? AND ?
      LIMIT 1200
    `)
      .bind(bb.minLat, bb.maxLat, bb.minLon, bb.maxLon)
      .all();

    const grouped = new Map();
    for (const row of rows.results || []) {
      const pLat = Number(row.latitud);
      const pLon = Number(row.longitud);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) continue;
      const dist = haversineM(lat, lon, pLat, pLon);
      if (dist > radio) continue;

      const key = `${row.ciudad_id || 0}|${normName(row.nombre)}`;
      let entry = grouped.get(key);
      if (!entry) {
        entry = {
          id: row.id,
          ciudad_id: row.ciudad_id,
          ciudad: row.ciudad,
          ciudad_slug: row.ciudad_slug,
          codigo: row.codigo,
          nombre: row.nombre,
          tipo_parada: row.tipo_parada,
          latitud: pLat,
          longitud: pLon,
          direccion: row.direccion,
          conexion_metro: Boolean(row.conexion_metro),
          transferencia: row.transferencia || "",
          distancia_m: Math.round(dist),
          caminata_min: Math.max(1, Math.round(dist / 78)),
          rutasMap: new Map()
        };
        grouped.set(key, entry);
      } else if (dist < entry.distancia_m) {
        entry.id = row.id;
        entry.latitud = pLat;
        entry.longitud = pLon;
        entry.distancia_m = Math.round(dist);
        entry.caminata_min = Math.max(1, Math.round(dist / 78));
      }
      if (row.conexion_metro) entry.conexion_metro = true;
      if (row.ruta_id && !entry.rutasMap.has(row.ruta_id)) {
        entry.rutasMap.set(row.ruta_id, {
          id: row.ruta_id,
          nombre_corto: row.ruta_codigo || `#${row.ruta_id}`,
          nombre: row.ruta_nombre,
          tipo_ruta: row.tipo_ruta,
          estado: row.ruta_estado
        });
      }
    }

    const list = [...grouped.values()]
      .map((e) => {
        const { rutasMap, ...rest } = e;
        return { ...rest, rutas: [...rutasMap.values()] };
      })
      .sort((a, b) => a.distancia_m - b.distancia_m)
      .slice(0, limit);

    return jsonResponse({
      success: true,
      data: list,
      meta: { lat, lon, radio_m: radio, total: list.length }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 2. Fast Stop Autocomplete (GET /api/paradas/buscar?q=...&ciudad_id=...)
export async function handleStopAutocomplete(url, env, jsonResponse) {
  try {
    const q = (url.searchParams.get("q") || "").trim();
    const ciudadId = url.searchParams.get("ciudad_id");
    if (q.length < 2) {
      return jsonResponse({ success: true, data: [] });
    }
    const like = `%${normName(q)}%`;
    let sql = `
      SELECT
        p.id, p.nombre, p.tipo_parada, p.latitud, p.longitud, p.conexion_metro,
        p.ciudad_id, c.nombre AS ciudad,
        (SELECT COUNT(DISTINCT rp.ruta_id) FROM ruta_parada rp WHERE rp.parada_id = p.id) AS total_rutas
      FROM paradas p
      LEFT JOIN ciudades c ON p.ciudad_id = c.id
      WHERE p.latitud IS NOT NULL AND p.longitud IS NOT NULL
        AND LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
          COALESCE(p.nombre,'') || ' ' || COALESCE(p.direccion,'') || ' ' || COALESCE(p.transferencia,''),
          'á','a'),'é','e'),'í','i'),'ó','o'),'ú','u'),'ñ','n')) LIKE ?
    `;
    const params = [like];
    if (ciudadId && /^\d+$/.test(ciudadId)) {
      sql += ` AND p.ciudad_id = ?`;
      params.push(Number(ciudadId));
    }
    sql += `
      ORDER BY
        CASE p.tipo_parada WHEN 'terminal' THEN 1 WHEN 'estacion' THEN 2 ELSE 3 END,
        total_rutas DESC,
        p.nombre ASC
      LIMIT 40
    `;
    const rows = await env.DB.prepare(sql).bind(...params).all();

    // Deduplicate by (ciudad_id, normalized name) keeping highest route count
    const seen = new Set();
    const out = [];
    for (const r of rows.results || []) {
      const k = `${r.ciudad_id}|${normName(r.nombre)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(r);
      if (out.length >= 15) break;
    }
    return jsonResponse({ success: true, data: out });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 3. Dedicated Stop / Hub Encyclopedia Detail (GET /api/paradas/:id)
export async function handleStopDetail(stopId, env, jsonResponse) {
  try {
    const id = Number(stopId);
    if (!Number.isInteger(id) || id <= 0) {
      return jsonResponse({ success: false, error: "ID de parada inválido." }, 400);
    }

    const parada = await env.DB.prepare(`
      SELECT
        p.id, p.ciudad_id, c.nombre AS ciudad, c.slug AS ciudad_slug,
        prov.nombre AS provincia,
        p.codigo, p.nombre, p.slug, p.tipo_parada, p.latitud, p.longitud,
        p.direccion, p.conexion_metro, p.transferencia, p.descripcion, p.estado
      FROM paradas p
      LEFT JOIN ciudades c ON p.ciudad_id = c.id
      LEFT JOIN provincias prov ON c.provincia_id = prov.id
      WHERE p.id = ?
      LIMIT 1
    `)
      .bind(id)
      .first();

    if (!parada) {
      return jsonResponse({ success: false, error: "Parada no encontrada." }, 404);
    }

    // Find sibling platforms (same normalized name in same city)
    const siblingsRes = await env.DB.prepare(`
      SELECT id, codigo, nombre, tipo_parada, latitud, longitud, direccion, conexion_metro, transferencia
      FROM paradas
      WHERE ciudad_id = ? AND LOWER(TRIM(nombre)) = LOWER(TRIM(?))
      ORDER BY id ASC
      LIMIT 12
    `)
      .bind(parada.ciudad_id, parada.nombre)
      .all();

    const siblingIds = (siblingsRes.results || []).map((s) => s.id);
    if (!siblingIds.includes(parada.id)) siblingIds.push(parada.id);
    const placeholders = siblingIds.map(() => "?").join(",");

    // Fetch all serving routes across all sibling platforms
    const routesRes = await env.DB.prepare(`
      SELECT
        r.id, r.nombre, r.nombre_corto, r.slug, r.tipo_ruta, r.origen, r.destino,
        r.primera_salida, r.ultima_salida, r.estado,
        emp.id AS empresa_id, emp.nombre AS empresa, emp.nombre_corto AS empresa_nombre_corto,
        rp.parada_id, rp.sentido, rp.orden, rp.es_terminal, rp.observaciones
      FROM ruta_parada rp
      JOIN rutas r ON rp.ruta_id = r.id
      LEFT JOIN empresas emp ON r.empresa_id = emp.id
      WHERE rp.parada_id IN (${placeholders})
      ORDER BY
        CASE
          WHEN LOWER(COALESCE(r.tipo_ruta, '')) LIKE '%tranv%' THEN 0
          WHEN LOWER(COALESCE(r.tipo_ruta, '')) LIKE '%troncal%' OR LOWER(COALESCE(r.tipo_ruta, '')) LIKE '%brt%' THEN 1
          WHEN LOWER(COALESCE(r.tipo_ruta, '')) LIKE '%aliment%' THEN 2
          ELSE 3
        END,
        r.nombre_corto ASC,
        rp.sentido ASC
    `)
      .bind(...siblingIds)
      .all();

    // Group routes cleanly by route_id with list of sentidos
    const routesMap = new Map();
    for (const row of routesRes.results || []) {
      let entry = routesMap.get(row.id);
      if (!entry) {
        entry = {
          id: row.id,
          nombre: row.nombre,
          nombre_corto: row.nombre_corto || `#${row.id}`,
          slug: row.slug,
          tipo_ruta: row.tipo_ruta,
          origen: row.origen,
          destino: row.destino,
          primera_salida: row.primera_salida,
          ultima_salida: row.ultima_salida,
          estado: row.estado,
          empresa_id: row.empresa_id,
          empresa: row.empresa,
          empresa_nombre_corto: row.empresa_nombre_corto,
          parada_id: row.parada_id,
          es_terminal: Boolean(row.es_terminal),
          sentidos: []
        };
        routesMap.set(row.id, entry);
      }
      if (row.es_terminal) entry.es_terminal = true;
      if (row.sentido && !entry.sentidos.includes(row.sentido)) {
        entry.sentidos.push(row.sentido);
      }
    }

    // Fetch nearby walking transfer stops (within 450m, different name)
    let cercanas = [];
    if (Number.isFinite(Number(parada.latitud)) && Number.isFinite(Number(parada.longitud))) {
      const pLat = Number(parada.latitud);
      const pLon = Number(parada.longitud);
      const bb = bboxForRadius(pLat, pLon, 450);
      const nearRes = await env.DB.prepare(`
        SELECT
          p.id, p.nombre, p.tipo_parada, p.latitud, p.longitud, p.conexion_metro,
          (SELECT COUNT(DISTINCT rp.ruta_id) FROM ruta_parada rp WHERE rp.parada_id = p.id) AS total_rutas
        FROM paradas p
        WHERE p.ciudad_id = ?
          AND p.latitud BETWEEN ? AND ?
          AND p.longitud BETWEEN ? AND ?
          AND LOWER(TRIM(p.nombre)) != LOWER(TRIM(?))
        LIMIT 80
      `)
        .bind(parada.ciudad_id, bb.minLat, bb.maxLat, bb.minLon, bb.maxLon, parada.nombre)
        .all();

      const seenNear = new Map();
      for (const n of nearRes.results || []) {
        const d = haversineM(pLat, pLon, Number(n.latitud), Number(n.longitud));
        if (d > 450) continue;
        const nk = normName(n.nombre);
        const existing = seenNear.get(nk);
        if (!existing || d < existing.distancia_m) {
          seenNear.set(nk, {
            id: n.id,
            nombre: n.nombre,
            tipo_parada: n.tipo_parada,
            latitud: Number(n.latitud),
            longitud: Number(n.longitud),
            conexion_metro: Boolean(n.conexion_metro),
            total_rutas: n.total_rutas || 0,
            distancia_m: Math.round(d),
            caminata_min: Math.max(1, Math.round(d / 78))
          });
        }
      }
      cercanas = [...seenNear.values()].sort((a, b) => a.distancia_m - b.distancia_m).slice(0, 12);
    }

    return jsonResponse({
      success: true,
      data: {
        parada,
        plataformas: siblingsRes.results || [],
        rutas: [...routesMap.values()],
        cercanas
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 4. Point-to-Point Direct + 1-Transfer Trip Planner (GET /api/planificar)
export async function handleTripPlanner(url, env, jsonResponse) {
  try {
    const oLat = Number(url.searchParams.get("origen_lat"));
    const oLon = Number(url.searchParams.get("origen_lon"));
    const dLat = Number(url.searchParams.get("destino_lat"));
    const dLon = Number(url.searchParams.get("destino_lon"));

    if (![oLat, oLon, dLat, dLon].every(Number.isFinite)) {
      return jsonResponse({ success: false, error: "Coordenadas de origen y destino requeridas." }, 400);
    }

    const directWalkM = Math.round(haversineM(oLat, oLon, dLat, dLon));
    if (directWalkM < 180) {
      return jsonResponse({
        success: true,
        data: {
          distancia_directa_m: directWalkM,
          mensaje: "El origen y el destino están a menos de 180 metros: puedes caminar directamente.",
          directas: [],
          transbordos: []
        }
      });
    }

    const loadNearRouteStops = async (lat, lon, maxRad) => {
      for (const r of [maxRad, Math.min(2200, maxRad * 2)]) {
        const bb = bboxForRadius(lat, lon, r);
        const res = await env.DB.prepare(`
          SELECT
            rp.ruta_id, rp.sentido, rp.orden, rp.es_terminal,
            p.id AS parada_id, p.nombre AS parada_nombre, p.tipo_parada, p.latitud, p.longitud, p.ciudad_id,
            rt.nombre AS ruta_nombre, rt.nombre_corto AS ruta_codigo, rt.tipo_ruta, rt.estado AS ruta_estado,
            emp.nombre_corto AS empresa_nombre_corto, emp.nombre AS empresa
          FROM paradas p
          JOIN ruta_parada rp ON rp.parada_id = p.id
          JOIN rutas rt ON rt.id = rp.ruta_id
          LEFT JOIN empresas emp ON rt.empresa_id = emp.id
          WHERE p.latitud BETWEEN ? AND ?
            AND p.longitud BETWEEN ? AND ?
            AND LOWER(COALESCE(rt.estado, 'activa')) NOT LIKE '%planific%'
            AND LOWER(COALESCE(rt.estado, 'activa')) NOT LIKE '%inactiv%'
          LIMIT 1800
        `)
          .bind(bb.minLat, bb.maxLat, bb.minLon, bb.maxLon)
          .all();

        const hits = [];
        for (const row of res.results || []) {
          const dist = haversineM(lat, lon, Number(row.latitud), Number(row.longitud));
          if (dist <= r) {
            hits.push({ ...row, walk_m: Math.round(dist) });
          }
        }
        if (hits.length > 0) return { hits, usedRadius: r };
      }
      return { hits: [], usedRadius: maxRad };
    };

    const radioRaw = Number(url.searchParams.get("radio") || 750);
    const radio = Number.isFinite(radioRaw) ? Math.min(Math.max(250, radioRaw), 1800) : 750;

    const [origPack, destPack] = await Promise.all([
      loadNearRouteStops(oLat, oLon, radio),
      loadNearRouteStops(dLat, dLon, radio)
    ]);

    if (!origPack.hits.length || !destPack.hits.length) {
      return jsonResponse({
        success: true,
        data: {
          distancia_directa_m: directWalkM,
          mensaje: "No encontramos paradas registradas suficientemente cerca del origen o del destino. Prueba mover el marcador a una avenida principal o parada oficial.",
          directas: [],
          transbordos: []
        }
      });
    }

    // Group hits by (ruta_id|sentido) keeping closest stop to origin & destination
    const byRouteDir = (hits, preferMinOrden) => {
      const map = new Map();
      for (const h of hits) {
        const k = `${h.ruta_id}|${h.sentido}`;
        const prev = map.get(k);
        if (!prev || h.walk_m < prev.walk_m || (h.walk_m === prev.walk_m && (preferMinOrden ? h.orden < prev.orden : h.orden > prev.orden))) {
          map.set(k, h);
        }
      }
      return map;
    };

    const origMap = byRouteDir(origPack.hits, true);
    const destMap = byRouteDir(destPack.hits, false);

    // 1) DIRECT ROUTES (0 transfers, strict orden_destino > orden_origen!)
    const directByRoute = new Map();
    for (const [k, o] of origMap.entries()) {
      const d = destMap.get(k);
      if (!d || d.orden <= o.orden) continue;
      const stopsCnt = d.orden - o.orden;
      const walkTotal = o.walk_m + d.walk_m;
      const isBrt = /troncal|brt|tranv/i.test(o.tipo_ruta || "");
      const estMin = Math.max(4, Math.round(walkTotal / 78 + stopsCnt * (isBrt ? 1.55 : 2.0)));
      const score = walkTotal * 1.4 + stopsCnt * (isBrt ? 130 : 185);
      const prev = directByRoute.get(o.ruta_id);
      if (!prev || score < prev.score) {
        directByRoute.set(o.ruta_id, {
          score,
          ruta_id: o.ruta_id,
          ruta_codigo: o.ruta_codigo || `#${o.ruta_id}`,
          ruta_nombre: o.ruta_nombre,
          tipo_ruta: o.tipo_ruta,
          empresa: o.empresa_nombre_corto || o.empresa || "",
          sentido: o.sentido,
          paradas_viaje: stopsCnt,
          caminata_total_m: walkTotal,
          tiempo_est_min: estMin,
          subida: { id: o.parada_id, nombre: o.parada_nombre, lat: Number(o.latitud), lon: Number(o.longitud), caminata_m: o.walk_m, orden: o.orden },
          bajada: { id: d.parada_id, nombre: d.parada_nombre, lat: Number(d.latitud), lon: Number(d.longitud), caminata_m: d.walk_m, orden: d.orden }
        });
      }
    }

    const directas = [...directByRoute.values()]
      .sort((a, b) => a.score - b.score)
      .slice(0, 8)
      .map(({ score, ...rest }) => rest);

    // 2) 1-TRANSFER ROUTES (only top 28 origin & 28 destination route-directions for blazing speed)
    const directRouteIds = new Set(directas.map((x) => x.ruta_id));
    const topOrigDirs = [...origMap.values()]
      .filter((x) => !directRouteIds.has(x.ruta_id))
      .sort((a, b) => a.walk_m - b.walk_m)
      .slice(0, 28);
    const topDestDirs = [...destMap.values()]
      .filter((x) => !directRouteIds.has(x.ruta_id))
      .sort((a, b) => a.walk_m - b.walk_m)
      .slice(0, 28);

    const transbordos = [];
    if (topOrigDirs.length > 0 && topDestDirs.length > 0) {
      const origRouteIds = [...new Set(topOrigDirs.map((x) => x.ruta_id))];
      const destRouteIds = [...new Set(topDestDirs.map((x) => x.ruta_id))];

      const [leg1StopsRes, leg2StopsRes] = await Promise.all([
        env.DB.prepare(`
          SELECT rp.ruta_id, rp.sentido, rp.orden, rp.es_terminal,
                 p.id AS parada_id, p.nombre AS parada_nombre, p.tipo_parada, p.latitud, p.longitud, p.ciudad_id
          FROM ruta_parada rp
          JOIN paradas p ON rp.parada_id = p.id
          WHERE rp.ruta_id IN (${origRouteIds.map(() => "?").join(",")})
        `).bind(...origRouteIds).all(),
        env.DB.prepare(`
          SELECT rp.ruta_id, rp.sentido, rp.orden, rp.es_terminal,
                 p.id AS parada_id, p.nombre AS parada_nombre, p.tipo_parada, p.latitud, p.longitud, p.ciudad_id
          FROM ruta_parada rp
          JOIN paradas p ON rp.parada_id = p.id
          WHERE rp.ruta_id IN (${destRouteIds.map(() => "?").join(",")})
        `).bind(...destRouteIds).all()
      ]);

      // Index leg2 valid upstream stops by spatial grid (~310m cells) so nearby hubs with slightly different names also connect!
      const destDirLookup = new Map(topDestDirs.map((x) => [`${x.ruta_id}|${x.sentido}`, x]));
      const CELL_DEG = 0.0028; // ~310 m
      const cellKey = (lat, lon) => `${Math.floor(lat / CELL_DEG)}|${Math.floor(lon / CELL_DEG)}`;
      const leg2ByCell = new Map();
      for (const s2 of leg2StopsRes.results || []) {
        const dMeta = destDirLookup.get(`${s2.ruta_id}|${s2.sentido}`);
        if (!dMeta || s2.orden >= dMeta.orden) continue;
        const lat2 = Number(s2.latitud);
        const lon2 = Number(s2.longitud);
        if (!Number.isFinite(lat2) || !Number.isFinite(lon2)) continue;
        const ck = cellKey(lat2, lon2);
        if (!leg2ByCell.has(ck)) leg2ByCell.set(ck, []);
        leg2ByCell.get(ck).push({ s2, dMeta, lat2, lon2 });
      }

      const origDirLookup = new Map(topOrigDirs.map((x) => [`${x.ruta_id}|${x.sentido}`, x]));
      const bestTransferByPair = new Map();

      for (const s1 of leg1StopsRes.results || []) {
        const oMeta = origDirLookup.get(`${s1.ruta_id}|${s1.sentido}`);
        if (!oMeta || s1.orden <= oMeta.orden) continue;
        const lat1 = Number(s1.latitud);
        const lon1 = Number(s1.longitud);
        if (!Number.isFinite(lat1) || !Number.isFinite(lon1)) continue;
        const gx = Math.floor(lat1 / CELL_DEG);
        const gy = Math.floor(lon1 / CELL_DEG);

        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const matches = leg2ByCell.get(`${gx + dx}|${gy + dy}`);
            if (!matches) continue;
            for (const { s2, dMeta, lat2, lon2 } of matches) {
              if (s1.ruta_id === s2.ruta_id || s1.ciudad_id !== s2.ciudad_id) continue;
              const transferWalkM = Math.round(haversineM(lat1, lon1, lat2, lon2));
              if (transferWalkM > 320) continue;

              const stops1 = s1.orden - oMeta.orden;
              const stops2 = dMeta.orden - s2.orden;
              const walkTotal = oMeta.walk_m + transferWalkM + dMeta.walk_m;
              const sameHub = normName(s1.parada_nombre) === normName(s2.parada_nombre);
              const hubBonus = (s1.tipo_parada === "terminal" || s1.tipo_parada === "estacion" || s1.es_terminal ? -220 : 0) + (sameHub ? -90 : 0);
              const score = walkTotal * 1.35 + (stops1 + stops2) * 165 + 450 + hubBonus;
              const pairKey = `${s1.ruta_id}->${s2.ruta_id}`;
              const prev = bestTransferByPair.get(pairKey);
              if (!prev || score < prev.score) {
                bestTransferByPair.set(pairKey, {
                  score,
                  paradas_totales: stops1 + stops2,
                  caminata_total_m: walkTotal,
                  tiempo_est_min: Math.max(8, Math.round(walkTotal / 78 + (stops1 + stops2) * 1.85 + 5)),
                  transbordo: {
                    id: s1.parada_id,
                    nombre: s1.parada_nombre,
                    parada2_id: s2.parada_id,
                    parada2_nombre: s2.parada_nombre,
                    tipo_parada: s1.tipo_parada,
                    lat: lat1,
                    lon: lon1,
                    caminata_m: transferWalkM
                  },
                  tramo1: {
                    ruta_id: oMeta.ruta_id,
                    ruta_codigo: oMeta.ruta_codigo || `#${oMeta.ruta_id}`,
                    ruta_nombre: oMeta.ruta_nombre,
                    tipo_ruta: oMeta.tipo_ruta,
                    sentido: oMeta.sentido,
                    paradas_viaje: stops1,
                    subida: { id: oMeta.parada_id, nombre: oMeta.parada_nombre, lat: Number(oMeta.latitud), lon: Number(oMeta.longitud), caminata_m: oMeta.walk_m },
                    bajada: { id: s1.parada_id, nombre: s1.parada_nombre, lat: lat1, lon: lon1 }
                  },
                  tramo2: {
                    ruta_id: dMeta.ruta_id,
                    ruta_codigo: dMeta.ruta_codigo || `#${dMeta.ruta_id}`,
                    ruta_nombre: dMeta.ruta_nombre,
                    tipo_ruta: dMeta.tipo_ruta,
                    sentido: dMeta.sentido,
                    paradas_viaje: stops2,
                    subida: { id: s2.parada_id, nombre: s2.parada_nombre, lat: lat2, lon: lon2 },
                    bajada: { id: dMeta.parada_id, nombre: dMeta.parada_nombre, lat: Number(dMeta.latitud), lon: Number(dMeta.longitud), caminata_m: dMeta.walk_m }
                  }
                });
              }
            }
          }
        }
      }

      transbordos.push(
        ...[...bestTransferByPair.values()]
          .sort((a, b) => a.score - b.score)
          .slice(0, 6)
          .map(({ score, ...rest }) => rest)
      );
    }

    return jsonResponse({
      success: true,
      data: {
        distancia_directa_m: directWalkM,
        radio_origen_m: origPack.usedRadius,
        radio_destino_m: destPack.usedRadius,
        directas,
        transbordos
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
