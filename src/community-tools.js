/**
 * Buspedia Ecuador — Community Photo Submissions, Photographer Profiles & Model Comparator APIs
 * - POST /api/fotos/enviar          (Submit a community bus-spotting photo to review queue)
 * - GET  /api/fotos/envios          (List recent community photo submissions, public fields only)
 * - GET  /api/fotografos            (Directory of verified photographers & photo counts)
 * - GET  /api/fotografos/:nombre    (Dedicated photographer profile + portfolio gallery)
 * - GET  /api/modelos/comparar      (Side-by-side technical & fleet comparator for 2-3 models)
 */

function cleanText(val, maxLen = 220) {
  return String(val || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

// 1. POST /api/fotos/enviar
export async function handlePhotoSubmissionCreate(request, env, jsonResponse) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return jsonResponse({ success: false, error: "Cuerpo JSON inválido." }, 400);
    }

    const titulo = cleanText(body.titulo, 160);
    const fotografo = cleanText(body.fotografo, 90);
    const contacto = cleanText(body.contacto, 120) || null;
    const fecha_toma = cleanText(body.fecha_toma, 24) || null;
    const ciudad = cleanText(body.ciudad, 80) || null;
    const ubicacion = cleanText(body.ubicacion, 160) || null;
    const ruta_ref = cleanText(body.ruta_ref, 90) || null;
    const unidad_ref = cleanText(body.unidad_ref, 80) || null;
    const modelo_ref = cleanText(body.modelo_ref, 110) || null;
    const licencia = cleanText(body.licencia || "CC BY-SA 4.0", 50);
    const imagen_url = cleanText(body.imagen_url, 500);
    const descripcion = cleanText(body.descripcion, 500) || null;
    const etiquetas = cleanText(body.etiquetas, 180) || null;

    if (!titulo || titulo.length < 4) {
      return jsonResponse({ success: false, error: "Escribe un título descriptivo (mínimo 4 caracteres)." }, 400);
    }
    if (!fotografo || fotografo.length < 2) {
      return jsonResponse({ success: false, error: "Indica tu nombre o seudónimo de fotógrafo." }, 400);
    }
    if (!/^https:\/\/.{6,}/i.test(imagen_url)) {
      return jsonResponse({ success: false, error: "La URL de la fotografía debe comenzar con https:// (ej. enlace de GitHub, Wikimedia, Imgur o tu álbum público)." }, 400);
    }

    const res = await env.DB.prepare(`
      INSERT INTO fotos_envios (
        titulo, fotografo, contacto, fecha_toma, ciudad, ubicacion,
        ruta_ref, unidad_ref, modelo_ref, licencia, imagen_url, descripcion, etiquetas, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente')
    `)
      .bind(
        titulo, fotografo, contacto, fecha_toma, ciudad, ubicacion,
        ruta_ref, unidad_ref, modelo_ref, licencia, imagen_url, descripcion, etiquetas
      )
      .run();

    return jsonResponse(
      {
        success: true,
        data: {
          id: res.meta?.last_row_id || null,
          titulo,
          fotografo,
          ciudad,
          licencia,
          estado: "pendiente"
        },
        message: "¡Fotografía recibida! Quedó registrada en la cola de verificación comunitaria."
      },
      201
    );
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 2. GET /api/fotos/envios
export async function handlePhotoSubmissionsList(url, env, jsonResponse) {
  try {
    const limitRaw = Number(url.searchParams.get("limit") || 25);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 60) : 25;
    const rows = await env.DB.prepare(`
      SELECT
        id, titulo, fotografo, fecha_toma, ciudad, ubicacion,
        ruta_ref, unidad_ref, modelo_ref, licencia, imagen_url,
        descripcion, etiquetas, estado, creado_en
      FROM fotos_envios
      ORDER BY id DESC
      LIMIT ?
    `)
      .bind(limit)
      .all();

    return jsonResponse({
      success: true,
      data: rows.results || []
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 3. GET /api/fotografos
export async function handlePhotographersList(env, jsonResponse, formatPhoto) {
  try {
    const rows = await env.DB.prepare(`
      SELECT
        f.fotografo,
        COUNT(*) AS total_fotos,
        MIN(f.fecha_toma) AS primera_fecha,
        MAX(f.fecha_toma) AS ultima_fecha,
        GROUP_CONCAT(DISTINCT c.nombre) AS ciudades,
        MAX(f.clave_r2) AS muestra_clave_r2
      FROM fotos f
      LEFT JOIN ciudades c ON f.ciudad_id = c.id
      WHERE f.estado = 'publicada' AND f.fotografo IS NOT NULL AND TRIM(f.fotografo) != ''
      GROUP BY f.fotografo
      ORDER BY total_fotos DESC, ultima_fecha DESC
    `).all();

    const data = (rows.results || []).map((r) => ({
      fotografo: r.fotografo,
      total_fotos: r.total_fotos,
      primera_fecha: r.primera_fecha,
      ultima_fecha: r.ultima_fecha,
      ciudades: r.ciudades ? r.ciudades.split(",").filter(Boolean) : [],
      muestra_url: formatPhoto({ clave_r2: r.muestra_clave_r2 }).url
    }));

    return jsonResponse({ success: true, data });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 4. GET /api/fotografos/:nombre
export async function handlePhotographerProfile(rawName, env, jsonResponse, formatPhoto) {
  try {
    const name = decodeURIComponent(rawName || "").trim();
    if (!name) {
      return jsonResponse({ success: false, error: "Nombre de fotógrafo requerido." }, 400);
    }

    const photosRes = await env.DB.prepare(`
      SELECT
        f.id, f.clave_r2, f.nombre_archivo, f.fotografo, f.fecha_toma,
        f.descripcion, f.licencia, f.etiquetas, f.ubicacion, f.fuente_url,
        f.autobus_id, f.ruta_id, f.empresa_id, f.modelo_id, f.ciudad_id,
        c.nombre AS ciudad, c.slug AS ciudad_slug,
        r.nombre_corto AS ruta_codigo, r.nombre AS ruta_nombre,
        e.nombre_corto AS empresa_corto, e.nombre AS empresa,
        mo.nombre AS modelo, ma.nombre AS marca
      FROM fotos f
      LEFT JOIN ciudades c ON f.ciudad_id = c.id
      LEFT JOIN rutas r ON f.ruta_id = r.id
      LEFT JOIN empresas e ON f.empresa_id = e.id
      LEFT JOIN modelos mo ON f.modelo_id = mo.id
      LEFT JOIN marcas ma ON mo.marca_id = ma.id
      WHERE f.estado = 'publicada' AND LOWER(TRIM(f.fotografo)) = LOWER(TRIM(?))
      ORDER BY f.fecha_toma DESC, f.id DESC
    `)
      .bind(name)
      .all();

    const fotos = (photosRes.results || []).map(formatPhoto);
    if (!fotos.length) {
      return jsonResponse({ success: false, error: "Fotógrafo no encontrado en la galería publicada." }, 404);
    }

    const ciudades = [...new Set(fotos.map((f) => f.ciudad).filter(Boolean))];
    const rutas = [...new Set(fotos.map((f) => f.ruta_codigo).filter(Boolean))];
    const modelos = [...new Set(fotos.map((f) => f.modelo).filter(Boolean))];
    const fechas = fotos.map((f) => f.fecha_toma).filter(Boolean).sort();

    // Also include pending submissions by this photographer (public fields only)
    let enviosPendientes = [];
    try {
      const subRes = await env.DB.prepare(`
        SELECT id, titulo, fecha_toma, ciudad, ubicacion, ruta_ref, estado, creado_en
        FROM fotos_envios
        WHERE LOWER(TRIM(fotografo)) = LOWER(TRIM(?))
        ORDER BY id DESC
        LIMIT 10
      `)
        .bind(name)
        .all();
      enviosPendientes = subRes.results || [];
    } catch (_) {}

    return jsonResponse({
      success: true,
      data: {
        fotografo: fotos[0].fotografo,
        resumen: {
          total_fotos: fotos.length,
          ciudades,
          rutas_cubiertas: rutas.length,
          modelos_cubiertos: modelos.length,
          primera_fecha: fechas[0] || null,
          ultima_fecha: fechas[fechas.length - 1] || null
        },
        fotos,
        envios: enviosPendientes
      }
    });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

// 5. GET /api/modelos/comparar?ids=3,4,5 (or empty to fetch all models with rich specs & fleet counts)
export async function handleModelsCompare(url, env, jsonResponse, formatPhoto) {
  try {
    const rawIds = (url.searchParams.get("ids") || "").trim();
    const idList = rawIds
      ? rawIds.split(",").map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n > 0).slice(0, 4)
      : [];

    let sql = `
      SELECT
        mo.id, mo.nombre, mo.slug, mo.tipo_vehiculo, mo.tipo_carroceria,
        mo.longitud_metros, mo.capacidad_pasajeros, mo.tipo_combustible,
        mo.norma_emisiones, mo.descripcion,
        ma.id AS marca_id, ma.nombre AS marca, ma.pais_origen,
        (SELECT COUNT(*) FROM autobuses a WHERE a.modelo_id = mo.id) AS total_unidades,
        (SELECT COUNT(*) FROM autobuses a WHERE a.modelo_id = mo.id AND LOWER(COALESCE(a.estado,'activo')) IN ('activo','en servicio','operativo')) AS unidades_activas,
        (SELECT MIN(a.ano_fabricacion) FROM autobuses a WHERE a.modelo_id = mo.id AND a.ano_fabricacion IS NOT NULL) AS anio_min,
        (SELECT MAX(a.ano_fabricacion) FROM autobuses a WHERE a.modelo_id = mo.id AND a.ano_fabricacion IS NOT NULL) AS anio_max,
        (SELECT GROUP_CONCAT(DISTINCT c.nombre) FROM autobuses a JOIN ciudades c ON a.ciudad_id = c.id WHERE a.modelo_id = mo.id) AS ciudades,
        (SELECT GROUP_CONCAT(DISTINCT COALESCE(e.nombre_corto, e.nombre)) FROM autobuses a JOIN empresas e ON a.empresa_id = e.id WHERE a.modelo_id = mo.id) AS operadores,
        (SELECT MAX(a.piso_bajo) FROM autobuses a WHERE a.modelo_id = mo.id) AS piso_bajo,
        (SELECT a.chasis FROM autobuses a WHERE a.modelo_id = mo.id AND a.chasis IS NOT NULL LIMIT 1) AS chasis_ref,
        (SELECT a.carroceria FROM autobuses a WHERE a.modelo_id = mo.id AND a.carroceria IS NOT NULL LIMIT 1) AS carroceria_ref,
        (SELECT a.configuracion_puertas FROM autobuses a WHERE a.modelo_id = mo.id AND a.configuracion_puertas IS NOT NULL LIMIT 1) AS puertas_ref,
        (SELECT a.aire_acondicionado FROM autobuses a WHERE a.modelo_id = mo.id AND a.aire_acondicionado IS NOT NULL LIMIT 1) AS aire_ref,
        (SELECT a.librea_colores FROM autobuses a WHERE a.modelo_id = mo.id AND a.librea_colores IS NOT NULL LIMIT 1) AS librea_colores,
        (SELECT f.clave_r2 FROM fotos f WHERE f.modelo_id = mo.id AND f.estado = 'publicada' ORDER BY f.fecha_toma DESC LIMIT 1) AS foto_clave_r2
      FROM modelos mo
      JOIN marcas ma ON mo.marca_id = ma.id
    `;
    const params = [];
    if (idList.length > 0) {
      sql += ` WHERE mo.id IN (${idList.map(() => "?").join(",")})`;
      params.push(...idList);
    }
    sql += ` ORDER BY unidades_activas DESC, total_unidades DESC, mo.longitud_metros DESC`;

    const res = await env.DB.prepare(sql).bind(...params).all();
    const list = (res.results || []).map((m) => {
      let librea = [];
      try { if (m.librea_colores) librea = JSON.parse(m.librea_colores); } catch (_) {}
      return {
        ...m,
        ciudades: m.ciudades ? m.ciudades.split(",").filter(Boolean) : [],
        operadores: m.operadores ? m.operadores.split(",").filter(Boolean) : [],
        piso_bajo: Boolean(m.piso_bajo),
        librea,
        foto_url: m.foto_clave_r2 ? formatPhoto({ clave_r2: m.foto_clave_r2 }).url : null
      };
    });

    // If explicit ids were passed, preserve requested order
    if (idList.length > 0) {
      const byId = new Map(list.map((m) => [m.id, m]));
      return jsonResponse({ success: true, data: idList.map((id) => byId.get(id)).filter(Boolean) });
    }
    return jsonResponse({ success: true, data: list });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}
