/* ============ THEME TOGGLE ============ */
(function () {
  const t = document.querySelector('[data-theme-toggle]'), r = document.documentElement;
  let d = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
  r.setAttribute('data-theme', d);
  const icon = (m) => m === 'dark'
    ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  if (t) {
    t.innerHTML = icon(d);
    t.addEventListener('click', () => {
      d = d === 'dark' ? 'light' : 'dark';
      r.setAttribute('data-theme', d);
      t.innerHTML = icon(d);
      t.setAttribute('aria-label', 'Switch to ' + (d === 'dark' ? 'light' : 'dark') + ' mode');
      if (window.redrawChart) window.redrawChart();
      if (window.rebuildMatrix) window.rebuildMatrix();
    });
  }
})();

/* ============ DATA ============ */
const DATA = window.LAWSUIT_DATA;
const CASES = DATA.cases;
const FIRMS = DATA.firms;                 // {full,name,note}
const FULL2NAME = {}; FIRMS.forEach(f => FULL2NAME[f.full] = f);
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

document.getElementById('headerCount').textContent = CASES.length + ' cases · ' + FIRMS.length + ' defense firms';
document.getElementById('firmsTotalCases').textContent = CASES.length;

/* ============ POPULATE FILTERS ============ */
const reps = [...new Set(CASES.map(c => c.rep).filter(Boolean))].sort();
const years = [...new Set(CASES.map(c => c.year).filter(Boolean))].sort();
const filterRep = document.getElementById('filterRep');
const filterDefense = document.getElementById('filterDefense');
const filterYear = document.getElementById('filterYear');
reps.forEach(r => filterRep.add(new Option(r, r)));
FIRMS.forEach(f => filterDefense.add(new Option(f.name, f.full)));
years.forEach(y => filterYear.add(new Option(y, y)));

/* ============ STATE ============ */
let state = { q: '', rep: '', defense: '', year: '', sort: 'sortDate', dir: -1, pair: null };

const searchInput = document.getElementById('searchInput');
const casesBody = document.getElementById('casesBody');
const resultMeta = document.getElementById('resultMeta');
const emptyState = document.getElementById('emptyState');

function repBadge(rep) {
  const cls = rep === 'Loevy & Loevy' ? 'rep-loevy' : rep === 'Flaxman' ? 'rep-flaxman' : '';
  return rep ? `<span class="rep-badge ${cls}">${rep}</span>` : '';
}

