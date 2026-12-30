'use strict';
const APP_VERSION = '1.2.0'; // identique à VERSION dans sw.js
const KEY = 'orchestre-v1';
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const L = Logic;

let state = L.emptyState();
try { const s = localStorage.getItem(KEY); if (s) state = L.parse(s); } catch (e) { alert('Données illisibles : ' + e.message); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert("Enregistrement impossible sur cet appareil. Exporte tes données."); }
}
function commit() { save(); render(); }

function el(tag, attrs, text) {
  const n = tag === 'svg:g' || tag.startsWith('svg:') ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
  for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
  if (text !== undefined) n.textContent = text;
  return n;
}
const short = name => { const f = name.trim().split(/\s+/)[0] || ''; return f.length > 10 ? f.slice(0, 9) + '…' : f; };
const initials = name => name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

function renderPlan() {
  const svg = $('plan'), g = L.layout(state.rows), r = g.radius;
  svg.setAttribute('viewBox', '0 0 ' + g.width + ' ' + g.height);
  svg.textContent = '';
  svg.append(el('svg:rect', { x: g.conductor.x - 60, y: g.conductor.y - 2, width: 120, height: 46, rx: 10, fill: '#D9A94E' }));
  svg.append(el('svg:text', { x: g.conductor.x, y: g.conductor.y + 29, 'text-anchor': 'middle', fill: '#24150A', 'font-size': 24, 'font-weight': 700 }, 'Chef'));
  g.seats.forEach(s => {
    const m = L.at(state, s.row, s.seat);
    const seat = el('svg:g', { class: 'seat' + (m ? ' used' : ''), 'data-row': s.row, 'data-seat': s.seat });
    seat.append(el('svg:title', {}, m ? m.name + ', ' + m.instrument + (m.member ? ', adhérent' : ', non adhérent') : 'Chaise vide'));
    seat.append(el('svg:circle', { cx: s.x, cy: s.y, r: r, fill: m ? L.colorOf(m.instrument) : 'transparent', stroke: m ? 'none' : '#7A5C66', 'stroke-width': 3, 'stroke-dasharray': m ? '' : '6 5' }));
    if (m) {
      seat.append(el('svg:text', { class: 'ini', x: s.x, y: s.y + r * 0.3, 'font-size': r * 0.85 }, initials(m.name)));
      seat.append(el('svg:text', { class: 'nom', x: s.x, y: s.y + r + 17, 'font-size': 18 }, short(m.name)));
      if (m.member) {
        const bx = s.x + r * 0.72, by = s.y - r * 0.72;
        seat.append(el('svg:circle', { class: 'badge', cx: bx, cy: by, r: r * 0.42, fill: '#F6EBDD', stroke: '#1B0F14', 'stroke-width': 2 }));
        seat.append(el('svg:text', { x: bx, y: by + r * 0.21, 'font-size': r * 0.6, 'font-weight': 700, fill: '#1B0F14' }, '✓'));
      }
    }
    if (m) draggable(seat, m, () => openDialog(s.row, s.seat, m));
    else seat.addEventListener('click', () => openDialog(s.row, s.seat, null));
    svg.append(seat);
  });
}

function chip(m) {
  const b = el('button', { class: 'chip' });
  const d = el('span', { class: 'dot' }); d.style.background = L.colorOf(m.instrument);
  b.append(d, document.createTextNode(m.name + ' · ' + m.instrument + (m.member ? ' ✓' : '')));
  draggable(b, m, () => openDialog(null, null, m));
  return b;
}

/* Glisser-déposer au doigt ; un appui sans mouvement ouvre la fiche */
function draggable(node, m, tap) {
  node.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY;
    let ghost = null, target = null;
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
      if (!ghost) { ghost = el('div', { id: 'ghost' }, m.name); document.body.append(ghost); }
      ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
      if (target) target.classList.remove('target');
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      target = under && under.closest('.seat');
      if (target) target.classList.add('target');
    };
    const end = ev => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (ghost) ghost.remove();
      if (target) target.classList.remove('target');
      if (ev.type === 'pointercancel') return;
      if (!ghost) return setTimeout(tap, 0);
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      if (target) L.place(state, m.id, +target.dataset.row, +target.dataset.seat);
      else if (under && under.closest('#bench-card')) L.unplace(state, m.id);
      else return;
      commit();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}

