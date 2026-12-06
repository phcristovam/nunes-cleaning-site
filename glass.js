// Liquid glass in navigation, hero label, and service cards; CSS glass remains the fallback.
(() => {
  const desktopMotion = window.matchMedia('(min-width: 981px) and (prefers-reduced-motion: no-preference)');
  const header = document.querySelector('[data-header]');
  const hero = document.querySelector('.hero-image-band');
  const serviceGrid = document.querySelector('.service-grid');
  let servicesInView = false;
  let serviceLenses = [];
  let heroLens = null;
  let headerLens = null;
  let navLens = null;
  let navHandlersReady = false;
  let loading = false;
  let safetyTimer = null;

  const removeServiceLenses = () => {
    serviceLenses.forEach(lens => lens?.destroy?.());
    serviceLenses = [];
    serviceGrid?.classList.remove('has-liquid-glass');
  };

  const removeLenses = () => {
    clearTimeout(safetyTimer);
    heroLens?.destroy?.();
    headerLens?.destroy?.();
    navLens?.destroy?.();
    removeServiceLenses();
    heroLens = null;
    headerLens = null;
    navLens = null;
    hero?.classList.remove('has-liquid-glass');
    header?.classList.remove('has-liquid-glass');
    document.documentElement.removeAttribute('data-glass-engine');
  };

  const addLenses = () => {
    if (!desktopMotion.matches || (heroLens && headerLens && navLens && (!servicesInView || serviceLenses.length))) return;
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
          on: { init() { hero?.classList.add('has-liquid-glass'); } }
        });
      } catch (error) {
        console.warn('Hero liquid glass unavailable; retaining CSS glass.', error);
        heroLens = null;
      }
    }

    const nav = document.querySelector('.desktop-nav');
    const lensElement = document.querySelector('[data-liquid-nav-lens]');
    if (nav && lensElement && !navHandlersReady) {
      const initializeNavLens = () => {
        if (navLens || typeof window.liquidGL !== 'function') return;
        try {
          navLens = window.liquidGL({
            target: '[data-liquid-nav-lens]',
            content: false,
            snapshot: 'main',
            engine: 'auto',
            resolution: 2.2,
            refraction: 0.026,
            aberration: 1,
            bevelDepth: 0.11,
            bevelWidth: 0.17,
            frost: 0,
            shadow: true,
            specular: true,
            reveal: 'none',
            interaction: 'fluid',
            interactionStrength: 0.62,
            interactionRadius: 0.5,
            interactionViscosity: 0.32,
            magnify: 1.04,
            tint: 'rgba(255, 247, 252, 0.18)',
            on: { init() { nav.classList.add('has-liquid-glass'); } }
          });
        } catch (error) {
          console.warn('Navigation liquid glass unavailable; retaining CSS glass.', error);
          navLens = null;
        }
      };
      const moveLens = (link, animate = true) => {
        if (!link) return;
        const left = link.offsetLeft - 12;
        const width = link.offsetWidth + 24;
        const fromLeft = Number.parseFloat(lensElement.style.left) || left;
        const fromWidth = Number.parseFloat(lensElement.style.width) || width;
        lensElement._navMove?.cancel();
        nav.style.setProperty('--nav-lens-left', `${left}px`);
        nav.style.setProperty('--nav-lens-width', `${width}px`);
        nav.classList.add('has-nav-indicator');
        lensElement.style.left = `${left}px`;
        lensElement.style.width = `${width}px`;
        lensElement.style.opacity = '1';
        initializeNavLens();
        if (animate && fromLeft >= 0 && typeof lensElement.animate === 'function') {
          lensElement._navMove = lensElement.animate(
            [{ left: `${fromLeft}px`, width: `${fromWidth}px` }, { left: `${left}px`, width: `${width}px` }],
            { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' }
          );
        }
      };
      lensElement.style.left = '-1000px';
      lensElement.style.width = '88px';
      lensElement.style.opacity = '0';
      const links = [...nav.querySelectorAll('a')];
      const hideLens = () => {
        nav.classList.remove('has-nav-indicator', 'has-liquid-glass');
        lensElement._navMove?.cancel();
        navLens?.destroy?.();
        navLens = null;
        lensElement.style.left = '-1000px';
        lensElement.style.opacity = '0';
      };
      links.forEach(link => {
        link.addEventListener('pointerenter', () => moveLens(link));
        link.addEventListener('focus', () => moveLens(link));
        link.addEventListener('click', () => moveLens(link));
      });
      nav.addEventListener('pointerleave', hideLens);
      nav.addEventListener('focusout', event => {
        if (!nav.contains(event.relatedTarget)) hideLens();
      });
      navHandlersReady = true;
    }

    if (servicesInView && !serviceLenses.length && serviceGrid) {
      try {
        const lenses = window.liquidGL({
          target: '.service-glass-pane',
          content: false,
          snapshot: '.services-section',
          engine: 'auto',
          resolution: 0.7,
          zIndex: 1,
          refraction: 0.009,
          bevelDepth: 0.045,
          bevelWidth: 0.1,
          frost: 2,
          tint: 'rgba(255, 255, 255, 0.14)',
          shadow: false,
          specular: false,
          reveal: 'fade',
          on: { init() { serviceGrid.classList.add('has-liquid-glass'); } }
        });
        serviceLenses = Array.isArray(lenses) ? lenses : [lenses];
      } catch (error) {
        console.warn('Service-card liquid glass unavailable; retaining CSS glass.', error);
        serviceLenses = [];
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
      if (serviceLenses.length && !serviceGrid?.classList.contains('has-liquid-glass')) {
        removeServiceLenses();
      }
    }, 6000);
  };

  if (serviceGrid && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      servicesInView = entries[0].isIntersecting;
      if (servicesInView) addLenses();
      else removeServiceLenses();
    }, { rootMargin: '350px' });
    observer.observe(serviceGrid);
  } else if (serviceGrid) {
    servicesInView = true;
  }

  window.addEventListener('load', () => setTimeout(addLenses, 400), { once: true });
  desktopMotion.addEventListener('change', () => desktopMotion.matches ? addLenses() : removeLenses());
  window.addEventListener('pagehide', removeLenses);
})();
