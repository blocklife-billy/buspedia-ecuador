/* ============================================================
   Buspedia Ecuador — Shared Photo Gallery & Lightbox Module
   Renders D1 fotos (jsDelivr CDN or full URLs) with attribution
   ============================================================ */

(function () {
  const MEDIA_CDN_BASE =
    "https://cdn.jsdelivr.net/gh/blocklife-billy/buspedia-ecuador-media@main";

  const registry = new Map();
  let nextId = 1;
  let activeGalleryId = null;
  let activeIndex = 0;
  let lightboxEl = null;
  let touchStartX = null;

  function esc(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function resolveUrl(foto) {
    if (!foto) return "";
    if (foto.url && /^https?:\/\//i.test(String(foto.url))) {
      return String(foto.url);
    }
    const raw = String(foto.clave_r2 || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return `${MEDIA_CDN_BASE}/${raw.replace(/^\/+/, "")}`;
  }

  function formatDate(rawDate) {
    if (!rawDate) return "";
    const str = String(rawDate).trim();
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return str;
    const months = [
      "ene", "feb", "mar", "abr", "may", "jun",
      "jul", "ago", "sep", "oct", "nov", "dic"
    ];
    const monthIdx = Number(m[2]) - 1;
    if (monthIdx < 0 || monthIdx > 11) return str;
    return `${Number(m[3])} ${months[monthIdx]} ${m[1]}`;
  }

  function getContextChips(foto, context) {
    const chips = [];
    if (context !== "autobus" && foto.autobus_id && foto.numero_flota) {
      chips.push({
        label: `Unidad #${foto.numero_flota}`,
        href: `/autobuses/${foto.autobus_id}`
      });
    }
    if (context !== "ruta" && foto.ruta_id && (foto.ruta_nombre_corto || foto.ruta_nombre)) {
      chips.push({
        label: `Ruta ${foto.ruta_nombre_corto || foto.ruta_nombre}`,
        href: `/rutas/${foto.ruta_id}`
      });
    }
    if (context !== "modelo" && foto.modelo_id && foto.modelo_nombre) {
      chips.push({
        label: foto.modelo_nombre,
        href: `/modelos/${foto.modelo_id}`
      });
    }
    return chips;
  }

  function buildAlt(foto, entityTitle) {
    if (foto.descripcion) return foto.descripcion;
    const parts = [entityTitle || "Buspedia Ecuador"];
    if (foto.numero_flota) parts.push(`Unidad ${foto.numero_flota}`);
    if (foto.fotografo) parts.push(`Foto de ${foto.fotografo}`);
    return parts.join(" · ");
  }

  function renderSection(fotos, options = {}) {
    const context = options.context || "general";
    const entityTitle = options.entityTitle || "Buspedia Ecuador";
    const emptyText =
      options.emptyText || "Todavía no hay fotografías registradas.";
    const list = (Array.isArray(fotos) ? fotos : [])
      .map((f) => ({ ...f, _url: resolveUrl(f) }))
      .filter((f) => Boolean(f._url));

    if (list.length === 0) {
      return `
        <div class="bp-gallery-empty">
          <div class="bp-gallery-empty-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
              <circle cx="12" cy="13" r="3"/>
            </svg>
          </div>
          <div>${esc(emptyText)}</div>
          <p class="bp-gallery-empty-sub">Archivo fotográfico en crecimiento vía buspedia-ecuador-media.</p>
        </div>
      `;
    }

    const galleryId = `g${nextId++}`;
    registry.set(galleryId, { fotos: list, context, entityTitle });

    const first = list[0];
    const firstDate = formatDate(first.fecha_toma);
    const firstChips = getContextChips(first, context);
    const firstAlt = buildAlt(first, entityTitle);

    const maxThumbs = 4; // up to 4 thumbnails below featured (5 visible total)
    const rest = list.slice(1, 1 + maxThumbs);
    const hiddenExtraCount = Math.max(0, list.length - (1 + maxThumbs));

    const thumbsHtml =
      rest.length > 0
        ? `
          <div class="bp-gallery-thumbs">
            ${rest
              .map((foto, idx) => {
                const realIdx = idx + 1;
                const isLastWithMore =
                  idx === rest.length - 1 && hiddenExtraCount > 0;
                const chips = getContextChips(foto, context);
                const footParts = [
                  foto.fotografo ? `📷 ${foto.fotografo}` : "",
                  formatDate(foto.fecha_toma)
                ].filter(Boolean);

                return `
                  <button
                    type="button"
                    class="bp-photo-thumb"
                    data-bp-gallery="${esc(galleryId)}"
                    data-bp-index="${realIdx}"
                    aria-label="Ver fotografía ${realIdx + 1} de ${list.length}"
                  >
                    <div class="bp-photo-thumb-media">
                      <img
                        src="${esc(foto._url)}"
                        alt="${esc(buildAlt(foto, entityTitle))}"
                        loading="lazy"
                        decoding="async"
                        onerror="this.parentElement.innerHTML='<div class=&quot;bp-photo-broken&quot;>Imagen no disponible</div>'"
                      >
                      ${
                        chips.length > 0 && !isLastWithMore
                          ? `<div class="bp-photo-chip-overlay"><span class="bp-photo-chip">${esc(chips[0].label)}</span></div>`
                          : ""
                      }
                      ${
                        isLastWithMore
                          ? `<div class="bp-photo-more-overlay">+${hiddenExtraCount + 1}</div>`
                          : ""
                      }
                    </div>
                    ${
                      footParts.length > 0
                        ? `<div class="bp-photo-thumb-foot">${esc(footParts.join(" · "))}</div>`
                        : ""
                    }
                  </button>
                `;
              })
              .join("")}
          </div>
        `
        : "";

    return `
      <div class="bp-gallery">
        <button
          type="button"
          class="bp-photo-featured"
          data-bp-gallery="${esc(galleryId)}"
          data-bp-index="0"
          aria-label="Ampliar fotografía principal"
        >
          <div class="bp-photo-featured-media">
            <img
              src="${esc(first._url)}"
              alt="${esc(firstAlt)}"
              loading="eager"
              decoding="async"
              onerror="this.parentElement.innerHTML='<div class=&quot;bp-photo-broken&quot;>No se pudo cargar la imagen</div>'"
            >
            ${
              firstChips.length > 0
                ? `<div class="bp-photo-chip-overlay">${firstChips
                    .slice(0, 2)
                    .map((c) => `<span class="bp-photo-chip">${esc(c.label)}</span>`)
                    .join("")}</div>`
                : ""
            }
            <span class="bp-photo-zoom-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>
              </svg>
              ${list.length > 1 ? `Ver ${list.length} fotos` : "Ampliar"}
            </span>
          </div>

          <div class="bp-photo-caption-bar">
            ${
              first.descripcion
                ? `<p class="bp-photo-caption-text">${esc(first.descripcion)}</p>`
                : ""
            }
            <div class="bp-photo-meta-row">
              ${
                first.fotografo
                  ? `<span class="bp-photo-meta-item">📷 ${esc(first.fotografo)}</span>`
                  : `<span class="bp-photo-meta-item">📷 Archivo Buspedia</span>`
              }
              ${
                firstDate
                  ? `<span class="bp-photo-meta-item">📅 ${esc(firstDate)}</span>`
                  : ""
              }
              ${
                first.licencia
                  ? `<span class="bp-photo-license">${esc(first.licencia)}</span>`
                  : ""
              }
            </div>
          </div>
        </button>

        ${thumbsHtml}
      </div>
    `;
  }

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement("div");
    lightboxEl.id = "bp-lightbox";
    lightboxEl.className = "bp-lightbox";
    lightboxEl.setAttribute("role", "dialog");
    lightboxEl.setAttribute("aria-modal", "true");
    lightboxEl.setAttribute("aria-label", "Visor de fotografías");

    lightboxEl.innerHTML = `
      <div class="bp-lightbox-top">
        <span class="bp-lightbox-counter" id="bp-lb-counter"></span>
        <div class="bp-lightbox-top-actions">
          <a id="bp-lb-orig" class="bp-lightbox-open-orig" href="#" target="_blank" rel="noopener noreferrer">
            Abrir original ↗
          </a>
          <button type="button" class="bp-lightbox-close" id="bp-lb-close" aria-label="Cerrar visor">×</button>
        </div>
      </div>

      <div class="bp-lightbox-stage" id="bp-lb-stage">
        <button type="button" class="bp-lightbox-nav bp-lightbox-prev" id="bp-lb-prev" aria-label="Foto anterior">‹</button>
        <img id="bp-lb-img" class="bp-lightbox-img" src="" alt="">
        <button type="button" class="bp-lightbox-nav bp-lightbox-next" id="bp-lb-next" aria-label="Foto siguiente">›</button>
      </div>

      <div class="bp-lightbox-footer">
        <div class="bp-lightbox-footer-inner">
          <div>
            <p class="bp-lightbox-caption" id="bp-lb-caption"></p>
            <div class="bp-lightbox-meta" id="bp-lb-meta"></div>
          </div>
          <div class="bp-lightbox-links" id="bp-lb-links"></div>
        </div>
      </div>
    `;

    document.body.appendChild(lightboxEl);

    lightboxEl.querySelector("#bp-lb-close").addEventListener("click", closeLightbox);
    lightboxEl.querySelector("#bp-lb-prev").addEventListener("click", () => stepLightbox(-1));
    lightboxEl.querySelector("#bp-lb-next").addEventListener("click", () => stepLightbox(1));

    const stage = lightboxEl.querySelector("#bp-lb-stage");
    stage.addEventListener("click", (ev) => {
      if (ev.target === stage) closeLightbox();
    });

    stage.addEventListener(
      "touchstart",
      (ev) => {
        if (ev.touches && ev.touches.length === 1) {
          touchStartX = ev.touches[0].clientX;
        }
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchend",
      (ev) => {
        if (touchStartX === null || !ev.changedTouches || ev.changedTouches.length === 0) return;
        const dx = ev.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) > 45) {
          stepLightbox(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    document.addEventListener("keydown", (ev) => {
      if (!lightboxEl || !lightboxEl.classList.contains("is-open")) return;
      if (ev.key === "Escape") closeLightbox();
      else if (ev.key === "ArrowLeft") stepLightbox(-1);
      else if (ev.key === "ArrowRight") stepLightbox(1);
    });

    return lightboxEl;
  }

  function renderLightboxSlide() {
    const entry = registry.get(activeGalleryId);
    if (!entry || !lightboxEl) return;
    const { fotos, context, entityTitle } = entry;
    const foto = fotos[activeIndex];
    if (!foto) return;

    const img = lightboxEl.querySelector("#bp-lb-img");
    const counter = lightboxEl.querySelector("#bp-lb-counter");
    const orig = lightboxEl.querySelector("#bp-lb-orig");
    const prevBtn = lightboxEl.querySelector("#bp-lb-prev");
    const nextBtn = lightboxEl.querySelector("#bp-lb-next");
    const caption = lightboxEl.querySelector("#bp-lb-caption");
    const meta = lightboxEl.querySelector("#bp-lb-meta");
    const links = lightboxEl.querySelector("#bp-lb-links");

    img.src = foto._url;
    img.alt = buildAlt(foto, entityTitle);
    counter.textContent = `${activeIndex + 1} / ${fotos.length}`;
    orig.href = foto._url;

    const showNav = fotos.length > 1;
    prevBtn.style.display = showNav ? "inline-grid" : "none";
    nextBtn.style.display = showNav ? "inline-grid" : "none";

    caption.textContent =
      foto.descripcion || foto.nombre_archivo || entityTitle || "Fotografía";

    const metaBits = [];
    if (foto.fotografo) metaBits.push(`<span>📷 Fotografía: <strong>${esc(foto.fotografo)}</strong></span>`);
    const dateStr = formatDate(foto.fecha_toma);
    if (dateStr) metaBits.push(`<span>📅 ${esc(dateStr)}</span>`);
    if (foto.licencia) metaBits.push(`<span>© ${esc(foto.licencia)}</span>`);
    if (foto.ancho && foto.alto) metaBits.push(`<span>📐 ${esc(foto.ancho)} × ${esc(foto.alto)} px</span>`);
    meta.innerHTML = metaBits.join("");

    const chips = getContextChips(foto, context);
    links.innerHTML = chips
      .map(
        (c) =>
          `<a href="${esc(c.href)}" class="bp-lightbox-chip-link">${esc(c.label)} →</a>`
      )
      .join("");
  }

  function openLightbox(galleryId, index) {
    const entry = registry.get(galleryId);
    if (!entry || !entry.fotos.length) return;
    ensureLightbox();
    activeGalleryId = galleryId;
    activeIndex = Math.max(0, Math.min(index, entry.fotos.length - 1));
    renderLightboxSlide();
    lightboxEl.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    const entry = registry.get(activeGalleryId);
    if (!entry || entry.fotos.length <= 1) return;
    activeIndex = (activeIndex + delta + entry.fotos.length) % entry.fotos.length;
    renderLightboxSlide();
  }

  document.addEventListener("click", (ev) => {
    const trigger = ev.target.closest("[data-bp-gallery]");
    if (!trigger) return;
    const galleryId = trigger.getAttribute("data-bp-gallery");
    const index = Number(trigger.getAttribute("data-bp-index") || 0);
    openLightbox(galleryId, index);
  });

  window.BuspediaGallery = {
    renderSection,
    openLightbox,
    closeLightbox,
    resolveUrl
  };
})();
