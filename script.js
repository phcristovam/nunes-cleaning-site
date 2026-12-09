// Analytics events for Google Tag Manager (dataLayer). No personal data is sent.
window.dataLayer = window.dataLayer || [];
const track = (event, params = {}) => window.dataLayer.push({ event, ...params });
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  const href = link.getAttribute('href') || '';
  const where = link.closest('section, footer, header')?.id || link.closest('footer') && 'footer' || 'page';
  if (href.startsWith('tel:')) track('contact_call_click', { link_location: where });
  else if (href.startsWith('sms:')) track('contact_text_click', { link_location: where });
  else if (href.includes('g.page/') && href.endsWith('/review')) track('review_link_click', { link_location: where });
  else if (href.endsWith('#quote')) track('quote_cta_click', { link_location: where, link_text: link.textContent.trim().slice(0, 60) });
});

const results = [
  { id: '04', title: 'Living room' },
  { id: '03', title: 'Shower stall' },
  { id: '05', title: 'Kitchen counters and range' },
  { id: '08', title: 'Bedroom' },
  { id: '07', title: 'Oven interior' },
  { id: '10', title: 'Full bathroom' },
  { id: '12', title: 'Dining room' },
  { id: '01', title: 'Bathtub' },
  { id: '09', title: 'Bedroom and workspace' },
  { id: '11', title: 'Microwave' },
  { id: '13', title: 'Guest bedroom' },
  { id: '02', title: 'Toilet and floor' },
  { id: '14', title: 'Refrigerator' },
  { id: '06', title: 'Tub surround' }
];
const photo = (id, side) => `assets/results/${id}-${side}.jpg?v=4`;

// Recent projects: endless, slowly drifting strip of "after" photos (real client work).
// Each photo opens a before/after lightbox. The strip is drawn twice so it can loop seamlessly.
const projectsGrid = document.querySelector('[data-projects]');
const slider = document.querySelector('[data-slider]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function slideMarkup(item, index, clone) {
  const hidden = clone ? ' aria-hidden="true" tabindex="-1"' : '';
  const label = clone ? '' : ` aria-label="${item.title}: view before and after"`;
  return `
    <button type="button" class="project-slide" data-project="${index}"${hidden}${label}>
      <span class="project-slide-media"><img src="${photo(item.id, 'after')}" alt="${clone ? '' : `After cleaning: ${item.title}`}" loading="${index < 4 && !clone ? 'eager' : 'lazy'}" width="1200" height="850" draggable="false"></span>
      <span class="project-slide-caption"><strong>${item.title}</strong><small>Before &amp; after <span aria-hidden="true">↗</span></small></span>
    </button>`;
}

function renderProjects() {
  if (!projectsGrid) return;
  projectsGrid.innerHTML = results.map((item, i) => slideMarkup(item, i, false)).join('')
    + results.map((item, i) => slideMarkup(item, i, true)).join('');
}

