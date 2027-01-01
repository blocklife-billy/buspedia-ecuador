/**
 * Buspedia Ecuador — Authentic ANT License Plate, Livery Swatch & Timeline Helpers
 */
(function () {
  const EC_PROVINCES = {
    A: "Azuay", B: "Bolívar", C: "Carchi", E: "Esmeraldas", G: "Guayas",
    H: "Chimborazo", I: "Imbabura", J: "Santo Domingo de los Tsáchilas",
    K: "Sucumbíos", L: "Loja", M: "Manabí", N: "Napo", O: "El Oro",
    P: "Pichincha", Q: "Orellana", R: "Los Ríos", S: "Pastaza",
    T: "Tungurahua", U: "Cañar", V: "Morona Santiago", W: "Galápagos",
    X: "Cotopaxi", Y: "Santa Elena", Z: "Zamora Chinchipe"
  };

  const EVENT_TYPE_LABELS = {
    inauguracion: "Inauguración",
    flota: "Flota",
    cambio_ruta: "Cambio de ruta",
    planificacion: "Planificación",
    hito: "Hito"
  };

  const MONTHS_ES = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"
  ];

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function inferPlateType(matricula, explicitType) {
    if (explicitType && ["municipal", "comercial", "estatal", "particular"].includes(explicitType)) {
      return explicitType;
    }
    const clean = String(matricula || "").trim().toUpperCase();
    if (clean.length >= 2) {
      const second = clean[1];
      if (second === "M") return "municipal";
      if (second === "E") return "estatal";
      if (second === "A" || second === "U" || second === "Z") return "comercial";
    }
    return "comercial";
  }

  function renderEcuadorPlate(matricula, tipoPlaca, size = "md") {
    const clean = String(matricula || "").trim().toUpperCase();
    const sizeCls = size === "sm" ? "ec-plate-sm" : size === "lg" ? "ec-plate-lg" : "";
    if (!clean) {
      return `
        <span class="ec-plate ec-plate-unknown ${sizeCls}" title="Matrícula no registrada">
          <span class="ec-plate-band">ECUADOR</span>
          <span class="ec-plate-code">SIN PLACA</span>
        </span>
      `;
    }
    const pType = inferPlateType(clean, tipoPlaca);
    const provName = EC_PROVINCES[clean[0]] || "Ecuador";
    const typeDesc = pType === "municipal"
      ? "GAD / Municipal (franja verde limón)"
      : pType === "estatal"
        ? "Gobierno / Estatal (franja oro)"
        : pType === "comercial"
          ? "Transporte Público / Comercial (franja naranja)"
          : "Particular";
    const bandText = pType === "municipal" ? "ECUADOR · GAD" : "ECUADOR";
    return `
      <span class="ec-plate ${sizeCls}" data-plate-type="${esc(pType)}" title="Placa ANT · ${esc(provName)} · ${esc(typeDesc)}">
        <span class="ec-plate-band">${esc(bandText)}</span>
        <span class="ec-plate-code">${esc(clean)}</span>
      </span>
    `;
  }

  function renderLiverySwatch(libreaColores, label) {
    let colors = [];
    if (Array.isArray(libreaColores)) {
      colors = libreaColores;
    } else if (typeof libreaColores === "string" && libreaColores.trim().startsWith("[")) {
      try { colors = JSON.parse(libreaColores); } catch { colors = []; }
    }
    if (!colors.length) {
      const l = String(label || "").toLowerCase();
      if (l.includes("rojo") && l.includes("azul")) colors = ["#ffffff", "#0b5cab", "#dc2626"];
      else if (l.includes("rojo")) colors = ["#dc2626", "#ffffff", "#1e293b"];
      else if (l.includes("naranja")) colors = ["#ea580c", "#ffffff", "#f59e0b"];
      else if (l.includes("azul")) colors = ["#0b5cab", "#ffffff", "#38bdf8"];
      else colors = ["#e2e8f0", "#ffffff", "#94a3b8"];
    }
    const stripes = colors
      .filter((c) => /^#[0-9a-f]{3,8}$/i.test(String(c)))
      .slice(0, 4)
      .map((c) => `<span class="ec-livery-stripe" style="background:${esc(c)};"></span>`)
      .join("");
    return `
      <span class="ec-livery" title="${esc(label || "Librea de flota")}">
        <span class="ec-livery-bus" aria-hidden="true">${stripes}</span>
        ${label ? `<span class="ec-livery-label">${esc(label)}</span>` : ""}
      </span>
    `;
  }

  function formatEventDate(ev) {
    if (ev.anio && ev.mes && ev.dia) {
      return `${String(ev.dia).padStart(2, "0")} ${MONTHS_ES[(ev.mes - 1) % 12] || ""} ${ev.anio}`;
    }
    return ev.fecha || "";
  }

  function renderTimelineHtml(events, opts = {}) {
    if (!Array.isArray(events) || !events.length) {
      return `<div style="padding:18px; color:#64748b; font-size:13.5px; text-align:center; background:#f8fafc; border-radius:12px; border:1px dashed #cbd5e1;">${esc(opts.emptyText || "Aún no hay hitos históricos registrados.")}</div>`;
    }
    const showCity = opts.showCity !== false;
    const showRoute = opts.showRoute !== false;
    const showCompany = opts.showCompany !== false;

    return `
      <div class="bp-timeline">
        ${events.map((ev) => {
          const tipo = ev.tipo || "hito";
          const tipoLabel = EVENT_TYPE_LABELS[tipo] || "Hito";
          return `
            <article class="bp-timeline-item" data-tipo="${esc(tipo)}">
              <span class="bp-timeline-dot" aria-hidden="true"></span>
              <div class="bp-timeline-meta">
                <span class="bp-timeline-date">${esc(formatEventDate(ev))}</span>
                <span class="bp-timeline-pill is-type-${esc(tipo)}">${esc(tipoLabel)}</span>
                ${showCity && ev.ciudad ? `<a class="bp-timeline-pill is-city" href="/ciudades/${esc(ev.ciudad_slug || ev.ciudad_id)}">${esc(ev.ciudad)}</a>` : ""}
                ${showRoute && ev.ruta_id ? `<a class="bp-timeline-pill is-route" href="/rutas/${ev.ruta_id}">Línea ${esc(ev.ruta_nombre_corto || ev.ruta_id)}</a>` : ""}
                ${showCompany && ev.empresa_id && (ev.empresa_nombre_corto || ev.empresa_nombre) ? `<a class="bp-timeline-pill is-company" href="/empresas/${ev.empresa_id}">${esc(ev.empresa_nombre_corto || ev.empresa_nombre)}</a>` : ""}
              </div>
              <h4 class="bp-timeline-title">${esc(ev.titulo)}</h4>
              <p class="bp-timeline-desc">${esc(ev.descripcion)}</p>
              ${ev.fuente ? `<div class="bp-timeline-source">Fuente: ${esc(ev.fuente)}</div>` : ""}
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  window.BuspediaEcuadorUI = {
    EC_PROVINCES,
    renderEcuadorPlate,
    renderLiverySwatch,
    renderTimelineHtml,
    formatEventDate
  };
})();