function filtered() {
  const q = state.q.toLowerCase().trim();
  let rows = CASES.filter(c => {
    if (state.pair) { if (!c.defense.includes(state.pair[0]) || !c.defense.includes(state.pair[1])) return false; }
    if (state.rep && c.rep !== state.rep) return false;
    if (state.year && String(c.year) !== state.year) return false;
    if (state.defense && !c.defense.includes(state.defense)) return false;
    if (q) {
      const hay = (c.case + ' ' + c.plaintiff + ' ' + c.rep + ' ' +
        c.defense.map(d => (FULL2NAME[d] ? FULL2NAME[d].name : d)).join(' ')).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const k = state.sort, dir = state.dir;
  rows.sort((a, b) => {
    let va = a[k], vb = b[k];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
    if (va < vb) return -1 * dir; if (va > vb) return 1 * dir; return 0;
  });
  return rows;
}

function render() {
  const rows = filtered();
  if (state.pair) {
    const aN = FULL2NAME[state.pair[0]].name, bN = FULL2NAME[state.pair[1]].name;
    resultMeta.innerHTML = `Co-defendants <strong>${aN}</strong> &amp; <strong>${bN}</strong>: ${rows.length} case${rows.length === 1 ? '' : 's'} <button class="reset-btn" style="margin-left:8px;padding:2px 10px" onclick="document.getElementById('resetBtn').click()">Clear</button>`;
  } else {
    resultMeta.textContent = rows.length === CASES.length
      ? `Showing all ${CASES.length} cases`
      : `Showing ${rows.length} of ${CASES.length} cases`;
  }
  emptyState.hidden = rows.length > 0;
  document.querySelector('.table-scroll').style.display = rows.length ? '' : 'none';
  casesBody.innerHTML = rows.map(c => {
    const chips = c.defense.map(d => {
      const f = FULL2NAME[d];
      const mark = f && f.note ? `<span class="fn">${f.full.endsWith('**') ? '**' : '*'}</span>` : '';
      return `<span class="chip">${f ? f.name : d}${mark}</span>`;
    }).join('');
    return `<tr>
      <td class="case-num">${c.case}</td>
      <td class="date-cell">${c.dateLabel || '—'}</td>
      <td>${c.plaintiff || '—'}</td>
      <td>${repBadge(c.rep)}</td>
      <td class="count-cell">${c.defenseCount}</td>
      <td><div class="firm-chips">${chips || '—'}</div></td>
    </tr>`;
  }).join('');
  // sort arrows
  document.querySelectorAll('th.sortable').forEach(th => {
    const a = th.querySelector('.arrow');
    a.textContent = th.dataset.sort === state.sort ? (state.dir === 1 ? '▲' : '▼') : '';
  });
}

/* ============ EVENTS ============ */
let debTimer;
searchInput.addEventListener('input', e => {
  clearTimeout(debTimer);
  debTimer = setTimeout(() => { state.pair = null; state.q = e.target.value; render(); }, 120);
});
filterRep.addEventListener('change', e => { state.pair = null; state.rep = e.target.value; render(); });
filterDefense.addEventListener('change', e => { state.pair = null; state.defense = e.target.value; render(); });
filterYear.addEventListener('change', e => { state.pair = null; state.year = e.target.value; render(); });
document.getElementById('resetBtn').addEventListener('click', () => {
  state = { q: '', rep: '', defense: '', year: '', sort: 'sortDate', dir: -1, pair: null };
  searchInput.value = ''; filterRep.value = ''; filterDefense.value = ''; filterYear.value = '';
  render();
});
document.querySelectorAll('th.sortable').forEach(th => {
  th.addEventListener('click', () => {
    const k = th.dataset.sort;
    if (state.sort === k) state.dir *= -1;
    else { state.sort = k; state.dir = (k === 'sortDate' || k === 'defenseCount') ? -1 : 1; }
    render();
  });
});

/* ============ TABS ============ */
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('view-' + tab.dataset.view).classList.add('active');
    if (tab.dataset.view === 'firms') drawFirmChart();
  });
});

function gotoCasesFilteredByFirm(fullName) {
  state = { q: '', rep: '', defense: fullName, year: '', sort: 'defenseCount', dir: -1, pair: null };
  searchInput.value = ''; filterRep.value = ''; filterYear.value = ''; filterDefense.value = fullName;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelector('.tab[data-view="cases"]').classList.add('active');
  document.getElementById('view-cases').classList.add('active');
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============ FIRM INVOLVEMENT ============ */
const firmCounts = FIRMS.map(f => ({
  ...f,
  count: CASES.filter(c => c.defense.includes(f.full)).length
})).sort((a, b) => b.count - a.count);

// stat cards
document.getElementById('firmStats').innerHTML = firmCounts.map(f => {
  const pct = Math.round(f.count / CASES.length * 100);
  return `<div class="firm-stat" data-firm="${f.full}">
    <div class="fs-name">${f.name}</div>
    ${f.note ? `<div class="fs-note">${f.note}</div>` : ''}
    <div class="fs-bar"><i style="width:${pct}%"></i></div>
    <div class="fs-val"><b>${f.count}</b> cases · ${pct}%</div>
  </div>`;
}).join('');
document.querySelectorAll('.firm-stat').forEach(el =>
  el.addEventListener('click', () => gotoCasesFilteredByFirm(el.dataset.firm)));

let firmChart;
function drawFirmChart() {
  const ctx = document.getElementById('firmChart');
  if (firmChart) firmChart.destroy();
  const text = cssVar('--color-text-muted'), grid = cssVar('--color-divider');
  const prim = cssVar('--color-primary'), acc = cssVar('--color-accent');
  firmChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: firmCounts.map(f => f.name),
      datasets: [{
        data: firmCounts.map(f => f.count),
        backgroundColor: firmCounts.map(f => f.note ? acc : prim),
        borderRadius: 4, maxBarThickness: 26
      }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => {
              const f = firmCounts[c.dataIndex];
              const pct = Math.round(f.count / CASES.length * 100);
              return `${f.count} cases (${pct}%)` + (f.note ? ` · ${f.note}` : '');
            }
          }
        }
      },
      onClick: (e, els) => { if (els.length) gotoCasesFilteredByFirm(firmCounts[els[0].index].full); },
      scales: {
        x: { grid: { color: grid }, ticks: { color: text, precision: 0 }, title: { display: true, text: 'Cases involved in', color: text } },
        y: { grid: { display: false }, ticks: { color: text, font: { size: 11 } } }
      }
    }
  });
}
window.redrawChart = () => { if (document.getElementById('view-firms').classList.contains('active')) drawFirmChart(); };