// Endless, slowly drifting strip. `track` holds two identical sets of `count` items so the
// loop is seamless; it never jumps back to the start. Eases to a stop on hover, keyboard
// focus, or while `isPaused()` is true; arrows nudge one item; drag/swipe and trackpad work.
function createDrift({ track, viewport, count, prev, next, speed, isPaused = () => false }) {
  if (!track || !viewport) return { start() {}, release() {} };
  const s = { offset: 0, speed: 0, visible: false, hovered: false, focused: false, dragging: false, nudge: null, last: 0 };
  const setWidth = () => {
    const items = track.children;
    return items.length >= count * 2 ? items[count].offsetLeft - items[0].offsetLeft : 0;
  };
  const wrap = value => { const w = setWidth(); return w ? ((value % w) + w) % w : value; };
  const step = () => {
    const first = track.children[0];
    return first ? first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '16') : 0;
  };
  const paint = () => { track.style.transform = `translate3d(${-s.offset}px, 0, 0)`; };
  function frame(now) {
    const dt = Math.min(0.05, (now - (s.last || now)) / 1000);
    s.last = now;
    if (s.nudge) {
      const t = Math.min(1, (now - s.nudge.start) / s.nudge.duration);
      s.offset = s.nudge.from + (s.nudge.to - s.nudge.from) * (1 - Math.pow(1 - t, 3));
      if (t >= 1) { s.offset = wrap(s.offset); s.nudge = null; }
    } else if (!s.dragging) {
      const paused = reduceMotion.matches || !s.visible || s.hovered || s.focused || document.hidden || isPaused();
      const target = paused ? 0 : speed();
      s.speed += (target - s.speed) * Math.min(1, dt * 2.5);
      if (Math.abs(s.speed) < 0.05 && target === 0) s.speed = 0;
      s.offset = wrap(s.offset + s.speed * dt);
    }
    paint();
    requestAnimationFrame(frame);
  }
  function nudge(direction) {
    const from = s.nudge ? s.nudge.to : s.offset;
    s.nudge = { from, to: from + direction * step(), start: performance.now(), duration: reduceMotion.matches ? 1 : 650 };
  }
  prev?.addEventListener('click', () => nudge(-1));
  next?.addEventListener('click', () => nudge(1));

  let startX = 0;
  let startOffset = 0;
  let moved = false;
  track.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    s.dragging = true; s.nudge = null; moved = false;
    startX = event.clientX; startOffset = s.offset;
  });
  window.addEventListener('pointermove', event => {
    if (!s.dragging) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 6 && !moved) { moved = true; track.setPointerCapture?.(event.pointerId); track.classList.add('is-dragging'); }
    if (moved) s.offset = wrap(startOffset - dx);
  });
  const endDrag = () => { if (!s.dragging) return; s.dragging = false; track.classList.remove('is-dragging'); };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('click', event => { if (moved) { event.stopPropagation(); event.preventDefault(); moved = false; } }, true);
  track.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault(); s.nudge = null; s.offset = wrap(s.offset + event.deltaX);
  }, { passive: false });

  viewport.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') s.hovered = true; });
  viewport.addEventListener('pointerleave', () => { s.hovered = false; });
  track.addEventListener('focusin', event => {
    const item = [...track.children].find(child => child.contains(event.target));
    if (!item || !event.target.matches(':focus-visible')) return;   // mouse clicks do not pause
    s.focused = true;
    viewport.scrollLeft = 0;
    const box = item.getBoundingClientRect();
    const view = viewport.getBoundingClientRect();
    if (box.left < view.left || box.right > view.right) {
      s.nudge = null;
      s.offset = wrap(s.offset + box.left - view.left - parseFloat(getComputedStyle(track).paddingLeft || '0'));
    }
  });
  track.addEventListener('focusout', event => { if (!track.contains(event.relatedTarget)) s.focused = false; });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); nudge(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); nudge(-1); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { s.visible = entries[0].isIntersecting; }, { threshold: 0.1 }).observe(viewport);
  } else s.visible = true;
  return {
    start() { requestAnimationFrame(frame); },
    // A dialog hands focus back to the item on close; that should not keep the strip paused.
    release() { setTimeout(() => { s.focused = false; }, 0); },
  };
}

const projectsDrift = createDrift({
  track: projectsGrid,
  viewport: slider,
  count: results.length,
  prev: document.querySelector('[data-slider-prev]'),
  next: document.querySelector('[data-slider-next]'),
  speed: () => (window.innerWidth < 641 ? 22 : 30),
  isPaused: () => Boolean(lightbox?.open),
});
function startDrift() { projectsDrift.start(); }

const lightbox = document.querySelector('[data-lightbox]');
const lbBefore = lightbox?.querySelector('[data-lightbox-before]');
const lbAfter = lightbox?.querySelector('[data-lightbox-after]');
const lbTitle = lightbox?.querySelector('[data-lightbox-title]');
const lbCount = lightbox?.querySelector('[data-lightbox-count]');
let lbIndex = 0;

function showProject(index) {
  if (!lightbox) return;
  lbIndex = (index + results.length) % results.length;
  const item = results[lbIndex];
  lbBefore.src = photo(item.id, 'before');
  lbBefore.alt = `Before cleaning: ${item.title}`;
  lbAfter.src = photo(item.id, 'after');
  lbAfter.alt = `After cleaning: ${item.title}`;
  lbTitle.textContent = item.title;
  lbCount.textContent = `Project ${lbIndex + 1} of ${results.length}. Scope varies by home.`;
}

