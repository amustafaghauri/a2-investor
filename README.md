# The A2 Investor — PSX Thematic Index Studio

A private, 100% local financial modelling and video-graphic production studio for
**The A2 Investor**, an educational YouTube series tracking custom thematic indexes on the
Pakistan Stock Exchange (PSX).

Build a thematic basket on a 70/30 scoring rubric, freeze its launch weights, log weekly
closes against a normalized benchmark, and export broadcast-ready PNG graphics for YouTube
videos and Shorts — all without a single network call.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Recharts · html-to-image · Vitest

---

## Quick start

**Live:** https://amustafaghauri.github.io/a2-investor/

```bash
npm install
npm run dev        # http://localhost:5173 (auto-increments if that port is taken)
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the studio with hot reload |
| `npm run build` | Typecheck + production build into `dist/` |
| `npm run deploy` | Build and publish `dist/` to the `gh-pages` branch (GitHub Pages) |
| `npm run preview` | Serve the production build |
| `npm run test` | Run the math + persistence test suite (44 tests) |
| `npm run typecheck` | TypeScript only (`tsc -b`) |
| `npm run lint` | oxlint |

### Deploying changes

`npm run deploy` is all you need: it runs the full typecheck + test + build gate,
then publishes the output to the `gh-pages` branch from a scratch clone, so
`main` stays source-only and `gh-pages` stays build-output-only. GitHub Pages
serves the branch at the URL above — no token scopes beyond ordinary push
access are required.

`base` is set to `./` in `vite.config.ts`, so the same build runs from a root
domain, a project subpath like GitHub Pages, or straight off the filesystem.

### Where your data lives

The deployed app stores nothing on GitHub. Every index, score and weekly close
is written to **your browser's** `localStorage` under `a2_investor_studio_v1`,
which means each device keeps its own copy. Use **Export JSON** on one device
and **Import JSON** on another to move a studio between them.

The studio seeds itself on first load with **The Fauji Index (Pilot v1.0)** — 5 PSX
constituents and 4 logged weekly closes — so every chart, table and export card renders
immediately.

---

## Privacy architecture

Everything lives in browser `localStorage` under the versioned key **`a2_investor_studio_v1`**.

- No backend, no API calls, no telemetry, no fonts fetched from a CDN (Inter and JetBrains
  Mono are bundled locally via Fontsource).
- **Export JSON** writes the entire studio to `a2-investor-backup-YYYY-MM-DD.json`.
- **Import JSON** validates and hydrates any backup through a hardening layer, so a
  hand-edited or truncated file can never crash the app.
- **Reset Demo Data** restores the pre-loaded dataset (with a confirmation step).

---

## The math engine (`src/utils/indexMath.ts`)

Pure, side-effect-free TypeScript, unit-tested to precision in `src/utils/indexMath.test.ts`.

**70/30 hybrid scoring rubric (100 points max)**

| Category | Range | Category | Range |
| --- | --- | --- | --- |
| YoY EPS Growth | 0–25 | Thematic Metric 1 | 0–15 |
| Return on Equity | 0–25 | Thematic Metric 2 | 0–15 |
| Trailing 12M Div Yield | 0–20 | **Total** | **0–100** |

**Weights & the concentration cap**

```
W_i,raw = S_i / Σ S_j
```

When the single-stock cap is enabled (25% default under 10 names, 15% at 10+, adjustable),
the engine repeatedly clamps every constituent above the cap and redistributes the excess
across the remaining names in proportion to their scores until nobody exceeds it. The result
is the water-filling solution `W_i = min(cap, k·S_i)`, with `Σ W = 1.000000` exactly.
A cap below `1/n` is mathematically impossible: the engine raises it to `1/n`, weights the
basket equally and says so in the UI.

**Weekly close total-return engine**

```
R_i,t  = ( (P_i,t × Adj_i,t) + D_i,t ) / P_i,0 − 1          constituent total return
Index_t = 1000 × Σ W_i,0 × (1 + R_i,t)                        custom index level
NormBench_t = 1000 × ( B_t / B_0 )                            normalized benchmark
Alpha_t = (Index_t − 1000)/1000 − (NormBench_t − 1000)/1000   cumulative net alpha
```

**Single-week attribution (for weekly shorts)**

```
V_i,t−1 = W_i,0 × (1 + R_i,t−1)         start-of-week effective value
w_i,t−1 = V_i,t−1 / Σ V_j,t−1           start-of-week effective weight
r_i,t   = ( (P_i,t × Adj_i,t) + ΔD_i,t ) / (P_i,t−1 × Adj_i,t−1) − 1
Contrib_i,t = w_i,t−1 × r_i,t           → basis points, top driver / biggest drag
```

Because dividends are carried in the basket as cash (per the `R_i,t` definition above), the
contributions reconcile against the index's weekly change down to the basis point via an
explicit **dividend cash effect** line — shown in the Weekly Attribution panel whenever it
exceeds 0.5 bps.

---

## The four workspaces

1. **Dashboard & Performance Analytics** — index / benchmark / net-alpha KPI cards, the
   custom-vs-benchmark Recharts comparison (mint gradient line vs. dashed slate benchmark,
   both anchored at 1,000.00 on Week 0), a sortable constituent breakdown, a multi-index
   leaderboard, and the weekly attribution panel.
2. **Index Builder & 70/30 Weighting Engine** — index configuration, a dynamic constituent
   scoring matrix with live 70/30 progress bars, raw-vs-capped weight columns, the
   concentration cap control, and **Lock & Launch** (freezes every W₀ and P₀) plus
   **Unlock / Clone as v1.1** for semi-annual rebalancing.
3. **Weekly Close Logger** — auto-incremented week form with previous closes shown for
   reference, cumulative dividends and adjustment factors carried forward, a live preview of
   the new index value and weekly % change *before* saving, and a historical accordion to
   inspect, edit or delete any week.
4. **YouTube Creator Studio** — 1-Click PNG graphics at 16:9 (`1280×720`, exported at
   2560×1440) and 9:16 Shorts (`1080×1920`, exported at 2160×3840), with a week selector and
   toggles for the benchmark line, winner/loser callouts and a custom episode headline. The
   card's chart is hand-drawn static SVG so `html-to-image` captures every line and label
   cleanly.

---

## Project structure

```
src/
├─ types.ts                  Domain model (constituents, snapshots, indexes)
├─ data/demoData.ts          The pre-loaded Fauji Index (Pilot v1.0) dataset
├─ state/StudioContext.tsx   Reducer + persistence (single source of truth)
├─ utils/
│  ├─ indexMath.ts           Pure math engine — scoring, weights, returns, attribution
│  ├─ indexMath.test.ts      26 tests pinning every formula
│  ├─ derive.ts              Selectors: series, rows, attribution, leaderboard, preview
│  ├─ derive.test.ts         11 tests pinning the derived layer
│  ├─ storage.ts             localStorage + JSON import/export with hydration hardening
│  ├─ storage.test.ts        7 tests incl. the export→import round-trip
│  └─ format.ts              Tabular number / date formatting
└─ components/
   ├─ layout/                Sidebar, status header, geometric brand mark
   ├─ ui/                    Buttons, inputs, panels, modals, badges
   ├─ dashboard/             KPI cards, chart, tables, leaderboard, attribution
   ├─ builder/               Config form, scoring matrix, cap + lock controls
   ├─ logger/                Weekly close form, snapshot editor & accordion
   └─ studio/                Static SVG chart, graphic cards, PNG export
```

All derived numbers come from `src/utils/derive.ts`, which computes everything from the raw
`constituents + snapshots` — nothing derived is ever stored, so editing or deleting a past
week recalculates the whole studio automatically.

---

## Note on data integrity

Weights are frozen at **Lock & Launch** so a historical record stays reproducible: the
dashboard, charts and exported graphics all use the frozen `W₀` values, while the builder
shows raw and capped weights side by side for the live basket. Weekly closes can always be
logged, edited and deleted — only scoring and launch prices are locked.