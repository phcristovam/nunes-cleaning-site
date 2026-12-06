const pageTitle = 'Nunes Cleaning & Painting | Concord, New Hampshire';
document.title = pageTitle;

const results = [
  { before: 'results/01-before.jpg', after: 'results/01-after.jpg', title: 'Bathroom reset', location: 'Deep cleaning · New Hampshire' },
  { before: 'results/02-before.jpg', after: 'results/02-after.jpg', title: 'Bedroom reset', location: 'Recurring cleaning · New Hampshire' },
  { before: 'results/03-before.jpg', after: 'results/03-after.jpg', title: 'Bedroom detail clean', location: 'Home refresh · New Hampshire' },
  { before: 'results/04-before.jpg', after: 'results/04-after.jpg', title: 'Living space refresh', location: 'Deep cleaning · New Hampshire' },
  { before: 'results/05-before.jpg', after: 'results/05-after.jpg', title: 'Kitchen & surfaces', location: 'Recurring cleaning · New Hampshire' },
  { before: 'results/06-before.jpg', after: 'results/06-after.jpg', title: 'A fresh start', location: 'Move-in cleaning · New Hampshire' },
  { before: 'results/07-before.jpg', after: 'results/07-after.jpg', title: 'The finishing details', location: 'Residential clean · New Hampshire' },
  { before: 'results/08-before.jpg', after: 'results/08-after.jpg', title: 'Ready for the week', location: 'Recurring cleaning · New Hampshire' },
  { before: 'results/09-before.jpg', after: 'results/09-after.jpg', title: 'Room to breathe', location: 'Deep cleaning · New Hampshire' },
  { before: 'results/10-before.jpg', after: 'results/10-after.jpg', title: 'Kitchen reset', location: 'Home refresh · New Hampshire' },
  { before: 'results/11-before.jpg', after: 'results/11-after.jpg', title: 'A calmer room', location: 'Residential clean · New Hampshire' },
  { before: 'results/12-before.jpg', after: 'results/12-after.jpg', title: 'Clean from corner to corner', location: 'Deep cleaning · New Hampshire' },
  { before: 'results/13-before.jpg', after: 'results/13-after.jpg', title: 'Small details, big difference', location: 'Home refresh · New Hampshire' },
  { before: 'results/14-before.jpg', after: 'results/14-after.jpg', title: 'Come home to calm', location: 'Recurring cleaning · New Hampshire' }
];

const track = document.querySelector('[data-track]');
const dots = document.querySelector('[data-dots]');
const counter = document.querySelector('[data-counter]');
const caption = document.querySelector('[data-caption]');
const subcaption = document.querySelector('[data-subcaption]');
let current = 0;

function renderCarousel() {
  if (!track) return;
  track.innerHTML = results.map((item, index) => `
    <article class="result-slide" aria-label="Result ${index + 1} of ${results.length}">
      <figure><img src="assets/${item.before}" alt="Before cleaning result ${index + 1}" loading="${index < 2 ? 'eager' : 'lazy'}"><figcaption class="photo-label">Before</figcaption></figure>
      <figure><img src="assets/${item.after}" alt="After cleaning result ${index + 1}" loading="${index < 2 ? 'eager' : 'lazy'}"><figcaption class="photo-label after-label">After</figcaption></figure>
    </article>
  `).join('');
  dots.innerHTML = results.map((_, index) => `<button type="button" aria-label="Go to result ${index + 1}" class="${index === current ? 'active' : ''}" data-dot="${index}"></button>`).join('');
  updateCarousel();
}

function updateCarousel() {
  if (!track) return;
  track.style.transform = `translateX(-${current * 100}%)`;
  const item = results[current];
  counter.textContent = `${String(current + 1).padStart(2, '0')} / ${String(results.length).padStart(2, '0')}`;
  caption.textContent = item.title;
  subcaption.textContent = 'Selected before & after · Scope varies';
  dots.querySelectorAll('button').forEach((dot, index) => dot.classList.toggle('active', index === current));
}

