# Tempe Weekend Dashboard

A static dashboard of things happening in and around Tempe, Arizona for the
upcoming weekend (Fri–Sun): events grouped by day, a weather strip, filters
(day, category, free-only, Tempe-only), and bookmarked picks saved in your
browser's `localStorage`.

No build step and no dependencies — just HTML, CSS, and vanilla JS.

## Files

- `index.html` — page shell
- `styles.css` — styling
- `app.js` — rendering, filters, picks, live weather fetch
- `data.js` — **the weekly data file**: weekend dates, seeded weather
  fallback, and the events list
- `vercel.json` — Vercel config (clean URLs + basic security headers)

## Updating weekly

Edit `data.js` only:

1. Set `weekendStart` and `days` to the new Fri–Sun dates (`YYYY-MM-DD`).
2. Replace `events` with the new weekend's events. Each event:
   `date`, `startTime`, `title`, `venue`, `city`, `category`, `price`
   (`null` if the listing doesn't state one, `"Free"` if free), `blurb`,
   and `sourceUrl` linking to the original listing.
3. Update `weatherFallback` with a seeded forecast for those dates. It's
   shown first and used if the live fetch fails.

Weather is fetched live in the browser from the
[Open-Meteo API](https://open-meteo.com/) for Tempe (lat 33.4255,
lon -111.94) — no API key needed. Note Open-Meteo's free forecast covers
roughly the next 16 days, so dates further out fall back to the seeded
forecast in `data.js`.

Commit and push; Vercel redeploys automatically.

## Run locally

Any static server works, e.g.:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly as a file also works.)

## Deploy on Vercel

Option A — Git integration (recommended):

1. Push this repo to GitHub.
2. In [Vercel](https://vercel.com/new), import the GitHub repo.
3. Framework preset: **Other**. No build command, no output directory
   override — it's a static site served from the repo root.
4. Deploy. Every push to the production branch redeploys.

Option B — Vercel CLI:

```sh
npm i -g vercel
vercel        # preview deploy
vercel --prod # production deploy
```