function openLightbox(index) {
  if (!lightbox || typeof lightbox.showModal !== 'function') return;
  showProject(index);
  lightbox.showModal();
  document.body.classList.add('lightbox-open');
}

projectsGrid?.addEventListener('click', event => {
  const tile = event.target.closest('[data-project]');
  if (tile) openLightbox(Number(tile.dataset.project));
});
lightbox?.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => showProject(lbIndex - 1));
lightbox?.querySelector('[data-lightbox-next]')?.addEventListener('click', () => showProject(lbIndex + 1));
lightbox?.querySelector('[data-lightbox-close]')?.addEventListener('click', () => lightbox.close());
lightbox?.addEventListener('close', () => {
  document.body.classList.remove('lightbox-open');
  projectsDrift.release();
});
lightbox?.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
lightbox?.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') showProject(lbIndex + 1);
  if (event.key === 'ArrowLeft') showProject(lbIndex - 1);
});
let lbTouch = 0;
lightbox?.addEventListener('touchstart', event => { lbTouch = event.changedTouches[0].screenX; }, { passive: true });
lightbox?.addEventListener('touchend', event => {
  const delta = event.changedTouches[0].screenX - lbTouch;
  if (Math.abs(delta) > 45) showProject(lbIndex + (delta < 0 ? 1 : -1));
}, { passive: true });

renderProjects();
startDrift();

// Painting work: vertical photos in a scroll-snap row; each opens a single-photo viewer.
const paintingPhotos = [
  { src: 'assets/painting/01.jpg', title: 'House exterior', tag: 'Exterior', alt: 'House exterior with dark siding and freshly painted white trim' },
  { src: 'assets/painting/02.jpg', title: 'Dining room', tag: 'Interior', alt: 'Long dining room with freshly painted light walls' },
  { src: 'assets/painting/03.jpg', title: 'Accent wall', tag: 'Interior', alt: 'Room with a bright yellow painted accent wall' },
  { src: 'assets/painting/04.jpg', title: 'Open commercial space', tag: 'Commercial', alt: 'Large open commercial space with freshly painted walls and columns' },
  { src: 'assets/painting/05.jpg', title: 'Office hallway', tag: 'Commercial', alt: 'Long office hallway with freshly painted gray walls' },
  { src: 'assets/painting/06.jpg', title: 'Laundry room, before', tag: 'Before', alt: 'Laundry room stripped to the studs before the work began' },
  { src: 'assets/painting/07.jpg', title: 'Laundry room, in progress', tag: 'In progress', alt: 'Laundry room with new drywall, before painting' },
  { src: 'assets/painting/08.jpg', title: 'Laundry room, after', tag: 'After', alt: 'Finished laundry room with lavender walls and white trim' },
  { src: 'assets/painting/09.jpg', title: 'Laundry room, finished', tag: 'After', alt: 'Finished laundry room with lavender walls, sink and washer and dryer' }
];
const paintTrack = document.querySelector('[data-paint-track]');
// Second copy of the cards for the seamless loop; clones are hidden from assistive tech.
if (paintTrack) {
  [...paintTrack.children].forEach(item => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('button').forEach(button => { button.tabIndex = -1; button.removeAttribute('aria-label'); });
    clone.querySelectorAll('img').forEach(img => { img.alt = ''; img.loading = 'lazy'; });
    paintTrack.appendChild(clone);
  });
  paintTrack.querySelectorAll('img').forEach(img => { img.draggable = false; });
}
const paintDrift = createDrift({
  track: paintTrack,
  viewport: document.querySelector('[data-paint-viewport]'),
  count: paintingPhotos.length,
  prev: document.querySelector('[data-paint-prev]'),
  next: document.querySelector('[data-paint-next]'),
  speed: () => (window.innerWidth < 641 ? 20 : 26),
  isPaused: () => Boolean(document.querySelector('[data-photo-viewer]')?.open),
});
paintDrift.start();

