# Nunes Cleaning & Painting

Static institutional website for Nunes Cleaning and Painting LLC, based in Concord, New Hampshire.

## Local preview

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`.

## Deployment

This site is static and is published through GitHub Pages. The quote form is currently a visual preview and needs a real email endpoint before production lead collection.

## Glass treatment

Glassmorphism in the header and cards is CSS with a legible fallback. On desktop with motion enabled, the top navigation and hero label use the vendored [liquidGL](https://github.com/naughtyduk/liquidGL) v3.0.0 source (commit `88f681a`, MIT license in `vendor/liquidGL/LICENSE`) for restrained refraction. The library is lazy-loaded; mobile and reduced-motion visitors use CSS glass. No demonstration assets from liquidGL are included.
