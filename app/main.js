// main.js — bootstrap: hash router, shared header, page state, event binding.
// Static only: no fetch, no network, no eval.

import { REGIONS, CALENDAR } from './data.js';
import { viewOverview, viewRankings, viewDemographics, viewRegions, viewArchive, viewSources } from './views.js';

const state = {
  route: '/',
  chartTab: 'usa',
  pyramidYear: 2025,
  mapLayer: 'gdp',
  selectedCode: 'USA',
  compareCode: '',
  sortKey: 'gdp',
  sortDir: 'desc',
  archiveQuery: '',
};

const NAV = [
  ['/', 'Overview'], ['/rankings', 'Rankings'], ['/regions', 'Regions'],
  ['/demographics', 'Demographics'], ['/archive', 'Data Tables'], ['/sources', 'Sources'],
];

function renderSidebar() {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const links = NAV.map(([href, label]) =>
    `<a href="#${href}" class="${state.route === href ? 'active' : ''}">${label}</a>`).join('');
  const cal = CALENDAR.map((c) =>
    `<div class="side-cal-item"><div class="pub">${esc(c.publisher)}</div><div class="ttl">${esc(c.title)}</div><div class="cad">${esc(c.cadence)}</div></div>`).join('');
  document.getElementById('sidebar').innerHTML = `
    <a class="side-brand" href="#/"><span class="mark">W</span><span><span class="name">The World in Numbers</span>
    <span class="sub">A reference atlas of the world's ten largest economies</span></span></a>
    <nav class="side-nav" aria-label="Sections">${links}</nav>
    <form class="side-search" id="site-search" role="search">
      <input id="site-search-input" type="search" placeholder="Search GDP, China, HDI..." aria-label="Search the archive">
      <button type="submit">Search</button>
    </form>
    <section class="side-cal" aria-label="Official release calendar">
      <h2>Official Release Calendar</h2>
      ${cal}
    </section>
    <div class="side-edition"><strong>2025 Annual Reference</strong>Published October 2026
    <span>Reference Edition | IMF WEO / World Bank WDI</span></div>`;
  document.getElementById('site-search').addEventListener('submit', (e) => {
    e.preventDefault();
    state.archiveQuery = document.getElementById('site-search-input').value;
    location.hash = '#/archive';
  });
}

function render() {
  renderSidebar();
  const app = document.getElementById('app');
  const view =
    state.route === '/rankings' ? viewRankings(state) :
    state.route === '/regions' ? viewRegions(state) :
    state.route === '/demographics' ? viewDemographics(state) :
    state.route === '/archive' ? viewArchive(state) :
    state.route === '/sources' ? viewSources() :
    viewOverview(state);
  app.innerHTML = view;
  bind(app);
  window.scrollTo(0, 0);
}

function bindSort(scope) {
  scope.querySelectorAll('[data-sort]').forEach((el) => {
    const go = () => {
      const key = el.dataset.sort;
      if (state.sortKey === key) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      else { state.sortKey = key; state.sortDir = key === 'name' ? 'asc' : 'desc'; }
      render();
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

function bind(app) {
  bindSort(app);

  // Overview chart series tabs.
  app.querySelectorAll('[data-chart-tab]').forEach((b) =>
    b.addEventListener('click', () => { state.chartTab = b.dataset.chartTab; render(); }));

  // Demographics year pills.
  app.querySelectorAll('[data-pyramid-year]').forEach((b) =>
    b.addEventListener('click', () => { state.pyramidYear = Number(b.dataset.pyramidYear); render(); }));

  // Regions layer tabs (recolour + revalue every tile).
  app.querySelectorAll('[data-map-layer]').forEach((b) =>
    b.addEventListener('click', () => { state.mapLayer = b.dataset.mapLayer; render(); }));

  // Cartogram tiles select a country.
  app.querySelectorAll('[data-tile]').forEach((t) => {
    const pick = () => { state.selectedCode = t.dataset.tile; render(); };
    t.addEventListener('click', pick);
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });

  // Compare dropdown.
  const cmp = app.querySelector('#compare-select');
  if (cmp) cmp.addEventListener('change', () => { state.compareCode = cmp.value; render(); });

  // Regional CSV export (Blob download, no network).
  const exp = app.querySelector('#export-csv');
  if (exp) exp.addEventListener('click', () => {
    const head = 'Region,GDP ($ trillion),Share of world GDP (%),Population (million),GDP per capita ($),GDP growth 2024-2025 (%),HDI\n';
    const lines = REGIONS.map((r) => [
      r.name, r.gdp.toFixed(2), r.share.toFixed(1),
      r.population === null ? '' : r.population.toFixed(2),
      r.gdpPerCapita === null ? '' : r.gdpPerCapita,
      r.growth === null ? '' : r.growth.toFixed(1),
      r.hdi === null ? '' : r.hdi.toFixed(3),
    ].join(',')).join('\n');
    const blob = new Blob([head + lines + '\n'], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'regional-output-2025.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // Archive live search.
  const search = app.querySelector('#archive-search');
  if (search) {
    search.addEventListener('input', () => {
      state.archiveQuery = search.value;
      const pos = search.selectionStart;
      render();
      const again = document.getElementById('archive-search');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  }
}

function route() {
  // Unknown hashes fall back to the Overview instead of a blank page.
  const hash = location.hash.replace(/^#/, '') || '/';
  state.route = NAV.some(([h]) => h === hash) ? hash : '/';
  render();
}

window.addEventListener('hashchange', route);
route();