const viewer = document.querySelector('[data-photo-viewer]');
const viewerImg = viewer?.querySelector('[data-viewer-img]');
const viewerTitle = viewer?.querySelector('[data-viewer-title]');
const viewerCount = viewer?.querySelector('[data-viewer-count]');
const viewerTag = viewer?.querySelector('[data-viewer-tag]');
let viewerIndex = 0;
function showPaint(index) {
  if (!viewer) return;
  viewerIndex = (index + paintingPhotos.length) % paintingPhotos.length;
  const item = paintingPhotos[viewerIndex];
  viewerImg.src = item.src;
  viewerImg.alt = item.alt;
  viewerTitle.textContent = item.title;
  viewerTag.textContent = item.tag;
  viewerCount.textContent = `Painting photo ${viewerIndex + 1} of ${paintingPhotos.length}`;
}
paintTrack?.addEventListener('click', event => {
  const card = event.target.closest('[data-paint]');
  if (!card || !viewer || typeof viewer.showModal !== 'function') return;
  showPaint(Number(card.dataset.paint));
  viewer.showModal();
  document.body.classList.add('lightbox-open');
});
viewer?.querySelector('[data-viewer-prev]')?.addEventListener('click', () => showPaint(viewerIndex - 1));
viewer?.querySelector('[data-viewer-next]')?.addEventListener('click', () => showPaint(viewerIndex + 1));
viewer?.querySelector('[data-viewer-close]')?.addEventListener('click', () => viewer.close());
viewer?.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
viewer?.addEventListener('close', () => {
  document.body.classList.remove('lightbox-open');
  paintTrack?.querySelectorAll('[data-paint]')[viewerIndex]?.focus({ preventScroll: true });
  paintDrift.release();
});
viewer?.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') showPaint(viewerIndex + 1);
  if (event.key === 'ArrowLeft') showPaint(viewerIndex - 1);
});
let viewerTouch = 0;
viewer?.addEventListener('touchstart', event => { viewerTouch = event.changedTouches[0].screenX; }, { passive: true });
viewer?.addEventListener('touchend', event => {
  const delta = event.changedTouches[0].screenX - viewerTouch;
  if (Math.abs(delta) > 45) showPaint(viewerIndex + (delta < 0 ? 1 : -1));
}, { passive: true });

// Service links can preselect the matching option in the quote form.
const serviceSelect = document.querySelector('[data-service-select]');
document.querySelectorAll('[data-service-pick]').forEach(link => link.addEventListener('click', () => {
  if (serviceSelect) serviceSelect.value = link.dataset.servicePick;
}));

const heroSlides = [...document.querySelectorAll('[data-hero-slide]')];
let heroIndex = 0;
let heroTimer;
const rotateHero = () => {
  if (heroSlides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  heroSlides[heroIndex].classList.remove('is-active');
  heroIndex = (heroIndex + 1) % heroSlides.length;
  heroSlides[heroIndex].classList.add('is-active');
};
if (heroSlides.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  heroTimer = setInterval(rotateHero, 6800);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInterval(heroTimer);
    else heroTimer = setInterval(rotateHero, 6800);
  });
}

const header = document.querySelector('[data-header]');
const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 12);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const menuToggle = document.querySelector('[data-menu-toggle]');
const mobileMenu = document.querySelector('[data-mobile-menu]');
menuToggle?.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.classList.toggle('menu-open', open);
});
mobileMenu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  mobileMenu.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Open menu');
  document.body.classList.remove('menu-open');
}));

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => observer.observe(element));

const form = document.querySelector('[data-quote-form]');
const status = document.querySelector('[data-form-status]');
const formPreviewNote = document.querySelector('[data-form-preview-note]');
const quoteSubmitButton = document.querySelector('[data-quote-submit]');
const quoteSuccess = document.querySelector('[data-quote-success]');
const turnstileSlot = document.querySelector('[data-turnstile-widget]');
const leadConfig = window.NUNES_LEAD_CONFIG || {};
const pageOpenedAt = Date.now();
let turnstileWidgetId = null;
let turnstileToken = '';

