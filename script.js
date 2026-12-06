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
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  status.textContent = 'Preview only. This request was not sent. Please do not rely on this form until an email service is connected.';
});

const glassClickTargets = '.button, .circle-button, .menu-toggle';
const triggerGlassClick = (element, x = '50%', y = '50%') => {
  element.style.setProperty('--glass-x', x);
  element.style.setProperty('--glass-y', y);
  element.classList.remove('is-glass-pressed');
  void element.offsetWidth;
  element.classList.add('is-glass-pressed');
  clearTimeout(element._glassClickTimer);
  element._glassClickTimer = setTimeout(() => element.classList.remove('is-glass-pressed'), 520);
};

document.addEventListener('pointerdown', (event) => {
  const target = event.target.closest(glassClickTargets);
  if (!target) return;
  const rect = target.getBoundingClientRect();
  triggerGlassClick(target, `${((event.clientX - rect.left) / rect.width) * 100}%`, `${((event.clientY - rect.top) / rect.height) * 100}%`);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target.closest(glassClickTargets);
  if (target) triggerGlassClick(target);
});
