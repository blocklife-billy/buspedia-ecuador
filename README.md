# Buspedia Ecuador

Enciclopedia digital y mapa interactivo del transporte público del Ecuador: corredores BRT, rutas urbanas, paradas georreferenciadas, operadores, marcas, modelos y registro de flota.

- **Sitio en vivo:** https://buspedia-ecuador.blocklife-billy.workers.dev
- **Archivo fotográfico (CDN vía jsDelivr):** https://github.com/blocklife-billy/buspedia-ecuador-media

## Estado actual de la base de datos (Quito)

- **Corredores BRT completos** (trazado georreferenciado sobre vías reales de OpenStreetMap + paradas ordenadas por sentido):
  - **Trolebús:** C1, C2, C4, C6
  - **Ecovía:** E1, E2, E3, E4
  - **Corredor Central Norte (Metrobús-Q):** CN-C1, CN-C2
  - **Corredor Sur Occidental:** T1
- **Rutas urbanas convencionales:** Ruta 61 (Comité del Pueblo – Las Casas), Ruta 162 (Calderón – Universidad Central)
- **Paradas oficiales:** 272 paradas integradas en mapa y buscador global
- **Flota registrada:** 45 unidades verificadas de la EPMTPQ (Trolebús y Ecovía, incluyendo Yutong ZK6180BEVG, Volvo B340M biarticulados, Mercedes-Benz/Hispano originales y unidades eléctricas)

## Arquitectura y tecnologías

- **Backend / API:** [Cloudflare Workers](https://developers.cloudflare.com/workers/) (`src/worker.js`)
- **Base de datos:** [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite en el edge)
- **Frontend:** HTML5, CSS3 y JavaScript vanilla servidos desde `public/` mediante Workers Assets (`env.ASSETS`)
- **Mapas:** [Leaflet 1.9.4](https://leafletjs.com/) + trazados GeoJSON basados en OpenStreetMap
- **Alojamiento de fotos:** Repositorio público `buspedia-ecuador-media` distribuido por jsDelivr CDN

## Estructura del proyecto

```text
buspedia-ecuador/
├── src/
│   └── worker.js          # API REST (/api/*) y enrutamiento de vistas HTML
├── public/
│   ├── index.html         # Portada, estadísticas en vivo y mapa interactivo
│   ├── explorar.html      # Catálogo filtrable de rutas, empresas, flota, marcas y modelos
│   ├── search.html        # Buscador global (insensible a tildes) de rutas, paradas y unidades
│   ├── ruta.html          # Detalle de ruta con mapa + panel interactivo de paradas por sentido
│   ├── autobus.html       # Ficha individual de unidad
│   ├── empresa.html       # Ficha de operador y su flota/rutas
│   ├── marca.html         # Ficha de fabricante
│   ├── modelo.html        # Ficha de modelo de autobús
│   ├── style.css          # Estilos generales
│   └── detail.css         # Sistema de diseño compartido para fichas de detalle
├── migrations/            # Migraciones SQL numeradas (001–010) para D1
├── wrangler.jsonc         # Configuración de Cloudflare Workers y D1
└── package.json
```

## Desarrollo local

Requisitos: Node.js 18+ y una cuenta de Cloudflare (para D1/Workers).

```bash
npm install
npm run dev
```

Para aplicar una migración SQL en D1 remoto:

```bash
npx wrangler d1 execute buspedia-ecuador-db --remote --file=./migrations/<archivo>.sql
```

Para desplegar a Cloudflare Workers:

```bash
npm run deploy
```

## Licencia y datos

Los trazados cartográficos se basan en datos de **© OpenStreetMap contributors** (ODbL). Los registros de flota se verifican con fuentes públicas y observación directa de campo.
