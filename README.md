# TNEA 2026 · Round 1 Vacancy Explorer (React + Vite)

A proper React project (JSX modules, Vite build) for browsing the TNEA 2026
"General Academic Vacancy Position After Round 1 Counselling" data, with:

- Multi-select filters for **course**, **location/district**, and **college**
- A dedicated live **college name** text filter
- Single-select **community** toggle (OC / BC / BCM / MBC / SC / SCA / ST) with
  a minimum-seats threshold
- Sortable, paginated results table

## Project structure
```
src/
  App.jsx                  # main app + filtering/sorting logic
  main.jsx                 # React entry point
  data.json                # extracted TNEA dataset (422 colleges, 3468 rows)
  styles.css                # all styling
  components/
    MultiSelect.jsx         # searchable checkbox multi-select
    SeatPill.jsx             # seat-count badge
  hooks/
    useDebounced.js          # debounce hook for search inputs
index.html                  # Vite HTML entry
vite.config.js
package.json
vercel.json
```

## Run locally
```bash
npm install
npm run dev
```
Opens at http://localhost:5173

## Build for production
```bash
npm run build     # outputs to dist/
npm run preview   # preview the production build locally
```

## Deploy to Vercel

### Option A — Vercel CLI
```bash
npm install -g vercel
vercel          # preview deploy
vercel --prod   # production deploy
```
`vercel.json` already tells Vercel to run `npm run build` and serve `dist/`,
so no extra configuration is needed.

### Option B — GitHub + Vercel dashboard
```bash
git init
git add .
git commit -m "TNEA 2026 vacancy explorer"
git branch -M main
git remote add origin <your-empty-github-repo-url>
git push -u origin main
```
Then in the Vercel dashboard: **New Project → Import** your repo. Vercel
auto-detects Vite; framework preset **Vite**, build command `npm run build`,
output directory `dist`. Every push to `main` auto-deploys from then on.

## Updating the data
Regenerate `src/data.json` from a new PDF/round (shape: `{ colleges: { code:
{ name, district } }, rows: [{ c, bc, b, OC, BC, BCM, MBC, SC, SCA, ST }] }`)
and drop it in — no other code changes needed.