function moveCarousel(direction) {
  current = (current + direction + results.length) % results.length;
  updateCarousel();
}

document.querySelector('[data-prev]')?.addEventListener('click', () => moveCarousel(-1));
document.querySelector('[data-next]')?.addEventListener('click', () => moveCarousel(1));
dots?.addEventListener('click', (event) => {
  const dot = event.target.closest('[data-dot]');
  if (!dot) return;
  current = Number(dot.dataset.dot);
  updateCarousel();
});

let touchStart = 0;
track?.addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0].screenX; }, { passive: true });
track?.addEventListener('touchend', (event) => {
  const delta = event.changedTouches[0].screenX - touchStart;
  if (Math.abs(delta) > 45) moveCarousel(delta < 0 ? 1 : -1);
}, { passive: true });

const carousel = document.querySelector('[data-carousel]');
let carouselTimer;
const startCarousel = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  clearInterval(carouselTimer);
  carouselTimer = setInterval(() => moveCarousel(1), 5600);
};
const pauseCarousel = () => clearInterval(carouselTimer);
carousel?.addEventListener('mouseenter', pauseCarousel);
carousel?.addEventListener('mouseleave', startCarousel);
carousel?.addEventListener('focusin', pauseCarousel);
carousel?.addEventListener('focusout', startCarousel);

renderCarousel();
startCarousel();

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
const turnstileSlot = document.querySelector('[data-turnstile-widget]');
const leadConfig = window.NUNES_LEAD_CONFIG || {};
let turnstileWidgetId = null;
let turnstileToken = '';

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
  if (window.turnstile) {
    renderWidget();
    return;
  }
  const turnstileScript = document.createElement('script');
  turnstileScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  turnstileScript.async = true;
  turnstileScript.defer = true;
  turnstileScript.onload = renderWidget;
  turnstileScript.onerror = () => {
    if (status) status.textContent = 'The security check could not load. Please try again later.';
  };
  document.head.appendChild(turnstileScript);
}

const workerUrl = String(leadConfig.workerUrl || '').replace(/\/$/u, '');
const leadEndpoint = workerUrl ? (workerUrl.endsWith('/submit') ? workerUrl : `${workerUrl}/submit`) : '';
const liveLeadFormEnabled = Boolean(leadEndpoint && leadConfig.turnstileSiteKey);
if (liveLeadFormEnabled) {
  if (formPreviewNote) formPreviewNote.textContent = 'Your request will be sent securely to the Nunes team.';
  if (quoteSubmitButton?.firstChild) quoteSubmitButton.firstChild.textContent = 'Send request ';
  setupTurnstile();
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!status) return;
  if (!liveLeadFormEnabled) {
    status.textContent = 'Preview only. This request was not sent because the secure form service is not connected yet.';
    return;
  }
  if (!turnstileToken) {
    status.textContent = 'Complete the security check before sending your request.';
    return;
  }

  if (quoteSubmitButton) {
    quoteSubmitButton.disabled = true;
    quoteSubmitButton.setAttribute('aria-busy', 'true');
  }
  status.textContent = 'Sending your request…';
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.turnstileToken = turnstileToken;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(leadEndpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.received !== true) {
      status.textContent = response.status === 400
        ? 'The security check or form details could not be verified. Please try again.'
        : 'We could not send your request right now. Please try again later.';
      return;
    }
    form.reset();
    status.textContent = result.emailSent === false
      ? 'Your request was received, but the email notification was delayed. Please contact Nunes if you need a quick response.'
      : 'Thanks. Your request was received, and the Nunes team will follow up soon.';
  } catch {
    status.textContent = 'Connection issue. Your request was not confirmed; please try again.';
  } finally {
    clearTimeout(timeout);
    turnstileToken = '';
    if (window.turnstile && turnstileWidgetId !== null) window.turnstile.reset(turnstileWidgetId);
    if (quoteSubmitButton) {
      quoteSubmitButton.disabled = false;
      quoteSubmitButton.removeAttribute('aria-busy');
    }
  }
});
