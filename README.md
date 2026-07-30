# Sales Ledger — a Sales KPI Dashboard

A single-page sales KPI dashboard styled as a physical trading ledger: stamped
KPI cards, a scrolling transaction "ticker tape," and a headline sentence that
**rewrites itself** based on whatever date range or filters you apply. No
backend, no build step — open `index.html` and it works, or host it free on
GitHub Pages in two minutes.

> Built for a fictional outdoor-gear wholesaler, **Meridian Trade Co.**, using
> ~1,150 synthetic transactions across 2024–2025 so every chart has two years
> of seasonal, trending data to react to.

## What makes this different from a typical dashboard template

Most "sales dashboard" tutorials are four static stat cards and a chart that
never changes. This one is built so **every number on the page is computed
live** from the underlying transaction data and the filters you're currently
using — nothing is hardcoded:

- **Auto-generated insight sentence** — a plain-English paragraph ("*Revenue
  grew +8.4% vs. the prior period. West is the leading region...*") that is
  written fresh from the filtered data every time you change a filter, not a
  static caption.
- **Live ticker tape** — a marquee of the most recent transactions in view,
  styled like adding-machine paper tape, colour-coded by deal size.
- **True period-over-period growth** — every "+X%" badge compares the current
  filtered range against an automatically calculated prior period of equal
  length (not a fake/random number).
- **One-click CSV export** of exactly the rows currently in view.
- **Ledger table** of the top transactions, styled with tabular figures for
  easy scanning.

## Features

| Area | Details |
|---|---|
| KPIs | Total Revenue, Orders, Average Order Value, Units Sold — each with a period-over-period delta |
| Filters | Date range, Region, Category — combine any of them |
| Charts | Revenue trend (line), Revenue by category (bar), Revenue by region (donut), Top 6 products (horizontal bar) |
| Table | Top 15 transactions in the current filter, sorted by revenue |
| Export | Download the filtered dataset as CSV |
| Design | Ink/brass "ledger" theme — Fraunces for display type, Inter for body copy, IBM Plex Mono for all figures |

## Tech stack

Plain HTML, CSS and JavaScript — **no framework, no npm install, no build
step**. Charts are drawn with [Chart.js](https://www.chartjs.org/) loaded
from a CDN. This keeps the project easy to read for an internship submission
and trivial to host anywhere that serves static files.

```
sales-kpi-dashboard/
├── index.html     # markup + layout
├── style.css      # the "ledger" visual theme
├── data.js        # generates the synthetic sales dataset (seeded, so it's reproducible)
├── script.js       # filtering, KPI math, chart rendering, insight text, CSV export
└── README.md
```

## Run it locally

No installation needed. Any static file server works, e.g.:

```bash
git clone https://github.com/<your-username>/sales-kpi-dashboard.git
cd sales-kpi-dashboard
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly by double-clicking also works in most
browsers, since there's no server-side code.)

## Host it on GitHub Pages (free)

1. Create a new GitHub repository and push this folder's contents to it:
   ```bash
   git init
   git add .
   git commit -m "Sales KPI dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/sales-kpi-dashboard.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to `Deploy from a branch`.
4. Choose branch `main` and folder `/ (root)`, then click **Save**.
5. GitHub will publish the site at:
   ```
   https://<your-username>.github.io/sales-kpi-dashboard/
   ```
   (First deploy usually takes 1–2 minutes — refresh the Pages settings tab
   to see the live link appear.)

## Using your own data instead of the sample dataset

The dashboard doesn't care where `window.SALES_DATA` comes from — only that
it's an array of objects shaped like this:

```js
{
  id: 'MT-10001',
  date: '2024-03-14',     // YYYY-MM-DD
  region: 'West',
  category: 'Footwear',
  product: 'Trail Runner Mk2',
  rep: 'A. Whitfield',
  qty: 4,
  unitPrice: 89.5,
  discount: 0.1,           // 0–1, optional
  revenue: 322.2,
}
```

To use real data:
1. Export your sales records to CSV and convert them to this JSON shape (a
   quick Python/Excel step, or ask Claude to do it for you).
2. Replace the contents of `data.js` with `window.SALES_DATA = [...your rows...]`
   and update `window.SALES_META` (company name, region list, category list,
   date range) to match.
3. Everything else — KPIs, charts, insight text, ticker, table — updates
   automatically; no other code changes required.

## Ideas for extending it further

- Swap the synthetic generator for a live Google Sheets or REST API source.
- Add a sales-rep leaderboard panel using the `rep` field already in the data.
- Add a target/quota line overlay on the revenue trend chart.
- Add light/dark theme toggle (the ledger palette is defined entirely in CSS
  custom properties in `style.css`, so this is mostly swapping variable values).

## License

MIT — free to use, modify, and submit as coursework or a portfolio piece.
