import { handleCatalogRequest } from "./catalog.js";
import {
  handleCityDashboard,
  handleEventsTimeline,
  handlePhotoGallery,
  handleRandomEntity
} from "./features.js";
import {
  handleNearbyStops,
  handleStopAutocomplete,
  handleStopDetail,
  handleTripPlanner
} from "./transit-tools.js";
import {
  handlePhotoSubmissionCreate,
  handlePhotoSubmissionsList,
  handlePhotographersList,
  handlePhotographerProfile,
  handleModelsCompare
} from "./community-tools.js";

export default {
  async fetch(request, env) {

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    };

    // CORS 预检请求
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // 统一 JSON 响应
    const jsonResponse = (data, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          ...corsHeaders
        }
      });
    };

    // 公开图床 CDN 基础地址（支持直接存完整 URL 或仓库内相对路径）
    const MEDIA_CDN_BASE =
      "https://cdn.jsdelivr.net/gh/blocklife-billy/buspedia-ecuador-media@main";

    const resolvePhotoUrl = (claveR2) => {
      if (!claveR2) return null;
      const raw = String(claveR2).trim();
      if (!raw) return null;
      if (/^https?:\/\//i.test(raw)) return raw;
      return `${MEDIA_CDN_BASE}/${raw.replace(/^\/+/, "")}`;
    };

    const formatPhoto = (row) => ({
      ...row,
      url: resolvePhotoUrl(row.clave_r2)
    });

    const url = new URL(request.url);

    // API 基础入口
    if (url.pathname === "/api") {
      return jsonResponse({
        success: true,
        message: "Buspedia Ecuador API",
        version: "1.0.0"
      });
    }

    // 数据库健康检查
    if (url.pathname === "/api/health") {
      try {
        await env.DB.prepare("SELECT 1").first();

        return jsonResponse({
          success: true,
          database: "connected"
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            database: "error",
            error: error.message
          },
          500
        );
      }
    }

    // 统一分页与分面目录 API（用于 /explorar 支撑全国万级数据）
    const catalogMatch = url.pathname.match(/^\/api\/catalogo\/([a-z]+)$/);
    if (request.method === "GET" && catalogMatch) {
      return handleCatalogRequest(catalogMatch[1], url, env, jsonResponse);
    }

    // 获取省份列表
    if (url.pathname === "/api/provincias") {
      try {
        const result = await env.DB.prepare(`
          SELECT
            id,
            nombre,
            codigo,
            slug,
            region,
            descripcion,
            creado_en
          FROM provincias
          ORDER BY nombre ASC
        `).all();

        return jsonResponse({
          success: true,
          data: result.results
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取城市列表
    if (url.pathname === "/api/ciudades") {
      try {
        const provinciaId = url.searchParams.get("provincia_id");

        let result;

        if (provinciaId) {
          result = await env.DB.prepare(`
            SELECT
              ciudades.id,
              ciudades.nombre,
              ciudades.slug,
              ciudades.descripcion,
              ciudades.latitud,
              ciudades.longitud,
              ciudades.provincia_id,
              provincias.nombre AS provincia
            FROM ciudades
            JOIN provincias
              ON ciudades.provincia_id = provincias.id
            WHERE ciudades.provincia_id = ?
            ORDER BY ciudades.nombre ASC
          `)
            .bind(provinciaId)
            .all();
        } else {
          result = await env.DB.prepare(`
            SELECT
              ciudades.id,
              ciudades.nombre,
              ciudades.slug,
              ciudades.descripcion,
              ciudades.latitud,
              ciudades.longitud,
              ciudades.provincia_id,
              provincias.nombre AS provincia
            FROM ciudades
            JOIN provincias
              ON ciudades.provincia_id = provincias.id
            ORDER BY ciudades.nombre ASC
          `).all();
        }

        return jsonResponse({
          success: true,
          data: result.results
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }
    
    // 获取企业列表
    if (url.pathname === "/api/empresas") {
      try {
        const ciudadId = url.searchParams.get("ciudad_id");

        let result;

        if (ciudadId) {
          result = await env.DB.prepare(`
            SELECT
              empresas.id,
              empresas.nombre,
              empresas.nombre_corto,
              empresas.slug,
              empresas.tipo,
              empresas.sitio_web,
              empresas.telefono,
              empresas.correo_electronico,
              empresas.direccion,
              empresas.logo_url,
              empresas.descripcion,
              empresas.estado,
              empresas.ciudad_id,
              ciudades.nombre AS ciudad
            FROM empresas
            LEFT JOIN ciudades
              ON empresas.ciudad_id = ciudades.id
            WHERE empresas.ciudad_id = ?
            ORDER BY empresas.nombre ASC
          `)
            .bind(ciudadId)
            .all();
        } else {
          result = await env.DB.prepare(`
            SELECT
              empresas.id,
              empresas.nombre,
              empresas.nombre_corto,
              empresas.slug,
              empresas.tipo,
              empresas.sitio_web,
              empresas.telefono,
              empresas.correo_electronico,
              empresas.direccion,
              empresas.logo_url,
              empresas.descripcion,
              empresas.estado,
              empresas.ciudad_id,
              ciudades.nombre AS ciudad
            FROM empresas
            LEFT JOIN ciudades
              ON empresas.ciudad_id = ciudades.id
            ORDER BY empresas.nombre ASC
          `).all();
        }

        return jsonResponse({
          success: true,
          data: result.results
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取品牌列表
    if (url.pathname === "/api/marcas") {
      try {
        const result = await env.DB.prepare(`
          SELECT
            id,
            nombre,
            slug,
            pais_origen,
            sitio_web,
            logo_url,
            descripcion,
            creado_en
          FROM marcas
          ORDER BY nombre ASC
        `).all();

        return jsonResponse({
          success: true,
          data: result.results
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取单个品牌详情
    if (
      request.method === "GET" &&
      /^\/api\/marcas\/\d+$/.test(url.pathname)
    ) {
      try {
        const id = Number(
          url.pathname.split("/").pop()
        );

        const marcaResult =
          await env.DB.prepare(`
            SELECT
              id,
              nombre,
              slug,
              pais_origen,
              sitio_web,
              logo_url,
              descripcion,
              creado_en
            FROM marcas
            WHERE id = ?
            LIMIT 1
          `)
          .bind(id)
          .first();

        if (!marcaResult) {
          return jsonResponse(
            {
              success: false,
              error: "Marca no encontrada"
            },
            404
          );
        }

        const modelosResult =
          await env.DB.prepare(`
            SELECT
              modelos.id,
              modelos.nombre,
              modelos.slug,
              modelos.tipo_vehiculo,
              modelos.tipo_carroceria,
              modelos.longitud_metros,
              modelos.ancho_metros,
              modelos.altura_metros,
              modelos.capacidad_pasajeros,
              modelos.tipo_combustible,
              modelos.norma_emisiones,
              modelos.descripcion,
              modelos.marca_id
            FROM modelos
            WHERE modelos.marca_id = ?
            ORDER BY modelos.nombre ASC
          `)
          .bind(id)
          .all();

        const autobusesResult =
          await env.DB.prepare(`
            SELECT
              autobuses.id,
              autobuses.numero_flota,
              autobuses.matricula,
              autobuses.ano_fabricacion,
              autobuses.estado,

              autobuses.empresa_id,
              empresas.nombre AS empresa,

              autobuses.modelo_id,
              modelos.nombre AS modelo,

              autobuses.ciudad_id,
              ciudades.nombre AS ciudad

            FROM autobuses

            LEFT JOIN modelos
              ON autobuses.modelo_id = modelos.id

            LEFT JOIN empresas
              ON autobuses.empresa_id = empresas.id

            LEFT JOIN ciudades
              ON autobuses.ciudad_id = ciudades.id

            WHERE modelos.marca_id = ?

            ORDER BY
              autobuses.numero_flota ASC,
              autobuses.id ASC
          `)
          .bind(id)
          .all();

        const fotosResult =
          await env.DB.prepare(`
            SELECT
              fotos.id,
              fotos.clave_r2,
              fotos.nombre_archivo,
              fotos.fotografo,
              fotos.fecha_toma,
              fotos.descripcion,
              fotos.licencia,
              fotos.ancho,
              fotos.alto,
              fotos.estado,
              fotos.creado_en,
              fotos.autobus_id,
              fotos.ruta_id,
              fotos.empresa_id,
              fotos.modelo_id,
              fotos.ciudad_id,
              autobuses.numero_flota,
              COALESCE(m_direct.nombre, m_bus.nombre) AS modelo_nombre,
              rutas.nombre_corto AS ruta_nombre_corto,
              rutas.nombre AS ruta_nombre
            FROM fotos
            LEFT JOIN autobuses
              ON fotos.autobus_id = autobuses.id
            LEFT JOIN modelos AS m_direct
              ON fotos.modelo_id = m_direct.id
            LEFT JOIN modelos AS m_bus
              ON autobuses.modelo_id = m_bus.id
            LEFT JOIN rutas
              ON fotos.ruta_id = rutas.id
            WHERE (m_direct.marca_id = ? OR m_bus.marca_id = ?)
              AND COALESCE(fotos.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')
            ORDER BY COALESCE(fotos.fecha_toma, fotos.creado_en) DESC, fotos.id DESC
            LIMIT 24
          `)
          .bind(id, id)
          .all();

        return jsonResponse({
          success: true,
          data: {
            marca: marcaResult,
            modelos: modelosResult.results,
            autobuses: autobusesResult.results,
            fotos: fotosResult.results.map(formatPhoto)
          }
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取车型列表
    if (url.pathname === "/api/modelos") {
      try {
        const marcaId = url.searchParams.get("marca_id");

        let result;

        if (marcaId) {
          result = await env.DB.prepare(`
            SELECT
              modelos.id,
              modelos.nombre,
              modelos.slug,
              modelos.tipo_vehiculo,
              modelos.tipo_carroceria,
              modelos.longitud_metros,
              modelos.ancho_metros,
              modelos.altura_metros,
              modelos.capacidad_pasajeros,
              modelos.tipo_combustible,
              modelos.norma_emisiones,
              modelos.descripcion,
              modelos.marca_id,
              marcas.nombre AS marca
            FROM modelos
            JOIN marcas
              ON modelos.marca_id = marcas.id
            WHERE modelos.marca_id = ?
            ORDER BY modelos.nombre ASC
          `)
            .bind(marcaId)
            .all();
        } else {
          result = await env.DB.prepare(`
            SELECT
              modelos.id,
              modelos.nombre,
              modelos.slug,
              modelos.tipo_vehiculo,
              modelos.tipo_carroceria,
              modelos.longitud_metros,
              modelos.ancho_metros,
              modelos.altura_metros,
              modelos.capacidad_pasajeros,
              modelos.tipo_combustible,
              modelos.norma_emisiones,
              modelos.descripcion,
              modelos.marca_id,
              marcas.nombre AS marca
            FROM modelos
            JOIN marcas
              ON modelos.marca_id = marcas.id
            ORDER BY modelos.nombre ASC
          `).all();
        }

        return jsonResponse({
          success: true,
          data: result.results
        });
      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }
        // 获取单个车型详情
      if (
        request.method === "GET" &&
        /^\/api\/modelos\/\d+$/.test(url.pathname)
      ) {
      try {
        const id = Number(
          url.pathname.split("/").pop()
        );

        // 查询车型基本资料
        const modeloResult =
          await env.DB.prepare(`
            SELECT
              modelos.id,
              modelos.nombre,
              modelos.slug,
              modelos.tipo_vehiculo,
              modelos.tipo_carroceria,
              modelos.longitud_metros,
              modelos.ancho_metros,
              modelos.altura_metros,
              modelos.capacidad_pasajeros,
              modelos.tipo_combustible,
              modelos.norma_emisiones,
              modelos.descripcion,
              modelos.marca_id,
              marcas.nombre AS marca,
              marcas.pais_origen AS marca_pais_origen
            FROM modelos
            JOIN marcas
              ON modelos.marca_id = marcas.id
            WHERE modelos.id = ?
            LIMIT 1
          `)
          .bind(id)
          .first();

        if (!modeloResult) {
          return jsonResponse(
            {
              success: false,
              error: "Modelo no encontrado"
            },
            404
          );
        }

        // 查询使用该车型的公交车辆
        const autobusesResult =
          await env.DB.prepare(`
            SELECT
              autobuses.id,
              autobuses.numero_flota,
              autobuses.matricula,
              autobuses.ano_fabricacion,
              autobuses.estado,

              autobuses.empresa_id,
              empresas.nombre AS empresa,

              autobuses.ciudad_id,
              ciudades.nombre AS ciudad

            FROM autobuses

            LEFT JOIN empresas
              ON autobuses.empresa_id = empresas.id

            LEFT JOIN ciudades
              ON autobuses.ciudad_id = ciudades.id

            WHERE autobuses.modelo_id = ?

            ORDER BY
              autobuses.numero_flota ASC,
              autobuses.id ASC
          `)
          .bind(id)
          .all();

        // 查询该车型的照片（包含直接绑定车型或绑定该车型车辆的实拍）
        const fotosResult =
          await env.DB.prepare(`
            SELECT
              fotos.id,
              fotos.clave_r2,
              fotos.nombre_archivo,
              fotos.fotografo,
              fotos.fecha_toma,
              fotos.descripcion,
              fotos.licencia,
              fotos.ancho,
              fotos.alto,
              fotos.estado,
              fotos.creado_en,

              fotos.autobus_id,
              fotos.ruta_id,
              fotos.empresa_id,
              fotos.modelo_id,
              fotos.ciudad_id,

              autobuses.numero_flota,
              rutas.nombre_corto AS ruta_nombre_corto,
              rutas.nombre AS ruta_nombre

            FROM fotos

            LEFT JOIN autobuses
              ON fotos.autobus_id = autobuses.id

            LEFT JOIN rutas
              ON fotos.ruta_id = rutas.id

            WHERE (fotos.modelo_id = ? OR autobuses.modelo_id = ?)
              AND COALESCE(fotos.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')

            ORDER BY
              CASE WHEN fotos.modelo_id = ? THEN 0 ELSE 1 END,
              COALESCE(fotos.fecha_toma, fotos.creado_en) DESC,
              fotos.id DESC
            LIMIT 24
          `)
          .bind(id, id, id)
          .all();

        return jsonResponse({
          success: true,
          data: {
            modelo: modeloResult,
            autobuses: autobusesResult.results,
            fotos: fotosResult.results.map(formatPhoto)
          }
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取单辆公交车详情
  if (
    url.pathname.startsWith("/api/autobuses/") &&
    url.pathname !== "/api/autobuses"
  ) {
    try {
      const id = url.pathname.split("/")[3];

      if (!id || !/^\d+$/.test(id)) {
        return jsonResponse(
          {
            success: false,
            error: "ID de autobús no válido"
          },
          400
        );
      }

      // 查询公交车基本资料
      const autobus = await env.DB.prepare(`
        SELECT
          autobuses.id,
          autobuses.numero_flota,
          autobuses.matricula,
          autobuses.vin,
          autobuses.numero_anterior,
          autobuses.ano_fabricacion,
          autobuses.fecha_fabricacion,
          autobuses.fecha_inicio_servicio,
          autobuses.fecha_retiro,
          autobuses.tipo_combustible,
          autobuses.configuracion_puertas,
          autobuses.color,
          autobuses.chasis,
          autobuses.carroceria,
          autobuses.librea_colores,
          autobuses.piso_bajo,
          autobuses.aire_acondicionado,
          autobuses.letrero_electronico,
          autobuses.tipo_placa,
          autobuses.estado,
          autobuses.descripcion,

          autobuses.empresa_id,
          empresas.nombre AS empresa,
          empresas.nombre_corto AS empresa_nombre_corto,

          autobuses.modelo_id,
          modelos.nombre AS modelo,
          modelos.tipo_vehiculo,
          modelos.tipo_carroceria,
          modelos.longitud_metros,
          modelos.ancho_metros,
          modelos.altura_metros,
          modelos.capacidad_pasajeros,
          modelos.tipo_combustible AS modelo_tipo_combustible,
          modelos.norma_emisiones,

          modelos.marca_id,
          marcas.nombre AS marca,
          marcas.pais_origen AS marca_pais_origen,

          autobuses.ciudad_id,
          ciudades.nombre AS ciudad,
          ciudades.slug AS ciudad_slug,

          ciudades.provincia_id,
          provincias.nombre AS provincia

        FROM autobuses

        LEFT JOIN empresas
          ON autobuses.empresa_id = empresas.id

        LEFT JOIN modelos
          ON autobuses.modelo_id = modelos.id

        LEFT JOIN marcas
          ON modelos.marca_id = marcas.id

        LEFT JOIN ciudades
          ON autobuses.ciudad_id = ciudades.id

        LEFT JOIN provincias
          ON ciudades.provincia_id = provincias.id

        WHERE autobuses.id = ?
        LIMIT 1
      `)
        .bind(id)
        .first();

      if (!autobus) {
        return jsonResponse(
          {
            success: false,
            error: "Autobús no encontrado"
          },
          404
        );
      }

      // 查询该公交车所属路线
      const rutas = await env.DB.prepare(`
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
          rutas.geometria_geojson,

          autobus_ruta.fecha_inicio,
          autobus_ruta.fecha_fin,
          autobus_ruta.observaciones

        FROM autobus_ruta

        JOIN rutas
          ON autobus_ruta.ruta_id = rutas.id

        WHERE autobus_ruta.autobus_id = ?

        ORDER BY rutas.nombre ASC
      `)
        .bind(id)
        .all();

      // 查询该公交车的照片
      const fotos = await env.DB.prepare(`
        SELECT
          fotos.id,
          fotos.clave_r2,
          fotos.nombre_archivo,
          fotos.fotografo,
          fotos.fecha_toma,
          fotos.descripcion,
          fotos.licencia,
          fotos.ancho,
          fotos.alto,
          fotos.estado,
          fotos.creado_en,
          fotos.autobus_id,
          fotos.ruta_id,
          rutas.nombre_corto AS ruta_nombre_corto,
          rutas.nombre AS ruta_nombre

        FROM fotos

        LEFT JOIN rutas
          ON fotos.ruta_id = rutas.id

        WHERE fotos.autobus_id = ?
          AND COALESCE(fotos.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')

        ORDER BY COALESCE(fotos.fecha_toma, fotos.creado_en) DESC, fotos.id DESC
      `)
        .bind(id)
        .all();

      return jsonResponse({
        success: true,
        data: {
          autobus,
          rutas: rutas.results,
          fotos: fotos.results.map(formatPhoto)
        }
      });

    } catch (error) {
      return jsonResponse(
        {
          success: false,
          error: error.message
        },
        500
      );
    }
  }

    // 获取公交车辆列表（去重，避免多路线绑定导致重复行）
    if (url.pathname === "/api/autobuses") {
      try {
        const ciudadId = url.searchParams.get("ciudad_id");
        const empresaId = url.searchParams.get("empresa_id");
        const modeloId = url.searchParams.get("modelo_id");
        const rutaId = url.searchParams.get("ruta_id");

        let query = `
          SELECT
            autobuses.id,
            autobuses.numero_flota,
            autobuses.matricula,
            autobuses.vin,
            autobuses.numero_anterior,
            autobuses.ano_fabricacion,
            autobuses.fecha_fabricacion,
            autobuses.fecha_inicio_servicio,
            autobuses.tipo_combustible,
            autobuses.configuracion_puertas,
            autobuses.color,
            autobuses.estado,
            autobuses.descripcion,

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
              SELECT COUNT(DISTINCT autobus_ruta.ruta_id)
              FROM autobus_ruta
              WHERE autobus_ruta.autobus_id = autobuses.id
            ) AS total_rutas

          FROM autobuses

          LEFT JOIN empresas
            ON autobuses.empresa_id = empresas.id

          LEFT JOIN modelos
            ON autobuses.modelo_id = modelos.id

          LEFT JOIN marcas
            ON modelos.marca_id = marcas.id

          LEFT JOIN ciudades
            ON autobuses.ciudad_id = ciudades.id

          WHERE 1 = 1
        `;

        const params = [];

        if (ciudadId) {
          query += ` AND autobuses.ciudad_id = ?`;
          params.push(ciudadId);
        }

        if (empresaId) {
          query += ` AND autobuses.empresa_id = ?`;
          params.push(empresaId);
        }

        if (modeloId) {
          query += ` AND autobuses.modelo_id = ?`;
          params.push(modeloId);
        }

        if (rutaId) {
          query += `
            AND EXISTS (
              SELECT 1
              FROM autobus_ruta
              WHERE autobus_ruta.autobus_id = autobuses.id
                AND autobus_ruta.ruta_id = ?
            )
          `;
          params.push(rutaId);
        }

        query += `
          ORDER BY
            autobuses.numero_flota ASC,
            autobuses.id ASC
        `;

        const result = await env.DB
          .prepare(query)
          .bind(...params)
          .all();

        return jsonResponse({
          success: true,
          data: result.results
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }
    
    // 获取单条路线详情
    if (
      url.pathname.startsWith("/api/rutas/") &&
      url.pathname !== "/api/rutas"
    ) {
      try {
        const id = url.pathname.split("/")[3];

        if (!id || !/^\d+$/.test(id)) {
          return jsonResponse(
            {
              success: false,
              error: "ID de ruta no válido"
            },
            400
          );
        }

        // 查询路线基本资料
        const ruta = await env.DB.prepare(`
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
            rutas.geometria_geojson,

            rutas.ciudad_id,
            ciudades.nombre AS ciudad,

            ciudades.provincia_id,
            provincias.nombre AS provincia,

            rutas.empresa_id,
            empresas.nombre AS empresa,
            empresas.nombre_corto AS empresa_nombre_corto

          FROM rutas

          LEFT JOIN ciudades
            ON rutas.ciudad_id = ciudades.id

          LEFT JOIN provincias
            ON ciudades.provincia_id = provincias.id

          LEFT JOIN empresas
            ON rutas.empresa_id = empresas.id

          WHERE rutas.id = ?
          LIMIT 1
        `)
          .bind(id)
          .first();

        if (!ruta) {
          return jsonResponse(
            {
              success: false,
              error: "Ruta no encontrada"
            },
            404
          );
        }

        // 并行查询该路线关联的公交车辆、照片、官方站点与历史沿革
        const [autobuses, fotos, paradas, eventos] = await Promise.all([
          env.DB.prepare(`
            SELECT
              autobuses.id,
              autobuses.numero_flota,
              autobuses.matricula,
              autobuses.ano_fabricacion,
              autobuses.estado,

              autobuses.empresa_id,
              empresas.nombre AS empresa,

              autobuses.modelo_id,
              modelos.nombre AS modelo,

              modelos.marca_id,
              marcas.nombre AS marca,

              autobus_ruta.fecha_inicio,
              autobus_ruta.fecha_fin,
              autobus_ruta.observaciones

            FROM autobus_ruta

            JOIN autobuses
              ON autobus_ruta.autobus_id = autobuses.id

            LEFT JOIN empresas
              ON autobuses.empresa_id = empresas.id

            LEFT JOIN modelos
              ON autobuses.modelo_id = modelos.id

            LEFT JOIN marcas
              ON modelos.marca_id = marcas.id

            WHERE autobus_ruta.ruta_id = ?

            ORDER BY autobuses.numero_flota ASC
          `)
            .bind(id)
            .all(),

          env.DB.prepare(`
            SELECT
              fotos.id,
              fotos.clave_r2,
              fotos.nombre_archivo,
              fotos.fotografo,
              fotos.fecha_toma,
              fotos.descripcion,
              fotos.licencia,
              fotos.ancho,
              fotos.alto,
              fotos.estado,
              fotos.creado_en,

              fotos.autobus_id,
              fotos.ruta_id,
              fotos.empresa_id,
              fotos.modelo_id,
              fotos.ciudad_id,

              autobuses.numero_flota,
              modelos.nombre AS modelo_nombre

            FROM fotos

            LEFT JOIN autobuses
              ON fotos.autobus_id = autobuses.id

            LEFT JOIN modelos
              ON COALESCE(fotos.modelo_id, autobuses.modelo_id) = modelos.id

            WHERE (
              fotos.ruta_id = ?
              OR EXISTS (
                SELECT 1
                FROM autobus_ruta ar
                WHERE ar.autobus_id = fotos.autobus_id
                  AND ar.ruta_id = ?
              )
            )
              AND COALESCE(fotos.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')

            ORDER BY
              CASE WHEN fotos.ruta_id = ? THEN 0 ELSE 1 END,
              COALESCE(fotos.fecha_toma, fotos.creado_en) DESC,
              fotos.id DESC
            LIMIT 24
          `)
            .bind(id, id, id)
            .all(),

          env.DB.prepare(`
            SELECT
              ruta_parada.id AS ruta_parada_id,
              ruta_parada.sentido,
              ruta_parada.orden,
              ruta_parada.es_terminal,
              ruta_parada.sentido_unico,
              ruta_parada.observaciones,

              paradas.id,
              paradas.ciudad_id,
              paradas.codigo,
              paradas.nombre,
              paradas.slug,
              paradas.tipo_parada,
              paradas.latitud,
              paradas.longitud,
              paradas.direccion,
              paradas.conexion_metro,
              paradas.transferencia,
              paradas.descripcion,
              paradas.estado

            FROM ruta_parada

            JOIN paradas
              ON ruta_parada.parada_id = paradas.id

            WHERE ruta_parada.ruta_id = ?

            ORDER BY
              CASE ruta_parada.sentido
                WHEN 'sur' THEN 1
                WHEN 'norte' THEN 2
                WHEN 'ida' THEN 3
                WHEN 'retorno' THEN 4
                ELSE 5
              END,
              ruta_parada.sentido ASC,
              ruta_parada.orden ASC
          `)
            .bind(id)
            .all(),

          env.DB.prepare(`
            SELECT
              id, fecha, anio, mes, dia, titulo, descripcion, tipo, fuente
            FROM eventos_historia
            WHERE ruta_id = ?
            ORDER BY fecha DESC, id DESC
            LIMIT 20
          `)
            .bind(id)
            .all()
        ]);

        return jsonResponse({
          success: true,
          data: {
            ruta,
            autobuses: autobuses.results,
            fotos: fotos.results.map(formatPhoto),
            paradas: paradas.results,
            eventos: eventos.results || []
          }
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取路线列表（去重；geometria_geojson 需传 ?include_geojson=1 按需返回）
    if (url.pathname === "/api/rutas") {
      try {
        const ciudadId = url.searchParams.get("ciudad_id");
        const empresaId = url.searchParams.get("empresa_id");
        const autobusId = url.searchParams.get("autobus_id");
        const includeGeojsonParam = (url.searchParams.get("include_geojson") || "").toLowerCase();
        const includeGeojson = includeGeojsonParam === "1" || includeGeojsonParam === "true";

        let query = `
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
            ${includeGeojson ? "rutas.geometria_geojson," : ""}

            rutas.ciudad_id,
            ciudades.nombre AS ciudad,

            rutas.empresa_id,
            empresas.nombre AS empresa,
            empresas.nombre_corto AS empresa_nombre_corto,

            (
              SELECT COUNT(DISTINCT autobus_ruta.autobus_id)
              FROM autobus_ruta
              WHERE autobus_ruta.ruta_id = rutas.id
            ) AS total_autobuses,

            (
              SELECT COUNT(DISTINCT ruta_parada.parada_id)
              FROM ruta_parada
              WHERE ruta_parada.ruta_id = rutas.id
            ) AS total_paradas

          FROM rutas

          LEFT JOIN ciudades
            ON rutas.ciudad_id = ciudades.id

          LEFT JOIN empresas
            ON rutas.empresa_id = empresas.id

          WHERE 1 = 1
        `;

        const params = [];

        if (ciudadId) {
          query += ` AND rutas.ciudad_id = ?`;
          params.push(ciudadId);
        }

        if (empresaId) {
          query += ` AND rutas.empresa_id = ?`;
          params.push(empresaId);
        }

        if (autobusId) {
          query += `
            AND EXISTS (
              SELECT 1
              FROM autobus_ruta
              WHERE autobus_ruta.ruta_id = rutas.id
                AND autobus_ruta.autobus_id = ?
            )
          `;
          params.push(autobusId);
        }

        query += `
          ORDER BY
            rutas.nombre ASC,
            rutas.id ASC
        `;

        const result = await env.DB
          .prepare(query)
          .bind(...params)
          .all();

        return jsonResponse({
          success: true,
          data: result.results
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 车型参数横向对比 API（必须在 /api/modelos 之前匹配）
    if (request.method === "GET" && url.pathname === "/api/modelos/comparar") {
      return handleModelsCompare(url, env, jsonResponse, formatPhoto);
    }

    // 社区拍车投稿与审核队列 API
    if (request.method === "POST" && url.pathname === "/api/fotos/enviar") {
      return handlePhotoSubmissionCreate(request, env, jsonResponse);
    }
    if (request.method === "GET" && url.pathname === "/api/fotos/envios") {
      return handlePhotoSubmissionsList(url, env, jsonResponse);
    }

    // 摄影师目录与个人档案 API
    if (request.method === "GET" && url.pathname === "/api/fotografos") {
      return handlePhotographersList(env, jsonResponse, formatPhoto);
    }
    const photographerApiMatch = url.pathname.match(/^\/api\/fotografos\/(.+)$/);
    if (request.method === "GET" && photographerApiMatch) {
      return handlePhotographerProfile(photographerApiMatch[1], env, jsonResponse, formatPhoto);
    }

    // 附近站点 GPS 查询（必须在 /api/paradas 之前匹配）
    if (request.method === "GET" && url.pathname === "/api/paradas/cercanas") {
      return handleNearbyStops(url, env, jsonResponse);
    }

    // 站点自动补全搜索（用于 /planificador 查车规划）
    if (request.method === "GET" && url.pathname === "/api/paradas/buscar") {
      return handleStopAutocomplete(url, env, jsonResponse);
    }

    // 独立站点 / 枢纽详情 API（GET /api/paradas/:id）
    const paradaDetailMatch = url.pathname.match(/^\/api\/paradas\/(\d+)$/);
    if (request.method === "GET" && paradaDetailMatch) {
      return handleStopDetail(paradaDetailMatch[1], env, jsonResponse);
    }

    // 点对点查车与智能换乘规划 API（GET /api/planificar）
    if (request.method === "GET" && url.pathname === "/api/planificar") {
      return handleTripPlanner(url, env, jsonResponse);
    }

    // 获取站点列表（支持按 ciudad_id / ruta_id / sentido 筛选）
    if (url.pathname === "/api/paradas") {
      try {
        const ciudadId = url.searchParams.get("ciudad_id");
        const rutaId = url.searchParams.get("ruta_id");
        const sentido = url.searchParams.get("sentido");

        let query;
        const params = [];

        if (rutaId) {
          query = `
            SELECT
              ruta_parada.id AS ruta_parada_id,
              ruta_parada.ruta_id,
              ruta_parada.sentido,
              ruta_parada.orden,
              ruta_parada.es_terminal,
              ruta_parada.sentido_unico,
              ruta_parada.observaciones,

              paradas.id,
              paradas.ciudad_id,
              ciudades.nombre AS ciudad,
              paradas.codigo,
              paradas.nombre,
              paradas.slug,
              paradas.tipo_parada,
              paradas.latitud,
              paradas.longitud,
              paradas.direccion,
              paradas.conexion_metro,
              paradas.transferencia,
              paradas.descripcion,
              paradas.estado

            FROM ruta_parada

            JOIN paradas
              ON ruta_parada.parada_id = paradas.id

            LEFT JOIN ciudades
              ON paradas.ciudad_id = ciudades.id

            WHERE ruta_parada.ruta_id = ?
          `;
          params.push(rutaId);

          if (sentido) {
            query += ` AND ruta_parada.sentido = ?`;
            params.push(sentido);
          }

          if (ciudadId) {
            query += ` AND paradas.ciudad_id = ?`;
            params.push(ciudadId);
          }

          query += `
            ORDER BY
              CASE ruta_parada.sentido
                WHEN 'sur' THEN 1
                WHEN 'norte' THEN 2
                WHEN 'ida' THEN 3
                WHEN 'retorno' THEN 4
                ELSE 5
              END,
              ruta_parada.sentido ASC,
              ruta_parada.orden ASC
          `;
        } else {
          query = `
            SELECT
              paradas.id,
              paradas.ciudad_id,
              ciudades.nombre AS ciudad,
              paradas.codigo,
              paradas.nombre,
              paradas.slug,
              paradas.tipo_parada,
              paradas.latitud,
              paradas.longitud,
              paradas.direccion,
              paradas.conexion_metro,
              paradas.transferencia,
              paradas.descripcion,
              paradas.estado

            FROM paradas

            LEFT JOIN ciudades
              ON paradas.ciudad_id = ciudades.id

            WHERE 1 = 1
          `;

          if (ciudadId) {
            query += ` AND paradas.ciudad_id = ?`;
            params.push(ciudadId);
          }

          query += ` ORDER BY paradas.nombre ASC`;
        }

        const result = await env.DB
          .prepare(query)
          .bind(...params)
          .all();

        return jsonResponse({
          success: true,
          data: result.results
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 获取主要数据
    if (url.pathname === "/api/estadisticas") {
      try {
        const [
          provincias,
          ciudades,
          empresas,
          autobuses,
          rutas,
          paradas,
          marcas,
          modelos,
          fotos
        ] = await Promise.all([
          env.DB
            .prepare("SELECT COUNT(*) AS total FROM provincias")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM ciudades")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM empresas")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM autobuses")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM rutas")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM paradas")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM marcas")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM modelos")
            .first(),

          env.DB
            .prepare("SELECT COUNT(*) AS total FROM fotos WHERE COALESCE(estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')")
            .first()
        ]);

        return jsonResponse({
          success: true,
          data: {
            provincias: provincias.total,
            ciudades: ciudades.total,
            empresas: empresas.total,
            autobuses: autobuses.total,
            rutas: rutas.total,
            paradas: paradas.total,
            marcas: marcas.total,
            modelos: modelos.total,
            fotos: fotos.total
          }
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }

    // 搜索功能
    if (url.pathname === "/api/search") {
      try {
        const q = url.searchParams.get("q");

        if (!q || q.trim().length < 2) {
          return jsonResponse(
            {
              success: false,
              error: "La búsqueda requiere al menos 2 caracteres."
            },
            400
          );
        }

        const rawQuery = q.trim();
        const search = `%${rawQuery}%`;
        const searchNorm = `%${rawQuery
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()}%`;

        const normSql = (col) =>
          `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(LOWER(COALESCE(${col}, '')),'á','a'),'é','e'),'í','i'),'ó','o'),'ú','u'),'ñ','n')`;

        const [autobuses, rutas, paradasRows, empresas, marcas, modelos] =
          await Promise.all([
            env.DB.prepare(`
              SELECT
                autobuses.id,
                autobuses.numero_flota,
                autobuses.matricula,
                empresas.nombre AS empresa,
                modelos.nombre AS modelo,
                marcas.nombre AS marca,
                ciudades.nombre AS ciudad
              FROM autobuses
              LEFT JOIN empresas
                ON autobuses.empresa_id = empresas.id
              LEFT JOIN modelos
                ON autobuses.modelo_id = modelos.id
              LEFT JOIN marcas
                ON modelos.marca_id = marcas.id
              LEFT JOIN ciudades
                ON autobuses.ciudad_id = ciudades.id
              WHERE
                autobuses.numero_flota LIKE ?
                OR autobuses.matricula LIKE ?
                OR ${normSql("empresas.nombre")} LIKE ?
                OR ${normSql("modelos.nombre")} LIKE ?
                OR ${normSql("marcas.nombre")} LIKE ?
                OR ${normSql("ciudades.nombre")} LIKE ?
              ORDER BY autobuses.numero_flota ASC
              LIMIT 20
            `)
              .bind(
                search,
                search,
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all(),

            env.DB.prepare(`
              SELECT
                rutas.id,
                rutas.nombre,
                rutas.nombre_corto,
                rutas.origen,
                rutas.destino,
                rutas.tipo_ruta,
                ciudades.nombre AS ciudad,
                empresas.nombre AS empresa
              FROM rutas
              LEFT JOIN ciudades
                ON rutas.ciudad_id = ciudades.id
              LEFT JOIN empresas
                ON rutas.empresa_id = empresas.id
              WHERE
                ${normSql("rutas.nombre")} LIKE ?
                OR ${normSql("rutas.nombre_corto")} LIKE ?
                OR ${normSql("rutas.origen")} LIKE ?
                OR ${normSql("rutas.destino")} LIKE ?
                OR ${normSql("ciudades.nombre")} LIKE ?
                OR ${normSql("empresas.nombre")} LIKE ?
              ORDER BY rutas.nombre ASC
              LIMIT 20
            `)
              .bind(
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all(),

            env.DB.prepare(`
              SELECT
                paradas.id,
                paradas.ciudad_id,
                ciudades.nombre AS ciudad,
                paradas.codigo,
                paradas.nombre,
                paradas.tipo_parada,
                paradas.latitud,
                paradas.longitud,
                paradas.conexion_metro,
                paradas.transferencia,
                paradas.descripcion,

                rutas.id AS ruta_id,
                rutas.nombre AS ruta_nombre,
                rutas.nombre_corto AS ruta_nombre_corto,
                rutas.tipo_ruta AS ruta_tipo
              FROM paradas
              LEFT JOIN ciudades
                ON paradas.ciudad_id = ciudades.id
              LEFT JOIN ruta_parada
                ON ruta_parada.parada_id = paradas.id
              LEFT JOIN rutas
                ON rutas.id = ruta_parada.ruta_id
              WHERE
                ${normSql("paradas.nombre")} LIKE ?
                OR ${normSql("paradas.codigo")} LIKE ?
                OR ${normSql("paradas.transferencia")} LIKE ?
                OR ${normSql("paradas.descripcion")} LIKE ?
              ORDER BY
                CASE paradas.tipo_parada
                  WHEN 'terminal' THEN 1
                  WHEN 'estacion' THEN 2
                  ELSE 3
                END,
                paradas.nombre ASC,
                rutas.nombre_corto ASC
              LIMIT 240
            `)
              .bind(
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all(),

            env.DB.prepare(`
              SELECT
                empresas.id,
                empresas.nombre,
                empresas.nombre_corto,
                empresas.slug,
                empresas.tipo,
                ciudades.nombre AS ciudad
              FROM empresas
              LEFT JOIN ciudades
                ON empresas.ciudad_id = ciudades.id
              WHERE
                ${normSql("empresas.nombre")} LIKE ?
                OR ${normSql("empresas.nombre_corto")} LIKE ?
                OR ${normSql("empresas.tipo")} LIKE ?
                OR ${normSql("ciudades.nombre")} LIKE ?
              ORDER BY empresas.nombre ASC
              LIMIT 20
            `)
              .bind(
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all(),

            env.DB.prepare(`
              SELECT
                id,
                nombre,
                slug,
                pais_origen,
                descripcion
              FROM marcas
              WHERE
                ${normSql("nombre")} LIKE ?
                OR ${normSql("pais_origen")} LIKE ?
                OR ${normSql("descripcion")} LIKE ?
              ORDER BY nombre ASC
              LIMIT 20
            `)
              .bind(
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all(),

            env.DB.prepare(`
              SELECT
                modelos.id,
                modelos.nombre,
                modelos.slug,
                modelos.tipo_vehiculo,
                modelos.tipo_carroceria,
                marcas.nombre AS marca
              FROM modelos
              LEFT JOIN marcas
                ON modelos.marca_id = marcas.id
              WHERE
                ${normSql("modelos.nombre")} LIKE ?
                OR ${normSql("modelos.tipo_vehiculo")} LIKE ?
                OR ${normSql("modelos.tipo_carroceria")} LIKE ?
                OR ${normSql("marcas.nombre")} LIKE ?
              ORDER BY modelos.nombre ASC
              LIMIT 20
            `)
              .bind(
                searchNorm,
                searchNorm,
                searchNorm,
                searchNorm
              )
              .all()
          ]);

        // 将同一物理站点（如南北双侧站台）聚合为逻辑站点，并去重挂载途径路线列表
        const paradasGroupedMap = new Map();
        for (const row of paradasRows.results) {
          const groupKey = `${row.ciudad_id || 0}|${String(row.nombre || "").trim().toLowerCase()}`;
          let entry = paradasGroupedMap.get(groupKey);
          if (!entry) {
            if (paradasGroupedMap.size >= 24) continue;
            entry = {
              id: row.id,
              nombre: row.nombre,
              ciudad: row.ciudad,
              tipo_parada: row.tipo_parada,
              latitud: row.latitud,
              longitud: row.longitud,
              conexion_metro: Boolean(row.conexion_metro),
              transferencia: row.transferencia || null,
              descripcion: row.descripcion || null,
              rutas: []
            };
            paradasGroupedMap.set(groupKey, entry);
          } else {
            if (row.tipo_parada === "terminal") entry.tipo_parada = "terminal";
            if (row.conexion_metro) entry.conexion_metro = true;
            if (!entry.transferencia && row.transferencia) entry.transferencia = row.transferencia;
            if (!entry.descripcion && row.descripcion) entry.descripcion = row.descripcion;
          }

          if (row.ruta_id && !entry.rutas.some((r) => r.id === row.ruta_id)) {
            entry.rutas.push({
              id: row.ruta_id,
              nombre: row.ruta_nombre,
              nombre_corto: row.ruta_nombre_corto,
              tipo_ruta: row.ruta_tipo,
              parada_id: row.id
            });
          }
        }

        return jsonResponse({
          success: true,
          query: rawQuery,
          data: {
            paradas: Array.from(paradasGroupedMap.values()),
            rutas: rutas.results,
            autobuses: autobuses.results,
            empresas: empresas.results,
            marcas: marcas.results,
            modelos: modelos.results
          }
        });

      } catch (error) {
        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );
      }
    }
    
    // 获取照片列表（支持独立 /fotos 图库、多维筛选与摄影师档案）
    if (request.method === "GET" && url.pathname === "/api/fotos") {
      return handlePhotoGallery(url, env, jsonResponse, formatPhoto);
    }

    // 获取企业详情
    const empresaDetailMatch =
      url.pathname.match(/^\/api\/empresas\/(\d+)$/);

    if (
      request.method === "GET" &&
      empresaDetailMatch
    ) {

      const empresaId =
        empresaDetailMatch[1];

      try {

        const empresaResult =
          await env.DB
            .prepare(`
              SELECT
                empresas.id,
                empresas.ciudad_id,
                empresas.nombre,
                empresas.nombre_corto,
                empresas.slug,
                empresas.tipo,
                empresas.sitio_web,
                empresas.telefono,
                empresas.correo_electronico,
                empresas.direccion,
                empresas.logo_url,
                empresas.descripcion,
                empresas.estado,
                empresas.creado_en,
                empresas.actualizado_en,
                ciudades.nombre AS ciudad,
                provincias.id AS provincia_id,
                provincias.nombre AS provincia

              FROM empresas

              LEFT JOIN ciudades
                ON empresas.ciudad_id = ciudades.id

              LEFT JOIN provincias
                ON ciudades.provincia_id = provincias.id

              WHERE empresas.id = ?
              LIMIT 1
            `)
            .bind(empresaId)
            .first();


        if (!empresaResult) {

          return jsonResponse(
            {
              success: false,
              error: "Empresa no encontrada."
            },
            404
          );

        }


        const autobusesResult =
          await env.DB
            .prepare(`
              SELECT
                autobuses.id,
                autobuses.numero_flota,
                autobuses.matricula,
                autobuses.ano_fabricacion,
                autobuses.fecha_inicio_servicio,
                autobuses.fecha_retiro,
                autobuses.estado,
                autobuses.color,
                autobuses.librea_colores,
                autobuses.chasis,
                autobuses.carroceria,
                autobuses.configuracion_puertas,
                autobuses.tipo_placa,
                autobuses.piso_bajo,
                autobuses.empresa_id,
                autobuses.modelo_id,
                modelos.nombre AS modelo,
                modelos.tipo_vehiculo,
                modelos.tipo_combustible AS modelo_tipo_combustible,
                marcas.id AS marca_id,
                marcas.nombre AS marca,
                ciudades.nombre AS ciudad,
                (
                  SELECT GROUP_CONCAT(DISTINCT COALESCE(rt.nombre_corto, rt.nombre))
                  FROM autobus_ruta ar
                  JOIN rutas rt ON ar.ruta_id = rt.id
                  WHERE ar.autobus_id = autobuses.id
                ) AS rutas_asignadas

              FROM autobuses

              LEFT JOIN modelos
                ON autobuses.modelo_id = modelos.id

              LEFT JOIN marcas
                ON modelos.marca_id = marcas.id

              LEFT JOIN ciudades
                ON autobuses.ciudad_id = ciudades.id

              WHERE autobuses.empresa_id = ?

              ORDER BY autobuses.ano_fabricacion DESC, autobuses.numero_flota ASC
            `)
            .bind(empresaId)
            .all();


        const rutasResult =
          await env.DB
            .prepare(`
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
                rutas.ciudad_id

              FROM rutas

              WHERE rutas.empresa_id = ?

              ORDER BY rutas.nombre
            `)
            .bind(empresaId)
            .all();


        const fotosResult =
          await env.DB
            .prepare(`
              SELECT
                fotos.id,
                fotos.clave_r2,
                fotos.nombre_archivo,
                fotos.fotografo,
                fotos.fecha_toma,
                fotos.descripcion,
                fotos.licencia,
                fotos.ancho,
                fotos.alto,
                fotos.estado,
                fotos.creado_en,
                fotos.autobus_id,
                fotos.ruta_id,
                fotos.empresa_id,
                fotos.modelo_id,
                autobuses.numero_flota,
                modelos.nombre AS modelo_nombre,
                rutas.nombre_corto AS ruta_nombre_corto,
                rutas.nombre AS ruta_nombre

              FROM fotos

              LEFT JOIN autobuses
                ON fotos.autobus_id = autobuses.id

              LEFT JOIN modelos
                ON COALESCE(fotos.modelo_id, autobuses.modelo_id) = modelos.id

              LEFT JOIN rutas
                ON fotos.ruta_id = rutas.id

              WHERE (
                fotos.empresa_id = ?
                OR autobuses.empresa_id = ?
                OR rutas.empresa_id = ?
              )
                AND COALESCE(fotos.estado, '') NOT IN ('rechazada', 'oculta', 'eliminada')

              ORDER BY
                CASE WHEN fotos.empresa_id = ? THEN 0 ELSE 1 END,
                COALESCE(fotos.fecha_toma, fotos.creado_en) DESC,
                fotos.id DESC
              LIMIT 24
            `)
            .bind(empresaId, empresaId, empresaId, empresaId)
            .all();


        const eventosResult =
          await env.DB
            .prepare(`
              SELECT
                e.id, e.fecha, e.anio, e.mes, e.dia, e.titulo, e.descripcion, e.tipo, e.fuente,
                e.ruta_id, r.nombre_corto AS ruta_nombre_corto, r.nombre AS ruta_nombre
              FROM eventos_historia e
              LEFT JOIN rutas r ON e.ruta_id = r.id
              WHERE e.empresa_id = ?
              ORDER BY e.fecha DESC, e.id DESC
              LIMIT 25
            `)
            .bind(empresaId)
            .all();


        return jsonResponse({
          success: true,
          data: {
            empresa: empresaResult,
            autobuses: autobusesResult.results,
            rutas: rutasResult.results,
            fotos: fotosResult.results.map(formatPhoto),
            eventos: eventosResult.results || []
          }
        });


      } catch (error) {

        return jsonResponse(
          {
            success: false,
            error: error.message
          },
          500
        );

      }

    }

    // API：社区数据核实与纠错提交（POST /api/reportes）
    if (request.method === "POST" && url.pathname === "/api/reportes") {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object") {
          return jsonResponse({ success: false, error: "Cuerpo JSON inválido" }, 400);
        }

        // Silent honeypot for spam bots
        if (String(body.website || "").trim().length > 0) {
          return jsonResponse({ success: true, data: { id: 0, estado: "pendiente" } });
        }

        const allowedTipos = new Set(["ruta", "parada", "autobus", "empresa", "sugerencia"]);
        const tipo = allowedTipos.has(String(body.tipo || "").trim())
          ? String(body.tipo).trim()
          : "ruta";
        const ciudad = String(body.ciudad || "").trim().slice(0, 80) || null;
        const referencia = String(body.referencia || "").trim().slice(0, 180) || null;
        const rutaIdRaw = Number(body.ruta_id);
        const rutaId = Number.isInteger(rutaIdRaw) && rutaIdRaw > 0 ? rutaIdRaw : null;
        const urlPagina = String(body.url_pagina || "").trim().slice(0, 300) || null;
        const descripcion = String(body.descripcion || "").trim().slice(0, 2000);
        const fuente = String(body.fuente || "").trim().slice(0, 260) || null;
        const autor = String(body.autor || "").trim().slice(0, 80) || null;

        if (descripcion.length < 8) {
          return jsonResponse(
            { success: false, error: "Describe el error o dato correcto con al menos 8 caracteres." },
            400
          );
        }

        const insertRes = await env.DB.prepare(`
          INSERT INTO reportes_comunidad
            (tipo, ciudad, referencia, ruta_id, url_pagina, descripcion, fuente, autor, estado)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente')
        `)
          .bind(tipo, ciudad, referencia, rutaId, urlPagina, descripcion, fuente, autor)
          .run();

        return jsonResponse(
          {
            success: true,
            data: {
              id: insertRes.meta?.last_row_id || null,
              estado: "pendiente"
            }
          },
          201
        );
      } catch (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }
    }

    // API：查看近期社区纠错列表（GET /api/reportes）
    if (request.method === "GET" && url.pathname === "/api/reportes") {
      try {
        const estado = (url.searchParams.get("estado") || "").trim();
        const limitRaw = Number(url.searchParams.get("limit") || 30);
        const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 100) : 30;

        let sql = `
          SELECT id, tipo, ciudad, referencia, ruta_id, url_pagina, descripcion, fuente, autor, estado, creado_en
          FROM reportes_comunidad
        `;
        const params = [];
        if (estado) {
          sql += ` WHERE estado = ?`;
          params.push(estado);
        }
        sql += ` ORDER BY id DESC LIMIT ?`;
        params.push(limit);

        const res = await env.DB.prepare(sql).bind(...params).all();
        return jsonResponse({ success: true, data: res.results || [] });
      } catch (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }
    }

    // API：城市专属仪表盘（GET /api/ciudades/:slugOrId）
    if (
      request.method === "GET" &&
      /^\/api\/ciudades\/[^/]+$/.test(url.pathname)
    ) {
      const slugOrId = decodeURIComponent(url.pathname.split("/")[3] || "");
      return handleCityDashboard(slugOrId, env, jsonResponse, formatPhoto);
    }

    // API：巴士时间轴与历史沿革（GET /api/eventos）
    if (request.method === "GET" && url.pathname === "/api/eventos") {
      return handleEventsTimeline(url, env, jsonResponse);
    }

    // API：随机页面发现（GET /api/aleatorio）
    if (request.method === "GET" && url.pathname === "/api/aleatorio") {
      return handleRandomEntity(env, jsonResponse);
    }

    // SEO: robots.txt
    if (request.method === "GET" && url.pathname === "/robots.txt") {
      const origin = `${url.protocol}//${url.host}`;
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`,
        { headers: { "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=3600" } }
      );
    }

    // SEO: dynamic sitemap.xml
    if (request.method === "GET" && url.pathname === "/sitemap.xml") {
      try {
        const origin = `${url.protocol}//${url.host}`;
        const [ciudades, rutas, empresas] = await Promise.all([
          env.DB.prepare("SELECT slug FROM ciudades WHERE slug IS NOT NULL").all(),
          env.DB.prepare("SELECT id FROM rutas ORDER BY id ASC").all(),
          env.DB.prepare("SELECT id FROM empresas ORDER BY id ASC").all()
        ]);
        const urls = [
          { loc: `${origin}/`, prio: "1.0" },
          { loc: `${origin}/explorar`, prio: "0.9" },
          { loc: `${origin}/planificador`, prio: "0.9" },
          { loc: `${origin}/comparar`, prio: "0.9" },
          { loc: `${origin}/fotos`, prio: "0.9" },
          { loc: `${origin}/simulador`, prio: "0.9" },
          ...(ciudades.results || []).map((c) => ({ loc: `${origin}/ciudades/${encodeURIComponent(c.slug)}`, prio: "0.9" })),
          ...(rutas.results || []).map((r) => ({ loc: `${origin}/rutas/${r.id}`, prio: "0.7" })),
          ...(empresas.results || []).map((e) => ({ loc: `${origin}/empresas/${e.id}`, prio: "0.6" }))
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${u.loc}</loc><priority>${u.prio}</priority></url>`)
          .join("\n")}\n</urlset>\n`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=UTF-8", "Cache-Control": "public, max-age=3600" }
        });
      } catch (error) {
        return new Response("Error generating sitemap", { status: 500 });
      }
    }

    // 前端：Autobús详情页
    if (
      request.method === "GET" &&
      /^\/autobuses\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/autobus", request.url),
          request
        )
      );
    }

    // 前端：Ruta详情页
    if (
      request.method === "GET" &&
      /^\/rutas\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/ruta", request.url),
          request
        )
      );
    }

    // 前端：Empresa详情页
    if (
      request.method === "GET" &&
      /^\/empresas\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/empresa", request.url),
          request
        )
      );
    }
    
    // 前端：Modelo详情页
    if (
      request.method === "GET" &&
      /^\/modelos\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/modelo", request.url),
          request
        )
      );
    }

    // 前端：Marca详情页
    if (
      request.method === "GET" &&
      /^\/marcas\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/marca", request.url),
          request
        )
      );
    }

    // 前端：Explorar页面
    if (
      request.method === "GET" &&
      url.pathname === "/explorar"
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/explorar", request.url),
          request
        )
      );
    }

    // 前端：Simulador LCD 页面
    if (
      request.method === "GET" &&
      url.pathname === "/simulador"
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/simulador", request.url),
          request
        )
      );
    }

    // 前端：独立图库页面 (/fotos)
    if (
      request.method === "GET" &&
      url.pathname === "/fotos"
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/fotos", request.url),
          request
        )
      );
    }

    // PWA: Web App Manifest & Service Worker
    if (request.method === "GET" && url.pathname === "/manifest.webmanifest") {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set("Content-Type", "application/manifest+json; charset=UTF-8");
      headers.set("Cache-Control", "public, max-age=3600");
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }
    if (request.method === "GET" && url.pathname === "/sw.js") {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set("Content-Type", "application/javascript; charset=UTF-8");
      headers.set("Service-Worker-Allowed", "/");
      headers.set("Cache-Control", "no-cache");
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }

    // 前端：车型横向对比页 (/comparar)
    if (request.method === "GET" && url.pathname === "/comparar") {
      return env.ASSETS.fetch(new Request(new URL("/comparar", request.url), request));
    }

    // 前端：摄影师档案页 (/fotografos/:nombre)
    if (request.method === "GET" && /^\/fotografos\/.+$/.test(url.pathname)) {
      return env.ASSETS.fetch(new Request(new URL("/fotografo", request.url), request));
    }

    // 前端：点对点查车与附近站点规划器 (/planificador)
    if (
      request.method === "GET" &&
      url.pathname === "/planificador"
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/planificador", request.url),
          request
        )
      );
    }

    // 前端：独立站点与枢纽百科页 (/paradas/:id)
    if (
      request.method === "GET" &&
      /^\/paradas\/\d+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/parada", request.url),
          request
        )
      );
    }

    // 前端：城市专属仪表盘 (/ciudades/:slug)
    if (
      request.method === "GET" &&
      /^\/ciudades\/[^/]+$/.test(url.pathname)
    ) {
      return env.ASSETS.fetch(
        new Request(
          new URL("/ciudad", request.url),
          request
        )
      );
    }
    
    return new Response("Buspedia Ecuador");
  }
};