// Primary path: Google Apps Script web app (leads go to a Google Sheet + email alert).
// Fallback path kept for later: Cloudflare Worker + Turnstile (see cloudflare/worker/README.md).
const appsScriptUrl = String(leadConfig.appsScriptUrl || '').trim();
const workerUrl = String(leadConfig.workerUrl || '').replace(/\/$/u, '');
const workerEndpoint = workerUrl ? (workerUrl.endsWith('/submit') ? workerUrl : `${workerUrl}/submit`) : '';
const useWorker = !appsScriptUrl && Boolean(workerEndpoint && leadConfig.turnstileSiteKey);
const liveLeadFormEnabled = Boolean(appsScriptUrl) || useWorker;

function setupTurnstile() {
  if (!turnstileSlot || !leadConfig.turnstileSiteKey) return;
  turnstileSlot.hidden = false;
  const renderWidget = () => {
    if (!window.turnstile || turnstileWidgetId !== null) return;
    turnstileWidgetId = window.turnstile.render(turnstileSlot, {
      sitekey: leadConfig.turnstileSiteKey,
      callback: token => { turnstileToken = token; },
      'expired-callback': () => { turnstileToken = ''; },
      'error-callback': () => { turnstileToken = ''; },
    });
  };
  if (window.turnstile) { renderWidget(); return; }
  const turnstileScript = document.createElement('script');
  turnstileScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  turnstileScript.async = true;
  turnstileScript.defer = true;
  turnstileScript.onload = renderWidget;
  turnstileScript.onerror = () => { if (status) status.textContent = 'The security check could not load. Please try again later.'; };
  document.head.appendChild(turnstileScript);
}

if (liveLeadFormEnabled) {
  if (formPreviewNote) formPreviewNote.hidden = true;
  if (quoteSubmitButton?.firstChild) quoteSubmitButton.firstChild.textContent = 'Send request ';
  if (useWorker) setupTurnstile();
}

async function postLead(payload, signal) {
  if (appsScriptUrl) {
    // text/plain keeps this a "simple" request, so no CORS preflight is needed.
    const response = await fetch(appsScriptUrl, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal });
    const result = await response.json().catch(() => ({}));
    return { ok: response.ok && result.received === true, invalid: result.error === 'invalid_lead', result };
  }
  const response = await fetch(workerEndpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...payload, turnstileToken }), signal });
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok && result.received === true, invalid: response.status === 400, result };
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!status) return;
  if (!liveLeadFormEnabled) {
    status.textContent = 'Preview only. This request was not sent because the secure form service is not connected yet.';
    return;
  }
  if (useWorker && !turnstileToken) {
    status.textContent = 'Complete the security check before sending your request.';
    return;
  }

  if (quoteSubmitButton) {
    quoteSubmitButton.disabled = true;
    quoteSubmitButton.setAttribute('aria-busy', 'true');
  }
  status.textContent = 'Sending your request…';
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.elapsedMs = Date.now() - pageOpenedAt;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const sent = await postLead(payload, controller.signal);
    if (!sent.ok) {
      status.textContent = sent.invalid
        ? 'Please check your name, email and service, then try again.'
        : 'We could not send your request right now. Please try again, or call or text us below.';
      return;
    }
    track('generate_lead', { service: String(payload.service || ''), form_id: 'quote_form' });
    form.reset();
    status.textContent = '';
    if (quoteSuccess) {
      form.hidden = true;
      quoteSuccess.hidden = false;
      quoteSuccess.focus();
    } else {
      status.textContent = 'Thanks. Your request was received, and the Nunes team will follow up soon.';
    }
  } catch {
    status.textContent = 'Connection issue. Your request was not confirmed; please try again, or call or text us below.';
  } finally {
    clearTimeout(timeout);
    if (useWorker) {
      turnstileToken = '';
      if (window.turnstile && turnstileWidgetId !== null) window.turnstile.reset(turnstileWidgetId);
    }
    if (quoteSubmitButton) {
      quoteSubmitButton.disabled = false;
      quoteSubmitButton.removeAttribute('aria-busy');
    }
  }
});

document.querySelector('[data-quote-again]')?.addEventListener('click', () => {
  if (!form || !quoteSuccess) return;
  quoteSuccess.hidden = true;
  form.hidden = false;
  form.querySelector('input')?.focus();
});
