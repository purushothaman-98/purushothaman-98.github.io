# Purushothaman Manivannan — Research Portfolio

Personal academic website for Purushothaman Manivannan, a computational materials science researcher working on DFT, GW–BSE, electronic structure, excitons, two-dimensional materials, and transparent conductors.

## Website

[purushothaman-98.github.io](https://purushothaman-98.github.io/)

## Structure

- `index.html` — academic research portfolio
- `trends.html` — separate writing page
- `style.css` — portfolio styling
- `penguin-explainer.webp`, `penguin-thumb.webp` — illustration used by the penguin note and writing page
- `sitemap.xml`, `robots.txt`, `404.html` — search-engine files and not-found page

## Deployment

GitHub Pages serves the static site from the `main` branch. No build step or external framework is required.

## Updating the site

Edit the HTML or CSS, preview locally in a browser, and merge changes into `main`. GitHub Pages will publish the updated files automatically.

## Design and placeholders

The main pages (`index`, `research`, `publications`, `contact`, `trends`, `404`) follow a classic academic-homepage
layout: one centred column, a news table, and paper rows with a thumbnail, links and a one-line summary.
They use `academic.css` and `site.js` (dark mode, the interactive DFT–GW–BSE figure,
publication search, topic filters and BibTeX). Essay pages keep their own styles and share the header from `site-header.css`.

Paper pictures in `images/thumb-*.svg` are schematic diagrams of the key physics of each topic (exciton
screening in a monolayer, the transparent-metal window of SrVO₃, and CO₂ reduction on doped graphene).
They are illustrations, not computed structures.

## Markets notebook

`markets.html` draws interactive charts from `markets-data.js`. To refresh the data (Yahoo Finance and the
New York Fed's EFFR), run:

    pip install yfinance pandas
    python tools/update_markets.py

The India snapshot box (GDP, CPI, repo rate) is edited by hand in `markets.html`.

Still to add:

- `images/profile.jpg`: a portrait. Replace the `<div class="portrait" ...>` on the home page with
  `<img class="portrait" src="images/profile.jpg" alt="Purushothaman Manivannan">`
- `cv.pdf`: a CV, then link it from the home page link row and the contact page
- Education (home page) and office location (contact page)
