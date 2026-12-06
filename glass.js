// Liquid glass in the top navigation and hero label; CSS glass stays visible as fallback.
(() => {
  const desktopMotion = window.matchMedia('(min-width: 981px) and (prefers-reduced-motion: no-preference)');
  const header = document.querySelector('[data-header]');
  let heroLens = null;
  let headerLens = null;
  let loading = false;
  let safetyTimer = null;

  const removeLenses = () => {
    clearTimeout(safetyTimer);
    heroLens?.destroy?.();
    headerLens?.destroy?.();
    heroLens = null;
    headerLens = null;
    header?.classList.remove('has-liquid-glass');
    document.documentElement.removeAttribute('data-glass-engine');
  };

  const addLenses = () => {
    if (!desktopMotion.matches || (heroLens && headerLens)) return;
    if (typeof window.liquidGL !== 'function') {
      if (loading) return;
      loading = true;
      const script = document.createElement('script');
      script.src = 'vendor/liquidGL/liquidGL.js';
      script.onload = () => { loading = false; addLenses(); };
      script.onerror = () => { loading = false; script.remove(); console.warn('Liquid glass unavailable; retaining CSS glass.'); };
      document.head.appendChild(script);
      return;
    }
    if (!headerLens) {
      try {
        headerLens = window.liquidGL({
          target: '[data-liquid-header]',
          content: false,
          snapshot: 'main',
          engine: 'auto',
          resolution: 0.35,
          refraction: 0.008,
          bevelDepth: 0.04,
          bevelWidth: 0.09,
          frost: 4,
          tint: 'rgba(255, 255, 255, 0.94)',
          shadow: false,
          specular: false,
          reveal: 'fade',
          on: { init() { header?.classList.add('has-liquid-glass'); } }
        });
      } catch (error) {
        console.warn('Header liquid glass unavailable; retaining CSS glass.', error);
        headerLens = null;
      }
    }

    if (!heroLens) {
      try {
        heroLens = window.liquidGL({
          target: '[data-liquid-glass]',
          content: false,
          snapshot: '.hero-image-band',
          engine: 'auto',
          resolution: 0.75,
          refraction: 0.012,
          bevelDepth: 0.055,
          bevelWidth: 0.15,
          frost: 1.1,
          tint: 'rgba(255, 255, 255, 0.12)',
          shadow: false,
          specular: false,
          reveal: 'fade',
          on: { init() { document.documentElement.setAttribute('data-glass-engine', 'ready'); } }
        });
      } catch (error) {
        console.warn('Hero liquid glass unavailable; retaining CSS glass.', error);
        heroLens = null;
      }
    }

    // A failed snapshot must not leave an idle renderer behind.
    safetyTimer = setTimeout(() => {
      if (!header?.classList.contains('has-liquid-glass')) {
        headerLens?.destroy?.();
        headerLens = null;
      }
      if (!document.documentElement.hasAttribute('data-glass-engine')) {
        heroLens?.destroy?.();
        heroLens = null;
      }
    }, 6000);
  };

  window.addEventListener('load', () => setTimeout(addLenses, 400), { once: true });
  desktopMotion.addEventListener('change', () => desktopMotion.matches ? addLenses() : removeLenses());
  window.addEventListener('pagehide', removeLenses);
})();
