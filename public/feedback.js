/* Shared Community Verification & Error Report Modal — Buspedia Ecuador */
(function () {
  const TYPE_LABELS = {
    ruta: "Ruta / trazado",
    parada: "Parada / estación",
    autobus: "Autobús / flota",
    empresa: "Empresa / operador",
    sugerencia: "Nueva ruta / mejora"
  };

  let backdrop = null;
  let activeTab = "form";
  let currentRutaId = null;

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function ensureModal() {
    if (backdrop) return backdrop;

    backdrop = document.createElement("div");
    backdrop.className = "bp-report-backdrop";
    backdrop.id = "bp-report-backdrop";
    backdrop.innerHTML = `
      <div class="bp-report-dialog" role="dialog" aria-modal="true" aria-labelledby="bp-report-title">
        <div class="bp-report-head">
          <div>
            <h3 id="bp-report-title">Reportar error o verificar datos</h3>
            <p>¿Viste un trazado desfasado, una parada que no existe o un dato incompleto? Ayúdanos a pulir Buspedia Ecuador.</p>
          </div>
          <button type="button" class="bp-report-close" id="bp-report-close" aria-label="Cerrar">×</button>
        </div>

        <div class="bp-report-tabs">
          <button type="button" class="bp-report-tab active" data-bp-tab="form">Enviar corrección</button>
          <button type="button" class="bp-report-tab" data-bp-tab="list">Reportes recientes</button>
        </div>

        <div class="bp-report-body">
          <div id="bp-panel-form">
            <form id="bp-report-form" class="bp-report-form" novalidate>
              <div class="bp-hp-field" aria-hidden="true">
                <label for="bp-f-website">Website</label>
                <input type="text" id="bp-f-website" name="website" tabindex="-1" autocomplete="off">
              </div>

              <div class="bp-report-row-2">
                <div class="bp-field">
                  <label for="bp-f-tipo">¿Qué deseas reportar?</label>
                  <select id="bp-f-tipo" name="tipo" required>
                    <option value="ruta">Ruta / trazado incorrecto</option>
                    <option value="parada">Parada faltante o mal ubicada</option>
                    <option value="autobus">Autobús / matrícula / flota</option>
                    <option value="empresa">Empresa u operador</option>
                    <option value="sugerencia">Sugerencia / nueva ruta</option>
                  </select>
                </div>

                <div class="bp-field">
                  <label for="bp-f-ciudad">Ciudad</label>
                  <select id="bp-f-ciudad" name="ciudad">
                    <option value="Quito">Quito</option>
                    <option value="Guayaquil">Guayaquil</option>
                    <option value="Cuenca">Cuenca</option>
                    <option value="Otra ciudad">Otra ciudad de Ecuador</option>
                  </select>
                </div>
              </div>

              <div class="bp-field">
                <label for="bp-f-ref">Ruta, parada o unidad afectada</label>
                <input
                  type="text"
                  id="bp-f-ref"
                  name="referencia"
                  maxlength="160"
                  placeholder="Ej. Línea 200 (Aeropuerto), CH-02, Parada El Ejido, Unidad V01..."
                >
              </div>

              <div class="bp-field">
                <label for="bp-f-desc">Describe el error o el dato correcto *</label>
                <textarea
                  id="bp-f-desc"
                  name="descripcion"
                  maxlength="2000"
                  required
                  placeholder="Ej. El trazado cruza en línea recta por Cumbayá en lugar de seguir la Ruta Viva; la parada real está en..."
                ></textarea>
              </div>

              <div class="bp-report-row-2">
                <div class="bp-field">
                  <label for="bp-f-fuente">Fuente o referencia (opcional)</label>
                  <input
                    type="text"
                    id="bp-f-fuente"
                    name="fuente"
                    maxlength="240"
                    placeholder="Enlace de Google Maps, BRouter, foto o experiencia local"
                  >
                </div>

                <div class="bp-field">
                  <label for="bp-f-autor">Tu apodo / usuario (opcional)</label>
                  <input
                    type="text"
                    id="bp-f-autor"
                    name="autor"
                    maxlength="80"
                    placeholder="Anónimo si lo dejas vacío"
                  >
                </div>
              </div>

              <div id="bp-report-alert" class="bp-report-alert" role="status"></div>

              <div class="bp-report-footer">
                <button type="button" class="bp-btn-secondary" id="bp-report-cancel">Cancelar</button>
                <button type="submit" class="bp-btn-primary" id="bp-report-submit">Enviar reporte</button>
              </div>
            </form>
          </div>

          <div id="bp-panel-list" style="display: none;">
            <div id="bp-report-list" class="bp-report-list">
              <div style="font-size: 13px; color: #64748b;">Cargando reportes recientes...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => backdrop.classList.remove("open");
    backdrop.querySelector("#bp-report-close").addEventListener("click", close);
    backdrop.querySelector("#bp-report-cancel").addEventListener("click", close);
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) close();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && backdrop.classList.contains("open")) close();
    });

    backdrop.querySelectorAll("[data-bp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.bpTab));
    });

    backdrop.querySelector("#bp-report-form").addEventListener("submit", handleSubmit);
    return backdrop;
  }

  function switchTab(tab) {
    activeTab = tab;
    if (!backdrop) return;
    backdrop.querySelectorAll("[data-bp-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.bpTab === tab);
    });
    backdrop.querySelector("#bp-panel-form").style.display = tab === "form" ? "block" : "none";
    backdrop.querySelector("#bp-panel-list").style.display = tab === "list" ? "block" : "none";
    if (tab === "list") loadRecentReports();
  }

  async function loadRecentReports() {
    const listEl = backdrop.querySelector("#bp-report-list");
    listEl.innerHTML = `<div style="font-size: 13px; color: #64748b;">Cargando reportes de la comunidad...</div>`;
    try {
      const res = await fetch("/api/reportes?limit=30");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "No se pudo cargar");
      const items = json.data || [];
      if (!items.length) {
        listEl.innerHTML = `<div style="font-size: 13px; color: #64748b; padding: 14px 4px;">Aún no hay reportes registrados. ¡Sé el primero en ayudar a verificar los datos!</div>`;
        return;
      }
      listEl.innerHTML = items
        .map((r) => {
          const estado = String(r.estado || "pendiente").toLowerCase();
          const pillCls = estado === "corregido" ? "is-corregido" : "is-pendiente";
          const fecha = r.creado_en ? String(r.creado_en).slice(0, 16).replace("T", " ") : "";
          return `
            <article class="bp-report-item">
              <div class="bp-report-item-top">
                <div class="bp-report-tags">
                  <span class="bp-report-pill">#${r.id}</span>
                  <span class="bp-report-pill">${esc(TYPE_LABELS[r.tipo] || r.tipo)}</span>
                  ${r.ciudad ? `<span class="bp-report-pill">${esc(r.ciudad)}</span>` : ""}
                </div>
                <span class="bp-report-pill ${pillCls}">${esc(estado)}</span>
              </div>
              ${r.referencia ? `<div class="bp-report-item-ref">${esc(r.referencia)}</div>` : ""}
              <p class="bp-report-item-desc">${esc(r.descripcion)}</p>
              <div class="bp-report-item-meta">
                Por ${esc(r.autor || "Anónimo")}${fecha ? ` · ${esc(fecha)} UTC` : ""}
                ${r.ruta_id ? ` · <a href="/rutas/${r.ruta_id}" style="color:#0b5cab;font-weight:700;text-decoration:none;">Ver ruta →</a>` : ""}
              </div>
            </article>
          `;
        })
        .join("");
    } catch (err) {
      listEl.innerHTML = `<div style="font-size: 13px; color: #b91c1c;">Error cargando reportes: ${esc(err.message)}</div>`;
    }
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const alertEl = backdrop.querySelector("#bp-report-alert");
    const submitBtn = backdrop.querySelector("#bp-report-submit");

    const payload = {
      tipo: form.tipo.value,
      ciudad: form.ciudad.value,
      referencia: form.referencia.value.trim(),
      descripcion: form.descripcion.value.trim(),
      fuente: form.fuente.value.trim(),
      autor: form.autor.value.trim(),
      website: form.website.value.trim(),
      ruta_id: currentRutaId,
      url_pagina: window.location.href
    };

    alertEl.className = "bp-report-alert";
    alertEl.textContent = "";

    if (payload.descripcion.length < 8) {
      alertEl.className = "bp-report-alert is-err";
      alertEl.textContent = "Por favor describe brevemente el error o dato correcto (mínimo 8 caracteres).";
      form.descripcion.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando...";

    try {
      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `Error HTTP ${res.status}`);
      }

      alertEl.className = "bp-report-alert is-ok";
      alertEl.textContent = `¡Gracias! Reporte #${json.data?.id || ""} registrado correctamente. Lo revisaremos para corregir la base de datos.`;
      form.descripcion.value = "";
      form.fuente.value = "";
    } catch (err) {
      alertEl.className = "bp-report-alert is-err";
      alertEl.textContent = `No se pudo enviar el reporte: ${err.message}`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar reporte";
    }
  }

  window.BuspediaFeedback = {
    open(prefill = {}) {
      ensureModal();
      const form = backdrop.querySelector("#bp-report-form");
      const alertEl = backdrop.querySelector("#bp-report-alert");
      alertEl.className = "bp-report-alert";
      alertEl.textContent = "";

      currentRutaId = prefill.ruta_id ? Number(prefill.ruta_id) : null;
      if (prefill.tipo && TYPE_LABELS[prefill.tipo]) {
        form.tipo.value = prefill.tipo;
      }
      if (prefill.ciudad) {
        const match = Array.from(form.ciudad.options).find(
          (o) => o.value.toLowerCase() === String(prefill.ciudad).toLowerCase()
        );
        form.ciudad.value = match ? match.value : "Otra ciudad";
      }
      if (prefill.referencia !== undefined) {
        form.referencia.value = prefill.referencia;
      }

      switchTab(prefill.tab === "list" ? "list" : "form");
      backdrop.classList.add("open");
      if (activeTab === "form") {
        setTimeout(() => {
          (form.referencia.value ? form.descripcion : form.referencia).focus();
        }, 40);
      }
    }
  };
})();
