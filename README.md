# Nunes Cleaning & Painting

Static institutional website for Nunes Cleaning and Painting LLC, based in Concord, New Hampshire.

## Local preview

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`.

## Deployment

This site is static and is published through GitHub Pages. A Cloudflare Worker + D1 + Resend endpoint is prepared under `cloudflare/worker/`; it is not deployed or configured yet. Until the D1 database, Turnstile, Resend sender, and client recipient email are configured and tested, the quote form remains preview-only and does not send requests.

## Page structure

Hero, services (four photo cards), who we are, cleaning scope, painting, recent projects (before and after gallery with lightbox), how it works, FAQs, and the quote form. Service card photos live in `assets/services/`; project photos live in `assets/results/` as `NN-before.jpg` / `NN-after.jpg` pairs and are listed in `script.js` (`results`). To add a project, drop a new pair in `assets/results/` and add one line to that list.

## Glass treatment

Glassmorphism in the header is CSS with a legible fallback. On desktop with motion enabled, the top navigation uses the vendored liquidGL v3.0.0 source (commit `88f681a`, MIT license in `vendor/liquidGL/LICENSE`) for restrained refraction. The library is lazy-loaded. Mobile and reduced-motion visitors use CSS glass. No demonstration assets from liquidGL are included.