/* ============ CO-OCCURRENCE MATRIX ============ */
// order firms by involvement for a readable matrix
const order = firmCounts.slice();
const N = order.length;
const M = Array.from({ length: N }, () => new Array(N).fill(0));
CASES.forEach(c => {
  const idxs = c.defense.map(d => order.findIndex(o => o.full === d)).filter(i => i >= 0);
  for (let i = 0; i < idxs.length; i++)
    for (let j = 0; j < idxs.length; j++)
      if (idxs[i] !== idxs[j]) M[idxs[i]][idxs[j]]++;
});
let maxCo = 0;
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) maxCo = Math.max(maxCo, M[i][j]);

function heatColor(v) {
  if (v === 0) return cssVar('--heat-0');
  const t = Math.sqrt(v / maxCo); // emphasize lower values
  // navy ramp
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const base = dark ? [111, 159, 214] : [31, 58, 95];
  const a = 0.12 + t * 0.85;
  return `rgba(${base[0]},${base[1]},${base[2]},${a.toFixed(2)})`;
}

function buildMatrix() {
  const tbl = document.getElementById('matrixTable');
  let html = '<thead><tr><th class="corner"></th>';
  order.forEach(f => { html += `<th title="${f.name}"><span class="vlabel">${f.name}</span></th>`; });
  html += '</tr></thead><tbody>';
  for (let i = 0; i < N; i++) {
    html += `<tr><th title="${order[i].name}">${order[i].name}</th>`;
    for (let j = 0; j < N; j++) {
      if (i === j) { html += `<td class="diag" title="${order[i].name}: ${order[i].count} cases total">${order[i].count}</td>`; }
      else {
        const v = M[i][j];
        const cls = v === 0 ? 'zero' : '';
        html += `<td class="${cls}" data-i="${i}" data-j="${j}" data-v="${v}" style="background:${heatColor(v)}">${v || ''}</td>`;
      }
    }
    html += '</tr>';
  }
  html += '</tbody>';
  tbl.innerHTML = html;
  // legend
  const leg = document.getElementById('heatLegend');
  let sw = '';
  [0, 0.15, 0.35, 0.6, 1].forEach(t => {
    const v = Math.round(t * maxCo);
    sw += `<span class="sw" style="background:${heatColor(v)}"></span>`;
  });
  leg.innerHTML = `Shared cases: 0 <span class="swatches">${sw}</span> ${maxCo} &nbsp;·&nbsp; diagonal = total cases for that firm`;
  // events
  tbl.querySelectorAll('td[data-i]').forEach(td => {
    td.addEventListener('mousemove', (e) => showTip(e, td));
    td.addEventListener('mouseleave', hideTip);
    td.addEventListener('click', () => {
      const i = +td.dataset.i, j = +td.dataset.j;
      if (M[i][j] === 0) return;
      filterByPair(order[i].full, order[j].full);
    });
  });
}

function filterByPair(a, b) {
  state = { q: '', rep: '', defense: '', year: '', sort: 'sortDate', dir: -1, pair: [a, b] };
  searchInput.value = ''; filterRep.value = ''; filterYear.value = ''; filterDefense.value = '';
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelector('.tab[data-view="cases"]').classList.add('active');
  document.getElementById('view-cases').classList.add('active');
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* tooltip */
let tipEl = document.createElement('div'); tipEl.id = 'tip'; document.body.appendChild(tipEl);
function showTip(e, td) {
  const i = +td.dataset.i, j = +td.dataset.j, v = +td.dataset.v;
  tipEl.innerHTML = `<strong>${order[i].name}</strong> &times; <strong>${order[j].name}</strong><br>${v} shared case${v === 1 ? '' : 's'}${v ? ' — click to view' : ''}`;
  tipEl.classList.add('show');
  const x = Math.min(e.clientX + 14, innerWidth - 270), y = Math.min(e.clientY + 14, innerHeight - 70);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
function hideTip() { tipEl.classList.remove('show'); }

/* ============ INIT ============ */
window.rebuildMatrix = buildMatrix;
buildMatrix();
render();
