/**
 * Buspedia Ecuador — Interior Panoramic Bus LCD Simulator (PIS Engine)
 * Reusable component for both /rutas/:id (embedded) and /simulador (standalone).
 */
(function () {
  const SKINS = [
    { id: "epmtpq", label: "EPMTPQ Yutong", dot: "#0ea5e9", agencyDefault: "EPMTPQ · Sistema Integrado de Transporte" },
    { id: "metro", label: "Metro de Quito", dot: "#c8102e", agencyDefault: "Metro de Quito · Red Integrada" },
    { id: "nocturno", label: "Nocturno", dot: "#fbbf24", agencyDefault: "Servicio Nocturno · Buspedia PIS" },
    { id: "metrovia", label: "Metrovía GYE", dot: "#6d28d9", agencyDefault: "Sistema Metrovía · Guayaquil" }
  ];

  const TICKER_TIPS = [
    "Ceda el asiento a adultos mayores, mujeres embarazadas y personas con discapacidad.",
    "Mantenga despejadas las puertas al llegar a la estación.",
    "Prepare su tarjeta o pasaje exacto antes de abordar la unidad.",
    "Buspedia Ecuador · Datos verificados de rutas y paradas oficiales."
  ];

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatEcuadorClock() {
    try {
      return new Intl.DateTimeFormat("es-EC", {
        timeZone: "America/Guayaquil",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(new Date());
    } catch {
      const d = new Date();
      return d.toTimeString().slice(0, 8);
    }
  }

  function detectDefaultSkin(route) {
    const city = String(route?.ciudad || "").toLowerCase();
    const text = `${route?.nombre || ""} ${route?.nombre_corto || ""} ${route?.empresa || ""}`.toLowerCase();
    if (city.includes("guayaquil") || text.includes("metrov")) return "metrovia";
    if (text.includes("metro de quito") || text.includes("línea 1")) return "metro";
    return "epmtpq";
  }

  function resolveRouteColor(route) {
    if (route?.color_hex && /^#[0-9a-f]{3,8}$/i.test(route.color_hex.trim())) {
      return route.color_hex.trim();
    }
    const text = `${route?.nombre || ""} ${route?.nombre_corto || ""} ${route?.tipo_ruta || ""}`.toLowerCase();
    if (text.includes("trole") || text.includes("eml-")) return "#0f766e";
    if (text.includes("ecov") || text.includes("rc-")) return "#dc2626";
    if (text.includes("central norte") || text.includes("of-")) return "#0284c7";
    if (text.includes("sur occidental") || text.includes("qt-")) return "#d97706";
    if (text.includes("metrov")) return "#7c3aed";
    if (text.includes("aeropuerto") || text.includes("198") || text.includes("199") || text.includes("200")) return "#0369a1";
    return "#1e293b";
  }

  function normalizeStops(paradas) {
    const byDirection = {};
    const directions = [];
    (paradas || []).forEach((p) => {
      const dir = String(p.sentido || "ida").toLowerCase();
      if (!byDirection[dir]) {
        byDirection[dir] = [];
        directions.push(dir);
      }
      byDirection[dir].push({
        id: p.id,
        markerKey: String(p.ruta_parada_id ?? `${dir}_${p.orden}_${p.id}`),
        orden: Number(p.orden) || byDirection[dir].length + 1,
        name: p.nombre || "Parada",
        lat: Number(p.latitud),
        lon: Number(p.longitud),
        isTerminal: Boolean(p.es_terminal),
        metro: Boolean(p.conexion_metro) || /metro|labrador|el recreo|quitumbe|iñaquito|la carolina|ejido|san francisco|universidad central/i.test(`${p.nombre || ""} ${p.observaciones || ""}`),
        transfer: p.transferencia || "",
        note: p.observaciones || p.descripcion || ""
      });
    });

    directions.forEach((d) => {
      byDirection[d].sort((a, b) => a.orden - b.orden);
    });

    // Prefer ida / sur first
    directions.sort((a, b) => {
      const rank = (x) => (x === "ida" || x === "sur" ? 0 : x === "retorno" || x === "norte" ? 1 : 2);
      return rank(a) - rank(b);
    });

    return { directions, byDirection };
  }

  function dirLabel(dir) {
    const d = String(dir || "").toLowerCase();
    if (d === "sur") return "Norte–Sur (Ida)";
    if (d === "norte") return "Sur–Norte (Retorno)";
    if (d === "ida") return "Ida";
    if (d === "retorno") return "Retorno";
    return "Recorrido";
  }

  function isIdaLike(dir) {
    const d = String(dir || "").toLowerCase();
    return d === "ida" || d === "sur";
  }

  class BuspediaLcdSimulator {
    constructor(containerEl, options = {}) {
      this.container = typeof containerEl === "string" ? document.querySelector(containerEl) : containerEl;
      if (!this.container) throw new Error("LCD container not found");

      this.options = {
        showHeader: true,
        showStandaloneLink: false,
        enableMapSync: false,
        onStopChange: null,
        onDirectionChange: null,
        ...options
      };

      this.route = null;
      this.stopsData = null;
      this.direction = "ida";
      this.stopIndex = 0;
      this.phase = "en_ruta"; // 'en_ruta' | 'arrived'
      this.playing = false;
      this.speed = 1; // 1 | 2 | 3
      this.skin = "epmtpq";
      this.mapSync = false;
      this.tickerIdx = 0;

      this._timer = null;
      this._clockInterval = null;
      this._tickerInterval = null;
      this._boundKeydown = this._handleKeydown.bind(this);
    }

    mount(route, paradas, initialOptions = {}) {
      this.destroyTimers();
      this.route = route || {};
      this.stopsData = normalizeStops(paradas || []);
      if (!this.stopsData.directions.length) {
        this.container.innerHTML = "";
        return;
      }

      this.direction = initialOptions.direction && this.stopsData.byDirection[initialOptions.direction]
        ? initialOptions.direction
        : this.stopsData.directions[0];
      this.stopIndex = 0;
      this.phase = "arrived"; // Start parked cleanly at Terminal 1
      this.playing = false;
      this.skin = initialOptions.skin || detectDefaultSkin(this.route);

      this.renderShell();
      this.updateDisplay(true);
      this.startClockAndTicker();

      if (initialOptions.autoPlay) {
        this.play();
      }
    }

    destroyTimers() {
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
      if (this._clockInterval) { clearInterval(this._clockInterval); this._clockInterval = null; }
      if (this._tickerInterval) { clearInterval(this._tickerInterval); this._tickerInterval = null; }
      document.removeEventListener("keydown", this._boundKeydown);
    }

    startClockAndTicker() {
      const updateClock = () => {
        const el = this.container.querySelector("[data-lcd-clock]");
        if (el) el.textContent = formatEcuadorClock();
      };
      updateClock();
      this._clockInterval = setInterval(updateClock, 1000);

      this._tickerInterval = setInterval(() => {
        this.tickerIdx = (this.tickerIdx + 1) % TICKER_TIPS.length;
        const msgEl = this.container.querySelector("[data-lcd-ticker-msg]");
        if (msgEl) msgEl.textContent = this._currentTickerText();
      }, 6500);

      document.addEventListener("keydown", this._boundKeydown);
    }

    _handleKeydown(e) {
      // Only handle keyboard shortcuts when fullscreen or focus is inside simulator
      const bezel = this.container.querySelector("[data-lcd-bezel]");
      const inFullscreen = document.fullscreenElement === bezel;
      if (!inFullscreen) return;
      if (e.code === "Space") { e.preventDefault(); this.togglePlay(); }
      else if (e.code === "ArrowRight") { e.preventDefault(); this.nextStep(); }
      else if (e.code === "ArrowLeft") { e.preventDefault(); this.prevStep(); }
    }

    _currentStops() {
      return this.stopsData?.byDirection?.[this.direction] || [];
    }

    _currentTickerText() {
      const r = this.route || {};
      const horario = r.primera_salida && r.ultima_salida ? `Horario: ${r.primera_salida} – ${r.ultima_salida}` : null;
      const op = r.empresa ? `Operador: ${r.empresa}` : null;
      const items = [
        ...(horario ? [`🕒 ${horario}${op ? ` · ${op}` : ""}`] : op ? [`🚌 ${op}`] : []),
        ...TICKER_TIPS.map((t) => `ℹ️ ${t}`)
      ];
      return items[this.tickerIdx % items.length];
    }

    renderShell() {
      const r = this.route;
      const code = r.nombre_corto || `#${r.id || ""}`;
      const routeColor = resolveRouteColor(r);
      const dirs = this.stopsData.directions;

      this.container.innerHTML = `
        <div class="bp-lcd-section">
          ${this.options.showHeader ? `
            <div class="bp-lcd-section-head">
              <div class="bp-lcd-section-title-group">
                <span class="bp-lcd-kicker">🖥️ Simulador PIS</span>
                <h3 class="bp-lcd-section-title">Pantalla LCD interior de paradas</h3>
              </div>
              ${this.options.showStandaloneLink ? `
                <a class="bp-lcd-open-standalone" href="/simulador?ruta=${encodeURIComponent(r.id || "")}">
                  Abrir en modo estudio / cambiar ruta →
                </a>
              ` : ""}
            </div>
          ` : ""}

          <div class="bp-lcd-bezel" data-lcd-bezel>
            <div class="bp-lcd-bezel-top">
              <div class="bp-lcd-bezel-leds">
                <span class="bp-lcd-power-led paused" data-lcd-led></span>
                <span>PIS-ECUADOR · HD BAR DISPLAY 37"</span>
              </div>
              <div class="bp-lcd-speaker-dots" aria-hidden="true">
                <span></span><span></span><span></span><span></span><span></span><span></span>
              </div>
            </div>

            <div class="bp-lcd-screen" data-lcd-screen data-skin="${esc(this.skin)}" style="--lcd-route-bg: ${esc(routeColor)};">
              <div class="bp-lcd-header">
                <div class="bp-lcd-header-left">
                  <div class="bp-lcd-route-badge" data-lcd-code>${esc(code)}</div>
                  <div class="bp-lcd-dest-wrap">
                    <div class="bp-lcd-agency-line" data-lcd-agency></div>
                    <div class="bp-lcd-dest-line">
                      <span class="bp-lcd-dest-arrow">▸</span>
                      <span data-lcd-dest>---</span>
                    </div>
                  </div>
                </div>
                <div class="bp-lcd-header-right">
                  <span class="bp-lcd-progress-pill" data-lcd-progress>1 / 1</span>
                  <span class="bp-lcd-clock" data-lcd-clock>--:--:--</span>
                </div>
              </div>

              <div class="bp-lcd-hero">
                <div class="bp-lcd-hero-main">
                  <div class="bp-lcd-phase-row">
                    <span class="bp-lcd-phase-badge" data-lcd-phase-badge>
                      <span class="bp-lcd-phase-dot"></span>
                      <span data-lcd-phase-text>PRÓXIMA PARADA</span>
                    </span>
                    <span class="bp-lcd-dir-chip" data-lcd-dir-chip></span>
                  </div>
                  <h2 class="bp-lcd-hero-stop" data-lcd-hero-stop>---</h2>
                  <div class="bp-lcd-hero-sub" data-lcd-hero-sub></div>
                </div>

                <div class="bp-lcd-hero-side">
                  <div class="bp-lcd-doors-box" data-lcd-doors>🚌 En marcha</div>
                  <div class="bp-lcd-next-preview" data-lcd-next-preview></div>
                </div>
              </div>

              <div class="bp-lcd-strip-wrap">
                <div class="bp-lcd-strip-meta">
                  <span data-lcd-strip-left>Inicio de recorrido</span>
                  <span data-lcd-strip-right>Fin de recorrido</span>
                </div>
                <div class="bp-lcd-strip-rail" data-lcd-strip-rail></div>
              </div>

              <div class="bp-lcd-ticker">
                <span class="bp-lcd-ticker-msg" data-lcd-ticker-msg>${esc(this._currentTickerText())}</span>
                <span class="bp-lcd-ticker-right">${esc(r.ciudad || "Ecuador")} · Buspedia</span>
              </div>
            </div>

            <div class="bp-lcd-bezel-bottom">
              <span>BUSPEDIA ECUADOR · SISTEMA DE INFORMACIÓN AL USUARIO</span>
              <span>CLIC EN CUALQUIER PARADA PARA SALTAR</span>
            </div>
          </div>

          <div class="bp-lcd-controls">
            <div class="bp-lcd-ctrl-group">
              <button type="button" class="bp-lcd-btn is-primary" data-lcd-play>▶ Iniciar</button>
              <button type="button" class="bp-lcd-btn" data-lcd-prev title="Parada anterior">⏮ Anterior</button>
              <button type="button" class="bp-lcd-btn" data-lcd-next title="Siguiente parada">⏭ Siguiente</button>
              <button type="button" class="bp-lcd-btn" data-lcd-reset title="Reiniciar al inicio">↺</button>
              <button type="button" class="bp-lcd-btn" data-lcd-speed title="Velocidad de simulación">1x</button>
            </div>

            ${dirs.length > 1 ? `
              <div class="bp-lcd-ctrl-group">
                <span class="bp-lcd-ctrl-label">Sentido</span>
                ${dirs.map((d) => `
                  <button type="button" class="bp-lcd-btn" data-lcd-dir="${esc(d)}">
                    ${isIdaLike(d) ? "🔴" : "🔵"} ${esc(dirLabel(d))} (${this.stopsData.byDirection[d].length})
                  </button>
                `).join("")}
              </div>
            ` : ""}

            <div class="bp-lcd-ctrl-group">
              <span class="bp-lcd-ctrl-label">Estilo</span>
              ${SKINS.map((sk) => `
                <button type="button" class="bp-lcd-btn" data-lcd-skin="${esc(sk.id)}">
                  <span class="bp-lcd-skin-dot" style="background:${sk.dot}"></span>
                  ${esc(sk.label)}
                </button>
              `).join("")}
            </div>

            <div class="bp-lcd-ctrl-group">
              ${this.options.enableMapSync ? `
                <button type="button" class="bp-lcd-btn" data-lcd-sync title="Seguir la parada actual en el mapa de la ruta">
                  📍 Seguir en mapa
                </button>
              ` : ""}
              <button type="button" class="bp-lcd-btn" data-lcd-fullscreen title="Ver LCD en pantalla completa">
                ⛶ Pantalla completa
              </button>
            </div>
          </div>
        </div>
      `;

      // Wire events
      this.container.querySelector("[data-lcd-play]")?.addEventListener("click", () => this.togglePlay());
      this.container.querySelector("[data-lcd-prev]")?.addEventListener("click", () => this.prevStep());
      this.container.querySelector("[data-lcd-next]")?.addEventListener("click", () => this.nextStep());
      this.container.querySelector("[data-lcd-reset]")?.addEventListener("click", () => this.jumpToStop(0, "arrived"));
      this.container.querySelector("[data-lcd-speed]")?.addEventListener("click", () => this.cycleSpeed());
      this.container.querySelector("[data-lcd-fullscreen]")?.addEventListener("click", () => this.toggleFullscreen());

      const syncBtn = this.container.querySelector("[data-lcd-sync]");
      if (syncBtn) {
        syncBtn.addEventListener("click", () => {
          this.mapSync = !this.mapSync;
          syncBtn.classList.toggle("is-active", this.mapSync);
          if (this.mapSync) this._notifyStopChange();
        });
      }

      this.container.querySelectorAll("[data-lcd-dir]").forEach((btn) => {
        btn.addEventListener("click", () => this.setDirection(btn.dataset.lcdDir));
      });

      this.container.querySelectorAll("[data-lcd-skin]").forEach((btn) => {
        btn.addEventListener("click", () => this.setSkin(btn.dataset.lcdSkin));
      });
    }

    setSkin(skinId) {
      this.skin = skinId;
      const screen = this.container.querySelector("[data-lcd-screen]");
      if (screen) screen.dataset.skin = skinId;
      this.updateDisplay(false);
    }

    setDirection(dir) {
      if (!this.stopsData?.byDirection?.[dir]) return;
      this.direction = dir;
      this.stopIndex = 0;
      this.phase = "arrived";
      this.updateDisplay(true);
      if (typeof this.options.onDirectionChange === "function") {
        this.options.onDirectionChange(dir);
      }
      if (this.playing) this._scheduleNext();
    }

    cycleSpeed() {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
      const btn = this.container.querySelector("[data-lcd-speed]");
      if (btn) btn.textContent = `${this.speed}x`;
      if (this.playing) this._scheduleNext();
    }

    toggleFullscreen() {
      const bezel = this.container.querySelector("[data-lcd-bezel]");
      if (!bezel) return;
      if (document.fullscreenElement === bezel) {
        document.exitFullscreen?.();
      } else {
        bezel.requestFullscreen?.();
      }
    }

    togglePlay() {
      if (this.playing) this.pause();
      else this.play();
    }

    play() {
      this.playing = true;
      // If parked at last stop, wrap back to start
      const stops = this._currentStops();
      if (this.stopIndex >= stops.length - 1 && this.phase === "arrived") {
        this.stopIndex = 0;
        this.phase = "arrived";
      }
      this.updateControlsState();
      this._scheduleNext();
    }

    pause() {
      this.playing = false;
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
      this.updateControlsState();
    }

    _scheduleNext() {
      if (this._timer) clearTimeout(this._timer);
      if (!this.playing) return;
      const baseMs = this.phase === "en_ruta" ? 2600 : 2200;
      const delay = Math.max(650, Math.round(baseMs / this.speed));
      this._timer = setTimeout(() => {
        const stops = this._currentStops();
        if (!stops.length) return;
        if (this.phase === "arrived") {
          if (this.stopIndex < stops.length - 1) {
            this.stopIndex += 1;
            this.phase = "en_ruta";
            this.updateDisplay(true);
            this._scheduleNext();
          } else {
            // Reached terminus: auto-switch direction if bidirectional, else pause cleanly
            if (this.stopsData.directions.length > 1) {
              const nextDir = this.stopsData.directions.find((d) => d !== this.direction) || this.direction;
              this.direction = nextDir;
              this.stopIndex = 0;
              this.phase = "arrived";
              this.updateDisplay(true);
              if (typeof this.options.onDirectionChange === "function" && this.mapSync) {
                this.options.onDirectionChange(nextDir);
              }
              this._scheduleNext();
            } else {
              this.pause();
            }
          }
        } else {
          this.phase = "arrived";
          this.updateDisplay(false);
          this._scheduleNext();
        }
      }, delay);
    }

    nextStep() {
      const stops = this._currentStops();
      if (!stops.length) return;
      if (this.phase === "en_ruta") {
        this.phase = "arrived";
        this.updateDisplay(false);
      } else if (this.stopIndex < stops.length - 1) {
        this.stopIndex += 1;
        this.phase = "en_ruta";
        this.updateDisplay(true);
      } else {
        this.stopIndex = 0;
        this.phase = "arrived";
        this.updateDisplay(true);
      }
      if (this.playing) this._scheduleNext();
    }

    prevStep() {
      const stops = this._currentStops();
      if (!stops.length) return;
      if (this.stopIndex > 0) {
        this.stopIndex -= 1;
        this.phase = "arrived";
        this.updateDisplay(true);
      }
      if (this.playing) this._scheduleNext();
    }

    jumpToStop(idx, phase = "arrived") {
      const stops = this._currentStops();
      if (!stops.length) return;
      this.stopIndex = Math.max(0, Math.min(stops.length - 1, idx));
      this.phase = phase;
      this.updateDisplay(true);
      if (this.playing) this._scheduleNext();
    }

    _notifyStopChange() {
      if (!this.mapSync || typeof this.options.onStopChange !== "function") return;
      const stops = this._currentStops();
      const cur = stops[this.stopIndex];
      if (cur) this.options.onStopChange(cur, this.direction, this.stopIndex);
    }

    updateControlsState() {
      const playBtn = this.container.querySelector("[data-lcd-play]");
      const led = this.container.querySelector("[data-lcd-led]");
      if (playBtn) {
        playBtn.textContent = this.playing ? "⏸ Pausar" : "▶ Iniciar";
        playBtn.classList.toggle("is-playing", this.playing);
        playBtn.classList.toggle("is-primary", !this.playing);
      }
      if (led) {
        led.classList.toggle("paused", !this.playing);
      }
      this.container.querySelectorAll("[data-lcd-dir]").forEach((btn) => {
        const active = btn.dataset.lcdDir === this.direction;
        btn.classList.toggle("is-active-ida", active && isIdaLike(this.direction));
        btn.classList.toggle("is-active-ret", active && !isIdaLike(this.direction));
      });
      this.container.querySelectorAll("[data-lcd-skin]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.lcdSkin === this.skin);
      });
    }

    updateDisplay(animateTitle) {
      const stops = this._currentStops();
      if (!stops.length) return;
      const cur = stops[this.stopIndex];
      const next = stops[this.stopIndex + 1] || null;
      const last = stops[stops.length - 1];
      const isLast = this.stopIndex === stops.length - 1;
      const isFirst = this.stopIndex === 0;

      const skinMeta = SKINS.find((s) => s.id === this.skin) || SKINS[0];
      const agencyText = this.route.empresa
        ? `${this.route.empresa} · ${this.route.ciudad || "Ecuador"}`
        : skinMeta.agencyDefault;

      const agencyEl = this.container.querySelector("[data-lcd-agency]");
      const destEl = this.container.querySelector("[data-lcd-dest]");
      const progEl = this.container.querySelector("[data-lcd-progress]");
      const phaseBadge = this.container.querySelector("[data-lcd-phase-badge]");
      const phaseText = this.container.querySelector("[data-lcd-phase-text]");
      const dirChip = this.container.querySelector("[data-lcd-dir-chip]");
      const heroStop = this.container.querySelector("[data-lcd-hero-stop]");
      const heroSub = this.container.querySelector("[data-lcd-hero-sub]");
      const doorsEl = this.container.querySelector("[data-lcd-doors]");
      const nextPreviewEl = this.container.querySelector("[data-lcd-next-preview]");

      if (agencyEl) agencyEl.textContent = agencyText;
      if (destEl) destEl.textContent = `Destino: ${last.name}`;
      if (progEl) progEl.textContent = `Parada ${this.stopIndex + 1} / ${stops.length}`;
      if (dirChip) dirChip.textContent = dirLabel(this.direction);

      const arrived = this.phase === "arrived";
      if (phaseBadge) phaseBadge.classList.toggle("is-arrived", arrived);
      if (phaseText) {
        if (arrived && isLast) phaseText.textContent = "TERMINAL · FIN DE RECORRIDO";
        else if (arrived && isFirst) phaseText.textContent = "ESTACIÓN DE ORIGEN · ABORDAJE";
        else if (arrived) phaseText.textContent = "ESTAMOS EN PARADA";
        else if (isLast) phaseText.textContent = "LLEGANDO A TERMINAL";
        else phaseText.textContent = "PRÓXIMA PARADA";
      }

      if (heroStop) {
        heroStop.textContent = cur.name;
        if (animateTitle) {
          heroStop.classList.remove("is-entering");
          void heroStop.offsetWidth;
          heroStop.classList.add("is-entering");
        }
      }

      if (heroSub) {
        const badges = [];
        if (cur.isTerminal || isFirst || isLast) badges.push('<span class="bp-lcd-tag bp-lcd-tag-terminal">★ TERMINAL</span>');
        if (cur.metro) badges.push('<span class="bp-lcd-tag bp-lcd-tag-metro">M CONEXIÓN METRO</span>');
        if (cur.transfer) badges.push(`<span class="bp-lcd-tag bp-lcd-tag-transfer">🔄 ${esc(cur.transfer)}</span>`);
        const cleanNote = (cur.note || "")
          .replace(/\s*·\s*Verificado Google Maps/gi, "")
          .replace(/^Inicio recorrido.*|^Fin recorrido.*/i, "")
          .trim();
        if (cleanNote && cleanNote.toLowerCase() !== cur.name.toLowerCase()) {
          badges.push(`<span>${esc(cleanNote)}</span>`);
        }
        heroSub.innerHTML = badges.join("") || `<span>Parada oficial #${cur.orden}</span>`;
      }

      if (doorsEl) {
        doorsEl.classList.toggle("is-open", arrived);
        doorsEl.textContent = arrived
          ? (isLast ? "🚪 Fin de ruta · Desciendan" : "◀ Puertas abiertas ▶")
          : "🚌 En ruta hacia parada";
      }

      if (nextPreviewEl) {
        nextPreviewEl.innerHTML = next
          ? `Después: <strong>${esc(next.name)}</strong>`
          : `<strong>Última estación del sentido</strong>`;
      }

      // Render sliding thermometer window (max 7 nodes on desktop, 5 on narrow mobile)
      const maxWin = window.innerWidth < 680 ? 5 : 7;
      const winSize = Math.min(maxWin, stops.length);
      let startIdx = Math.max(0, this.stopIndex - Math.floor(winSize / 3));
      if (startIdx + winSize > stops.length) startIdx = Math.max(0, stops.length - winSize);
      const visible = stops.slice(startIdx, startIdx + winSize);

      const leftMeta = this.container.querySelector("[data-lcd-strip-left]");
      const rightMeta = this.container.querySelector("[data-lcd-strip-right]");
      const beforeCount = startIdx;
      const afterCount = stops.length - (startIdx + winSize);
      if (leftMeta) leftMeta.textContent = beforeCount > 0 ? `◀ ${beforeCount} paradas recorridas` : `● Origen: ${stops[0].name}`;
      if (rightMeta) rightMeta.textContent = afterCount > 0 ? `${afterCount} paradas restantes ▶` : `Destino: ${last.name} ●`;

      const rail = this.container.querySelector("[data-lcd-strip-rail]");
      if (rail) {
        rail.style.setProperty("--strip-cols", String(visible.length));
        const localCur = this.stopIndex - startIdx;
        const fillPct = visible.length > 1
          ? Math.min(100, Math.max(0, ((localCur - (arrived ? 0 : 0.35)) / (visible.length - 1)) * 100))
          : 100;

        rail.innerHTML = `
          <div class="bp-lcd-track-line">
            <div class="bp-lcd-track-fill" style="width:${fillPct.toFixed(1)}%"></div>
          </div>
          ${visible.map((st, localIdx) => {
            const absIdx = startIdx + localIdx;
            const cls = absIdx < this.stopIndex ? "is-passed" : absIdx === this.stopIndex ? "is-current" : "is-upcoming";
            const isTerm = st.isTerminal || absIdx === 0 || absIdx === stops.length - 1;
            return `
              <button type="button" class="bp-lcd-node ${cls}" data-lcd-jump="${absIdx}" title="Saltar a parada #${absIdx + 1}: ${esc(st.name)}">
                <div class="bp-lcd-node-badges">
                  ${st.metro ? '<span class="bp-lcd-mini-m" title="Metro de Quito">M</span>' : ""}
                  ${isTerm ? '<span class="bp-lcd-mini-t" title="Terminal">T</span>' : ""}
                </div>
                <div class="bp-lcd-node-dot">${absIdx === this.stopIndex ? "●" : ""}</div>
                <div class="bp-lcd-node-ord">${absIdx + 1}</div>
                <div class="bp-lcd-node-label">${esc(st.name)}</div>
              </button>
            `;
          }).join("")}
        `;

        rail.querySelectorAll("[data-lcd-jump]").forEach((btn) => {
          btn.addEventListener("click", () => this.jumpToStop(Number(btn.dataset.lcdJump), "arrived"));
        });
      }

      this.updateControlsState();
      this._notifyStopChange();
    }
  }

  window.BuspediaLcdSimulator = BuspediaLcdSimulator;
})();
