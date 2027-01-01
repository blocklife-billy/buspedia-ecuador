/**
 * Buspedia Ecuador — Authentic Dot-Matrix Bus Front LED Destination Sign Simulator
 * Canvas-rendered LED pixel matrix (Mobitec / Hanover / Yutong RGB style) with PNG Export.
 */
(function () {
  const LED_THEMES = [
    { id: "amber", label: "Ámbar Hanover", dot: "#ff9f0a", fg: "#ffb020", glow: "rgba(255, 160, 10, 0.65)", badgeBg: "#ffb020", badgeFg: "#090b0f", subFg: "#ff9500" },
    { id: "rgb", label: "RGB Ecuador BRT", dot: "#38bdf8", fg: "#ffffff", glow: "rgba(224, 242, 254, 0.55)", badgeBg: "AUTO", badgeFg: "#ffffff", subFg: "#fbbf24" },
    { id: "white", label: "Blanco Yutong", dot: "#f8fafc", fg: "#f8fafc", glow: "rgba(248, 250, 252, 0.6)", badgeBg: "#0ea5e9", badgeFg: "#ffffff", subFg: "#7dd3fc" },
    { id: "emerald", label: "Verde Nocturno", dot: "#34d399", fg: "#34d399", glow: "rgba(52, 211, 153, 0.6)", badgeBg: "#10b981", badgeFg: "#04120c", subFg: "#6ee7b7" }
  ];

  const SPECIAL_PRESETS = [
    { label: "Expreso", code: "EXP", line1: "SERVICIO EXPRESO", line2: "SOLO PARADAS PRINCIPALES" },
    { label: "Aeropuerto", code: "198", line1: "AEROPUERTO NAIQ", line2: "VIA INTEROCEANICA - TABABELA" },
    { label: "En pruebas", code: "TEST", line1: "UNIDAD EN PRUEBAS", line2: "BUSPEDIA ECUADOR" },
    { label: "Fuera de servicio", code: "F/S", line1: "FUERA DE SERVICIO", line2: "HACIA TALLERES / PATIO" }
  ];

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripAccentsUpper(v) {
    return String(v || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ñ/gi, "N")
      .toUpperCase()
      .trim();
  }

  function resolveCorridorBadgeColor(route) {
    const text = `${route?.nombre || ""} ${route?.nombre_corto || ""} ${route?.tipo_ruta || ""}`.toLowerCase();
    if (text.includes("tranv")) return "#dc2626";
    if (text.includes("trole") || text.includes("eml-")) return "#0f766e";
    if (text.includes("ecov") || text.includes("rc-")) return "#dc2626";
    if (text.includes("central norte") || text.includes("of-") || text.includes("cn-")) return "#0284c7";
    if (text.includes("sur occidental") || text.includes("qt-")) return "#ea580c";
    if (text.includes("metrov") || text.includes("m-t")) return "#7c3aed";
    return "#0b5cab";
  }

  class BuspediaLedSimulator {
    constructor(containerEl) {
      this.container = typeof containerEl === "string" ? document.querySelector(containerEl) : containerEl;
      this.route = null;
      this.stops = [];
      this.direction = "ida";
      this.theme = "amber";
      this.scrolling = true;
      this.code = "C1";
      this.line1 = "EL RECREO - EL LABRADOR";
      this.line2 = "VIA AV. 10 DE AGOSTO · EPMTPQ";
      this.badgeAutoColor = "#0f766e";

      this._raf = null;
      this._scrollOffset = 0;
      this._lastTs = 0;
      this._offscreen = document.createElement("canvas");
      this._offscreen.width = 160;
      this._offscreen.height = 40;
    }

    destroy() {
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    }

    mount(route, paradas) {
      this.destroy();
      this.route = route || {};
      this.stops = Array.isArray(paradas) ? paradas : [];
      this.direction = "ida";
      this.badgeAutoColor = resolveCorridorBadgeColor(this.route);
      this._applyRouteText();
      this.renderShell();
      this._startLoop();
    }

    _applyRouteText() {
      const r = this.route || {};
      this.code = stripAccentsUpper(r.nombre_corto || `#${r.id || "BUS"}`).slice(0, 7);
      const dirStops = this.stops
        .filter((p) => {
          const s = String(p.sentido || "").toLowerCase();
          return this.direction === "ida" ? (s === "ida" || s === "sur") : (s === "retorno" || s === "norte");
        })
        .sort((a, b) => (a.orden || 0) - (b.orden || 0));

      if (dirStops.length >= 2) {
        const dest = dirStops[dirStops.length - 1].nombre;
        const orig = dirStops[0].nombre;
        const mid = dirStops[Math.floor(dirStops.length / 2)].nombre;
        this.line1 = stripAccentsUpper(dest);
        this.line2 = stripAccentsUpper(`DESDE ${orig} · VIA ${mid}`);
      } else {
        const orig = r.origen || r.nombre || "ECUADOR";
        const dest = r.destino || r.ciudad || "SERVICIO URBANO";
        this.line1 = stripAccentsUpper(this.direction === "ida" ? dest : orig);
        this.line2 = stripAccentsUpper(this.direction === "ida" ? `DESDE ${orig} · ${r.empresa_nombre_corto || r.ciudad || ""}` : `DESDE ${dest} · ${r.empresa_nombre_corto || r.ciudad || ""}`);
      }
      this._scrollOffset = 0;
    }

    renderShell() {
      this.container.innerHTML = `
        <div class="bp-led-housing">
          <div class="bp-led-housing-top">
            <span>MOBITEC / HANOVER · MATRIX 160×40 DOT-LED</span>
            <span data-led-status>● EN LÍNEA</span>
          </div>
          <div class="bp-led-canvas-frame">
            <canvas class="bp-led-canvas" data-led-canvas width="1120" height="280"></canvas>
          </div>
          <div class="bp-led-housing-foot">
            <span>LETRERO ELECTRÓNICO FRONTAL · BUSPEDIA ECUADOR</span>
            <span>EXPORTABLE A PNG HD</span>
          </div>
        </div>

        <div class="bp-led-editor">
          <div class="bp-led-fields">
            <div class="bp-led-field">
              <label for="led-in-code">Código / Línea</label>
              <input id="led-in-code" type="text" maxlength="8" value="${esc(this.code)}" placeholder="Ej. C1, 61">
            </div>
            <div class="bp-led-field">
              <label for="led-in-l1">Destino principal (Línea 1)</label>
              <input id="led-in-l1" type="text" maxlength="44" value="${esc(this.line1)}" placeholder="Ej. EL LABRADOR">
            </div>
            <div class="bp-led-field">
              <label for="led-in-l2">Vía / Subtítulo (Línea 2 · Desplazable)</label>
              <input id="led-in-l2" type="text" maxlength="80" value="${esc(this.line2)}" placeholder="Ej. VIA AV. ELOY ALFARO">
            </div>
          </div>

          <div class="bp-led-actions-row">
            <div class="bp-led-group">
              <span class="bp-lcd-ctrl-label">Color LED</span>
              ${LED_THEMES.map((t) => `
                <button type="button" class="bp-led-pill ${this.theme === t.id ? "active" : ""}" data-led-theme="${t.id}">
                  <span class="bp-led-dot" style="background:${t.dot}"></span>
                  ${esc(t.label)}
                </button>
              `).join("")}
            </div>

            <div class="bp-led-group">
              <button type="button" class="bp-led-pill" data-led-flip>⇄ Invertir sentido</button>
              <button type="button" class="bp-led-pill ${this.scrolling ? "active" : ""}" data-led-scroll>🎞️ Desplazar texto</button>
              <button type="button" class="bp-led-pill is-export" data-led-export>📸 Descargar PNG</button>
            </div>
          </div>

          <div class="bp-led-actions-row" style="padding-top:8px; border-top:1px solid #f1f5f9;">
            <div class="bp-led-group">
              <span class="bp-lcd-ctrl-label">Textos especiales</span>
              ${SPECIAL_PRESETS.map((p, idx) => `
                <button type="button" class="bp-led-pill" data-led-preset="${idx}">${esc(p.label)}</button>
              `).join("")}
              <button type="button" class="bp-led-pill" data-led-restore>↺ Restaurar ruta actual</button>
            </div>
          </div>
        </div>
      `;

      const inCode = this.container.querySelector("#led-in-code");
      const inL1 = this.container.querySelector("#led-in-l1");
      const inL2 = this.container.querySelector("#led-in-l2");

      inCode.addEventListener("input", () => { this.code = stripAccentsUpper(inCode.value); });
      inL1.addEventListener("input", () => { this.line1 = stripAccentsUpper(inL1.value); });
      inL2.addEventListener("input", () => { this.line2 = stripAccentsUpper(inL2.value); this._scrollOffset = 0; });

      this.container.querySelectorAll("[data-led-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.theme = btn.dataset.ledTheme;
          this.container.querySelectorAll("[data-led-theme]").forEach((b) => b.classList.toggle("active", b.dataset.ledTheme === this.theme));
        });
      });

      this.container.querySelector("[data-led-flip]")?.addEventListener("click", () => {
        this.direction = this.direction === "ida" ? "retorno" : "ida";
        this._applyRouteText();
        inCode.value = this.code;
        inL1.value = this.line1;
        inL2.value = this.line2;
      });

      const scrollBtn = this.container.querySelector("[data-led-scroll]");
      scrollBtn?.addEventListener("click", () => {
        this.scrolling = !this.scrolling;
        scrollBtn.classList.toggle("active", this.scrolling);
        if (!this.scrolling) this._scrollOffset = 0;
      });

      this.container.querySelectorAll("[data-led-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = SPECIAL_PRESETS[Number(btn.dataset.ledPreset)];
          if (!p) return;
          this.code = p.code;
          this.line1 = p.line1;
          this.line2 = p.line2;
          inCode.value = this.code;
          inL1.value = this.line1;
          inL2.value = this.line2;
          this._scrollOffset = 0;
        });
      });

      this.container.querySelector("[data-led-restore]")?.addEventListener("click", () => {
        this._applyRouteText();
        inCode.value = this.code;
        inL1.value = this.line1;
        inL2.value = this.line2;
      });

      this.container.querySelector("[data-led-export]")?.addEventListener("click", () => this.exportPng());
    }

    exportPng() {
      const canvas = this.container.querySelector("[data-led-canvas]");
      if (!canvas) return;
      // Render with dark frame margin for clean shareable graphic
      const exp = document.createElement("canvas");
      exp.width = canvas.width + 48;
      exp.height = canvas.height + 64;
      const ctx = exp.getContext("2d");
      ctx.fillStyle = "#0b0f16";
      ctx.fillRect(0, 0, exp.width, exp.height);
      ctx.drawImage(canvas, 24, 20);
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 14px Segoe UI, Arial, sans-serif";
      ctx.fillText(`BUSPEDIA ECUADOR · LETRERO LED (${this.code || "BUS"})`, 24, exp.height - 16);
      const link = document.createElement("a");
      link.download = `buspedia-ecuador-led-${(this.code || "bus").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      link.href = exp.toDataURL("image/png");
      link.click();
    }

    _startLoop() {
      const tick = (ts) => {
        if (!this._lastTs) this._lastTs = ts;
        const dt = Math.min(0.1, (ts - this._lastTs) / 1000);
        this._lastTs = ts;
        if (this.scrolling) {
          this._scrollOffset += dt * 16; // 16 matrix columns per second
        }
        this._drawFrame();
        this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    }

    _drawFrame() {
      const canvas = this.container.querySelector("[data-led-canvas]");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const cols = 160, rows = 40;
      const cellW = canvas.width / cols; // 7px
      const cellH = canvas.height / rows; // 7px
      const themeObj = LED_THEMES.find((t) => t.id === this.theme) || LED_THEMES[0];
      const badgeColor = themeObj.badgeBg === "AUTO" ? this.badgeAutoColor : themeObj.badgeBg;

      // 1. Rasterize clean pixel layout onto 160x40 offscreen canvas
      const octx = this._offscreen.getContext("2d", { willReadFrequently: true });
      octx.clearRect(0, 0, cols, rows);
      octx.fillStyle = "#000000";
      octx.fillRect(0, 0, cols, rows);

      // Left route code box (cols 2..36, rows 3..37)
      const boxW = this.code.length > 4 ? 42 : 34;
      octx.fillStyle = "#00ff00"; // channel mask G = badge background
      octx.fillRect(2, 3, boxW, 34);

      octx.fillStyle = "#0000ff"; // channel mask B = badge text
      const codeFontPx = this.code.length >= 6 ? 11 : this.code.length >= 4 ? 14 : 18;
      octx.font = `900 ${codeFontPx}px Arial, sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText(this.code || "EC", 2 + boxW / 2, 21, boxW - 4);

      // Right text region (xStart..158)
      const xStart = boxW + 6;
      const availW = cols - xStart - 2;
      octx.save();
      octx.beginPath();
      octx.rect(xStart, 0, availW, rows);
      octx.clip();

      // Line 1 (Destination — Red mask R=255)
      octx.fillStyle = "#ff0000";
      const l1Text = this.line1 || "BUSPEDIA ECUADOR";
      octx.font = "900 16px Arial, sans-serif";
      const l1W = octx.measureText(l1Text).width;
      octx.textAlign = l1W <= availW ? "center" : "left";
      octx.textBaseline = "middle";
      if (l1W <= availW) {
        octx.fillText(l1Text, xStart + availW / 2, 13);
      } else {
        const span = l1W + 24;
        const ox = this.scrolling ? -(this._scrollOffset % span) : 0;
        octx.fillText(l1Text, xStart + ox, 13);
        if (this.scrolling) octx.fillText(l1Text, xStart + ox + span, 13);
      }

      // Line 2 (Via / Subtitle — Yellow mask R=255, G=255)
      octx.fillStyle = "#ffff00";
      const l2Text = this.line2 || "ECUADOR · TRANSPORTE PUBLICO";
      octx.font = "700 10px Arial, sans-serif";
      const l2W = octx.measureText(l2Text).width;
      octx.textAlign = l2W <= availW ? "center" : "left";
      if (l2W <= availW) {
        octx.fillText(l2Text, xStart + availW / 2, 31);
      } else {
        const span2 = l2W + 28;
        const ox2 = this.scrolling ? -(this._scrollOffset % span2) : 0;
        octx.fillText(l2Text, xStart + ox2, 31);
        if (this.scrolling) octx.fillText(l2Text, xStart + ox2 + span2, 31);
      }
      octx.restore();

      const pixels = octx.getImageData(0, 0, cols, rows).data;

      // 2. Render physical LED dot matrix on visible canvas
      ctx.fillStyle = "#06080c";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const radius = cellW * 0.36;
      const twoPi = Math.PI * 2;

      // Subtle unlit LED grid matrix background
      ctx.fillStyle = "#121720";
      for (let y = 0; y < rows; y++) {
        const cy = y * cellH + cellH * 0.5;
        for (let x = 0; x < cols; x++) {
          ctx.beginPath();
          ctx.arc(x * cellW + cellW * 0.5, cy, radius * 0.85, 0, twoPi);
          ctx.fill();
        }
      }

      // Lit LED dots grouped by color to minimize state changes
      ctx.shadowBlur = 6;
      ctx.shadowColor = themeObj.glow;

      for (let y = 0; y < rows; y++) {
        const cy = y * cellH + cellH * 0.5;
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          if (r < 80 && g < 80 && b < 80) continue;

          let fill = null;
          if (b > 110) {
            // Badge text pixel
            fill = themeObj.badgeFg;
          } else if (r > 110 && g > 110) {
            // Line 2 pixel
            fill = themeObj.subFg;
          } else if (r > 110) {
            // Line 1 pixel
            fill = themeObj.fg;
          } else if (g > 110) {
            // Badge background pixel
            fill = badgeColor;
          }
          if (!fill || fill === "#090b0f" || fill === "#04120c") continue;

          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(x * cellW + cellW * 0.5, cy, radius, 0, twoPi);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
    }
  }

  window.BuspediaLedSimulator = BuspediaLedSimulator;
})();
