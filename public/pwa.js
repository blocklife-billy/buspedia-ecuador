/**
 * Buspedia Ecuador — Lightweight PWA Registration & Install Prompt Helper
 */
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  let deferredPrompt = null;

  function revealInstallButtons() {
    document.querySelectorAll("[data-pwa-install]").forEach((btn) => {
      btn.style.display = "inline-flex";
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    revealInstallButtons();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    document.querySelectorAll("[data-pwa-install]").forEach((btn) => {
      btn.style.display = "none";
    });
  });

  window.BuspediaPWA = {
    install: async function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice.catch(() => {});
        deferredPrompt = null;
        return;
      }
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      alert(
        isIos
          ? "Para instalar Buspedia Ecuador en iPhone/iPad: toca el botón Compartir (⬆️) en Safari y elige «Añadir a pantalla de inicio»."
          : "Puedes instalar Buspedia Ecuador desde el menú de tu navegador → «Instalar aplicación» o «Añadir a pantalla de inicio»."
      );
    }
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pwa-install]");
    if (btn) {
      e.preventDefault();
      window.BuspediaPWA.install();
    }
  });
})();
