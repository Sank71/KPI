/* ============================================================
   script.js — dashboard behaviour
   Everything shown (KPIs, charts, insight sentence, ticker,
   table) is derived live from window.SALES_DATA + the current
   filter state. No numbers are hardcoded in the markup.
   ============================================================ */

(function () {
  const DATA = window.SALES_DATA;
  const META = window.SALES_META;

  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const money2 = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (n) => (n >= 0 ? '+' : '') + n.toFixed(1) + '%';

  const state = {
    start: META.rangeStart,
    end: META.rangeEnd,
    region: 'all',
    category: 'all',
  };

  /* ---------------- filtering ---------------- */

  function applyFilters() {
    return DATA.filter((r) => {
      if (r.date < state.start || r.date > state.end) return false;
      if (state.region !== 'all' && r.region !== state.region) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      return true;
    });
  }

  // Comparable prior period of equal length, immediately before state.start
  function priorPeriodRows(currentRows) {
    const start = new Date(state.start);
    const end = new Date(state.end);
    const spanMs = end - start;
    const priorEnd = new Date(start.getTime() - 86400000);
    const priorStart = new Date(priorEnd.getTime() - spanMs);
    const priorStartStr = priorStart.toISOString().slice(0, 10);
    const priorEndStr = priorEnd.toISOString().slice(0, 10);
    return DATA.filter((r) => {
      if (r.date < priorStartStr || r.date > priorEndStr) return false;
      if (state.region !== 'all' && r.region !== state.region) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      return true;
    });
  }

  /* ---------------- KPI computation ---------------- */

  function computeKPIs(rows, priorRows) {
    const revenue = rows.reduce((s, r) => s + r.revenue, 0);
    const orders = rows.length;
    const units = rows.reduce((s, r) => s + r.qty, 0);
    const aov = orders ? revenue / orders : 0;

    const priorRevenue = priorRows.reduce((s, r) => s + r.revenue, 0);
    const priorOrders = priorRows.length;
    const priorAov = priorOrders ? priorRevenue / priorOrders : 0;

    const revenueGrowth = priorRevenue > 0 ? ((revenue - priorRevenue) / priorRevenue) * 100 : 0;
    const ordersGrowth = priorOrders > 0 ? ((orders - priorOrders) / priorOrders) * 100 : 0;
    const aovGrowth = priorAov > 0 ? ((aov - priorAov) / priorAov) * 100 : 0;

    return { revenue, orders, units, aov, revenueGrowth, ordersGrowth, aovGrowth, priorRevenue };
  }

  function groupSum(rows, keyFn) {
    const map = new Map();
    for (const r of rows) {
      const k = keyFn(r);
      map.set(k, (map.get(k) || 0) + r.revenue);
    }
    return map;
  }

  function monthKey(dateStr) { return dateStr.slice(0, 7); }

  /* ---------------- narrative insight ---------------- */

  function buildInsight(rows, kpis) {
    if (!rows.length) {
      return 'No transactions match the current filters — widen the date range or clear a filter to see results.';
    }
    const byRegion = groupSum(rows, (r) => r.region);
    const byCategory = groupSum(rows, (r) => r.category);

    const topRegion = [...byRegion.entries()].sort((a, b) => b[1] - a[1])[0];
    const topCategory = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0];
    const topRegionShare = (topRegion[1] / kpis.revenue) * 100;
    const topCategoryShare = (topCategory[1] / kpis.revenue) * 100;

    const growthWord = kpis.revenueGrowth >= 0 ? 'grew' : 'declined';
    const growthClause = kpis.priorRevenue > 0
      ? `Revenue ${growthWord} <strong>${pct(kpis.revenueGrowth)}</strong> versus the prior comparable period. `
      : '';

    return `${growthClause}<strong>${topRegion[0]}</strong> is the leading region, contributing <strong>${topRegionShare.toFixed(0)}%</strong> of revenue in this view, while <strong>${topCategory[0]}</strong> is the top category at <strong>${topCategoryShare.toFixed(0)}%</strong> of the total. Average order value sits at <strong>${money2(kpis.aov)}</strong> across <strong>${kpis.orders.toLocaleString()}</strong> orders.`;
  }

  /* ---------------- rendering: KPI cards ---------------- */

  function deltaHTML(value) {
    if (Math.abs(value) < 0.05) return `<span class="kpi-delta flat">— flat</span>`;
    const cls = value > 0 ? 'up' : 'down';
    const arrow = value > 0 ? '▲' : '▼';
    return `<span class="kpi-delta ${cls}">${arrow} ${pct(value)}</span>`;
  }

  function renderKPIs(kpis) {
    document.getElementById('kpi-revenue').textContent = money(kpis.revenue);
    document.getElementById('kpi-revenue-delta').innerHTML = deltaHTML(kpis.revenueGrowth);

    document.getElementById('kpi-orders').textContent = kpis.orders.toLocaleString();
    document.getElementById('kpi-orders-delta').innerHTML = deltaHTML(kpis.ordersGrowth);

    document.getElementById('kpi-aov').textContent = money2(kpis.aov);
    document.getElementById('kpi-aov-delta').innerHTML = deltaHTML(kpis.aovGrowth);

    document.getElementById('kpi-units').textContent = kpis.units.toLocaleString();
  }

  /* ---------------- charts ---------------- */

  let charts = {};
  const palette = {
    brass: '#c1913f',
    sage: '#6f8f66',
    rust: '#b5564a',
    paper: '#f1e9d8',
    slate: '#8891a0',
    gridline: 'rgba(241,233,216,0.10)',
  };
  const catColors = ['#c1913f', '#6f8f66', '#8891a0', '#b5564a', '#7b98ad'];

  Chart.defaults.color = '#c9cdd6';
  Chart.defaults.font.family = "'IBM Plex Mono', monospace";
  Chart.defaults.font.size = 11;

  function destroyChart(key) { if (charts[key]) { charts[key].destroy(); delete charts[key]; } }

  function renderTrendChart(rows) {
    const byMonth = groupSum(rows, (r) => monthKey(r.date));
    const months = [...byMonth.keys()].sort();
    const values = months.map((m) => byMonth.get(m));

    destroyChart('trend');
    charts.trend = new Chart(document.getElementById('chart-trend'), {
      type: 'line',
      data: {
        labels: months,
        datasets: [{
          label: 'Revenue',
          data: values,
          borderColor: palette.brass,
          backgroundColor: 'rgba(193,145,63,0.15)',
          fill: true,
          tension: 0.3,
          pointRadius: 2.5,
          pointBackgroundColor: palette.brass,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: palette.gridline } },
          y: { grid: { color: palette.gridline }, ticks: { callback: (v) => '$' + (v / 1000).toFixed(0) + 'k' } },
        },
      },
    });
  }

  function renderRegionChart(rows) {
    const byRegion = groupSum(rows, (r) => r.region);
    const entries = [...byRegion.entries()].sort((a, b) => b[1] - a[1]);

    destroyChart('region');
    charts.region = new Chart(document.getElementById('chart-region'), {
      type: 'doughnut',
      data: {
        labels: entries.map((e) => e[0]),
        datasets: [{ data: entries.map((e) => e[1]), backgroundColor: catColors, borderColor: '#1c222c', borderWidth: 2 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12 } } },
        cutout: '60%',
      },
    });
  }

  function renderCategoryChart(rows) {
    const byCategory = groupSum(rows, (r) => r.category);
    const entries = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);

    destroyChart('category');
    charts.category = new Chart(document.getElementById('chart-category'), {
      type: 'bar',
      data: {
        labels: entries.map((e) => e[0]),
        datasets: [{ label: 'Revenue', data: entries.map((e) => e[1]), backgroundColor: palette.sage, borderRadius: 3 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: palette.gridline }, ticks: { callback: (v) => '$' + (v / 1000).toFixed(0) + 'k' } },
        },
      },
    });
  }

  function renderTopProductsChart(rows) {
    const byProduct = groupSum(rows, (r) => r.product);
    const entries = [...byProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

    destroyChart('products');
    charts.products = new Chart(document.getElementById('chart-products'), {
      type: 'bar',
      data: {
        labels: entries.map((e) => e[0]),
        datasets: [{ label: 'Revenue', data: entries.map((e) => e[1]), backgroundColor: palette.brass, borderRadius: 3 }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: palette.gridline }, ticks: { callback: (v) => '$' + (v / 1000).toFixed(0) + 'k' } },
          y: { grid: { display: false } },
        },
      },
    });
  }

  /* ---------------- ledger table ---------------- */

  function renderTable(rows) {
    const top = [...rows].sort((a, b) => b.revenue - a.revenue).slice(0, 15);
    const tbody = document.getElementById('ledger-body');
    tbody.innerHTML = top.map((r) => `
      <tr>
        <td>${r.id}</td>
        <td>${r.date}</td>
        <td>${r.region}</td>
        <td>${r.category}</td>
        <td>${r.product}</td>
        <td>${r.rep}</td>
        <td class="num">${r.qty}</td>
        <td class="num rev">${money2(r.revenue)}</td>
      </tr>
    `).join('');
  }

  /* ---------------- ticker tape ---------------- */

  function renderTicker(rows) {
    const recent = [...rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 24);
    const items = recent.map((r) => {
      const dirClass = r.revenue >= 400 ? 'tk-up' : (r.revenue <= 80 ? 'tk-down' : '');
      return `<span class="${dirClass}">${r.id} · ${r.region} · ${r.category} · ${money2(r.revenue)}</span>`;
    }).join('');
    // duplicate the sequence so the CSS marquee (translateX -50%) loops seamlessly
    document.getElementById('ticker-track').innerHTML = items + items;
  }

  /* ---------------- filter UI population ---------------- */

  function populateFilterOptions() {
    const regionSel = document.getElementById('f-region');
    META.regions.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r; opt.textContent = r;
      regionSel.appendChild(opt);
    });
    const catSel = document.getElementById('f-category');
    META.categories.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = c;
      catSel.appendChild(opt);
    });
    document.getElementById('f-start').value = state.start;
    document.getElementById('f-start').min = META.rangeStart;
    document.getElementById('f-start').max = META.rangeEnd;
    document.getElementById('f-end').value = state.end;
    document.getElementById('f-end').min = META.rangeStart;
    document.getElementById('f-end').max = META.rangeEnd;
  }

  /* ---------------- CSV export ---------------- */

  function exportCSV(rows) {
    const header = ['id', 'date', 'region', 'category', 'product', 'rep', 'qty', 'unitPrice', 'discount', 'revenue'];
    const lines = [header.join(',')];
    rows.forEach((r) => {
      lines.push(header.map((h) => r[h]).join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-sales-export-${state.start}_to_${state.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ---------------- main render cycle ---------------- */

  function render() {
    const rows = applyFilters();
    const prior = priorPeriodRows(rows);
    const kpis = computeKPIs(rows, prior);

    renderKPIs(kpis);
    document.getElementById('insight-text').innerHTML = buildInsight(rows, kpis);
    renderTrendChart(rows);
    renderRegionChart(rows);
    renderCategoryChart(rows);
    renderTopProductsChart(rows);
    renderTable(rows);
    renderTicker(rows.length ? rows : DATA);
    document.getElementById('row-count').textContent = rows.length.toLocaleString();

    lastFilteredRows = rows;
  }

  let lastFilteredRows = [];

  function wireControls() {
    document.getElementById('f-region').addEventListener('change', (e) => { state.region = e.target.value; render(); });
    document.getElementById('f-category').addEventListener('change', (e) => { state.category = e.target.value; render(); });
    document.getElementById('f-start').addEventListener('change', (e) => { state.start = e.target.value; render(); });
    document.getElementById('f-end').addEventListener('change', (e) => { state.end = e.target.value; render(); });
    document.getElementById('btn-reset').addEventListener('click', () => {
      state.start = META.rangeStart;
      state.end = META.rangeEnd;
      state.region = 'all';
      state.category = 'all';
      document.getElementById('f-region').value = 'all';
      document.getElementById('f-category').value = 'all';
      document.getElementById('f-start').value = state.start;
      document.getElementById('f-end').value = state.end;
      render();
    });
    document.getElementById('btn-export').addEventListener('click', () => exportCSV(lastFilteredRows));
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('company-name').textContent = META.company;
    document.getElementById('ledger-range').textContent = `${META.rangeStart} — ${META.rangeEnd}`;
    populateFilterOptions();
    wireControls();
    render();
  });
})();