let editing = null;
function openDialog(row, seat, m) {
  editing = { row, seat, m };
  $('dlg-title').textContent = m ? 'Modifier' : 'Ajouter un musicien';
  if (row !== null) $('dlg-title').textContent += ' · rang ' + (row + 1) + ', chaise ' + (seat + 1);
  const free = state.musicians.filter(x => x.row === null);
  $('dlg-pick').hidden = !(row !== null && !m && free.length);
  $('pick').textContent = '';
  $('pick').append(el('option', { value: '' }, 'Choisir…'));
  free.forEach(x => $('pick').append(el('option', { value: x.id }, x.name + ' · ' + x.instrument)));
  $('f-name').value = m ? m.name : '';
  const known = L.INSTRUMENTS.concat(state.musicians.map(x => x.instrument));
  $('f-inst').textContent = '';
  [...new Set(known)].forEach(i => $('f-inst').append(el('option', { value: i }, i)));
  $('f-inst').append(el('option', { value: '__other' }, 'Autre…'));
  $('f-inst').value = m ? m.instrument : (openDialog.last || L.INSTRUMENTS[0]);
  $('f-other').value = ''; $('f-other-wrap').hidden = true;
  $('f-member').checked = !!(m && m.member);
  $('lift').hidden = !(m && m.row !== null);
  $('del').hidden = !m;
  $('dlg').showModal();
}
$('f-inst').addEventListener('change', () => { $('f-other-wrap').hidden = $('f-inst').value !== '__other'; });
$('pick').addEventListener('change', () => {
  if (!$('pick').value) return;
  L.place(state, $('pick').value, editing.row, editing.seat);
  $('dlg').close(); commit();
});
$('ok').addEventListener('click', () => {
  const name = $('f-name').value.trim();
  const inst = ($('f-inst').value === '__other' ? $('f-other').value : $('f-inst').value).trim();
  if (!name) return alert('Indique un nom.');
  if (!inst) return alert('Indique un instrument.');
  openDialog.last = inst;
  const member = $('f-member').checked;
  if (editing.m) { editing.m.name = name; editing.m.instrument = inst; editing.m.member = member; }
  else {
    const m = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, instrument: inst, member, row: null, seat: null };
    state.musicians.push(m);
    if (editing.row !== null) L.place(state, m.id, editing.row, editing.seat);
  }
  $('dlg').close(); commit();
});
$('cancel').addEventListener('click', () => $('dlg').close());
$('lift').addEventListener('click', () => { L.unplace(state, editing.m.id); $('dlg').close(); commit(); });
$('del').addEventListener('click', () => {
  if (!confirm('Supprimer définitivement ' + editing.m.name + ' ?')) return;
  state.musicians = state.musicians.filter(x => x !== editing.m);
  $('dlg').close(); commit();
});
$('add').addEventListener('click', () => openDialog(null, null, null));
$('zoom').addEventListener('click', () => { $('zoom').textContent = $('stage').classList.toggle('big') ? 'Vue d’ensemble' : 'Agrandir'; });

function changeRows(rows) {
  const n = L.displaced(state, rows).length;
  if (n && !confirm(n + ' musicien(s) n’auront plus de chaise. Continuer ?')) return;
  L.setRows(state, rows); commit();
}
$('row-add').addEventListener('click', () => changeRows(state.rows.concat(state.rows[state.rows.length - 1])));
$('row-del').addEventListener('click', () => changeRows(state.rows.slice(0, -1)));

function renderRows() {
  $('rows').textContent = '';
  state.rows.forEach((count, i) => {
    const line = el('div', { class: 'line step' });
    const minus = el('button', { 'aria-label': 'Retirer une chaise au rang ' + (i + 1) }, '−');
    const plus = el('button', { 'aria-label': 'Ajouter une chaise au rang ' + (i + 1) }, '+');
    minus.disabled = count <= 1; plus.disabled = count >= L.MAX_CHAIRS;
    const set = d => { const rows = state.rows.slice(); rows[i] += d; changeRows(rows); };
    minus.addEventListener('click', () => set(-1)); plus.addEventListener('click', () => set(1));
    line.append(el('span', { class: 'grow' }, 'Rang ' + (i + 1)), minus, el('strong', {}, String(count)), plus);
    $('rows').append(line);
  });
  $('row-add').disabled = state.rows.length >= L.MAX_ROWS;
  $('row-del').disabled = state.rows.length <= 1;
}

$('export').addEventListener('click', async () => {
  const name = 'orchestre-' + new Date().toISOString().slice(0, 10) + '.json';
  const file = new File([JSON.stringify(state, null, 1)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = el('a', { href: URL.createObjectURL(file), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  try {
    const next = L.parse(await f.text());
    if (state.musicians.length && !confirm('Remplacer les ' + state.musicians.length + ' musiciens actuels par ' + next.musicians.length + ' ?')) return;
    state = next; commit();
  } catch (e) { alert('Ce fichier n’est pas une sauvegarde Orchestre.'); }
});

document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-selected', x === b));
  ['plan', 'count', 'setup'].forEach(t => { $('tab-' + t).hidden = t !== b.dataset.tab; });
  scrollTo(0, 0);
}));

function render() {
  const s = L.stats(state);
  $('summary').textContent = s.placed + ' / ' + s.chairs + ' chaises';
  renderPlan(); renderRows();
  const free = state.musicians.filter(m => m.row === null);
  $('bench-card').hidden = !free.length;
  $('bench').textContent = '';
  free.forEach(m => $('bench').append(chip(m)));
  $('n-total').textContent = s.total; $('n-empty').textContent = s.empty; $('n-unplaced').textContent = s.unplaced;
  $('n-members').textContent = s.members; $('n-others').textContent = s.total - s.members;
  $('sections').textContent = s.sections.length ? '' : 'Aucun musicien pour l’instant.';
  s.sections.forEach(x => {
    const box = el('details', { class: 'section' });
    box.open = opened.has(x.instrument);
    box.addEventListener('toggle', () => { box.open ? opened.add(x.instrument) : opened.delete(x.instrument); });
    const head = el('summary', { class: 'line' });
    const d = el('span', { class: 'dot' }); d.style.background = L.colorOf(x.instrument);
    head.append(d, el('span', { class: 'grow' }, x.instrument), el('strong', {}, String(x.count)), el('span', { class: 'arrow' }, '▾'));
    box.append(head);
    state.musicians.filter(m => m.instrument === x.instrument)
      .sort((p, q) => p.name.localeCompare(q.name, 'fr'))
      .forEach(m => {
        const line = el('label', { class: 'line person' });
        const tick = el('input', { type: 'checkbox' });
        tick.checked = !!m.member;
        tick.addEventListener('change', () => { m.member = tick.checked; commit(); });
        line.append(el('span', { class: 'grow' }, m.name), el('span', { class: 'muted' }, 'Adhérent'), tick);
        box.append(line);
      });
    $('sections').append(box);
  });
}
const opened = new Set(); // pupitres dépliés

$('version').textContent = APP_VERSION;
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
