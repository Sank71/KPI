/* ============================================================
   data.js — synthetic transaction ledger for Meridian Trade Co.
   Seeded PRNG keeps the dataset identical on every load so the
   dashboard's numbers are consistent, while every KPI, chart and
   insight is still computed live from this array — nothing is
   hardcoded downstream.
   ============================================================ */

(function () {
  // Mulberry32 seeded PRNG — deterministic "randomness"
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20260721);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
  const round2 = (n) => Math.round(n * 100) / 100;

  const REGIONS = ['North', 'South', 'East', 'West', 'Central'];

  const CATALOG = {
    Apparel:      { products: ['Trail Shell Jacket', 'Alpine Base Layer', 'Storm Pants', 'Fleece Vest'], price: [40, 140] },
    Footwear:     { products: ['Ridge Hiking Boot', 'Trail Runner Mk2', 'Camp Sandal', 'Approach Shoe'], price: [55, 180] },
    Hardware:     { products: ['Carbon Trekking Pole', 'Ultralight Tent', '40L Pack Frame', 'Titanium Stove'], price: [30, 320] },
    Accessories:  { products: ['Merino Beanie', 'Headlamp Pro', 'Dry Bag 20L', 'Trail Map Kit'], price: [12, 65] },
    Nutrition:    { products: ['Trail Mix Case', 'Electrolyte Pack', 'Energy Bar Box', 'Freeze-Dried Meal Kit'], price: [18, 90] },
  };
  const CATEGORIES = Object.keys(CATALOG);

  const REPS = [
    'A. Whitfield', 'D. Osei', 'M. Alvarez', 'R. Nakamura', 'J. Kowalski',
    'S. Patel', 'C. Bergström', 'L. Duarte',
  ];

  const START = new Date('2024-01-01T00:00:00Z');
  const END   = new Date('2025-12-31T00:00:00Z');
  const SPAN_DAYS = Math.round((END - START) / 86400000);

  // Mild seasonality: Q2/Q3 (outdoor season) run hotter than Q4/Q1
  function seasonalWeight(date) {
    const m = date.getUTCMonth(); // 0-11
    const seasonal = [0.75, 0.8, 0.95, 1.1, 1.25, 1.35, 1.3, 1.2, 1.05, 0.95, 0.8, 0.85];
    return seasonal[m];
  }

  // Slight year-over-year growth trend baked into the weighting so
  // the "growth" KPI has something real to report on.
  function trendWeight(date) {
    const monthsFromStart = (date.getUTCFullYear() - 2024) * 12 + date.getUTCMonth();
    return 1 + monthsFromStart * 0.012;
  }

  const TRANSACTION_COUNT = 1400;
  const rows = [];

  for (let i = 0; i < TRANSACTION_COUNT; i++) {
    const dayOffset = randInt(0, SPAN_DAYS);
    const date = new Date(START.getTime() + dayOffset * 86400000);
    const weight = seasonalWeight(date) * trendWeight(date);

    // weight influences how likely a given day clusters transactions —
    // simple trick: skip some rows in low-weight periods to shape volume
    if (rand() > Math.min(1, weight * 0.72)) continue;

    const category = pick(CATEGORIES);
    const cat = CATALOG[category];
    const product = pick(cat.products);
    const region = pick(REGIONS);
    const rep = pick(REPS);
    const qty = randInt(1, 24);
    const unitPrice = round2(cat.price[0] + rand() * (cat.price[1] - cat.price[0]));
    const discount = rand() < 0.3 ? round2(rand() * 0.18) : 0;
    const revenue = round2(qty * unitPrice * (1 - discount));

    rows.push({
      id: 'MT-' + (10000 + i),
      date: date.toISOString().slice(0, 10),
      region,
      category,
      product,
      rep,
      qty,
      unitPrice,
      discount,
      revenue,
    });
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));

  window.SALES_DATA = rows;
  window.SALES_META = {
    company: 'Meridian Trade Co.',
    regions: REGIONS,
    categories: CATEGORIES,
    reps: REPS,
    rangeStart: START.toISOString().slice(0, 10),
    rangeEnd: END.toISOString().slice(0, 10),
  };
})();
