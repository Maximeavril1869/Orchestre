/* Logique pure (sans DOM), testée par tests/test_logic.js */
(function (root) {
  const INSTRUMENTS = ['Flûte', 'Hautbois', 'Basson', 'Clarinette', 'Saxophone alto', 'Saxophone ténor', 'Saxophone baryton',
    'Cor', 'Trompette', 'Trombone', 'Euphonium', 'Tuba', 'Percussions', 'Violon', 'Alto', 'Violoncelle', 'Contrebasse', 'Piano'];
  const COLORS = ['#7FC8F8', '#F28FAD', '#B98AE0', '#8FD694', '#F6C453', '#F59A5B', '#E8705F', '#5ED3C6', '#FFE66D',
    '#C9D66B', '#9AA8FF', '#D3A27F', '#E5E0D8', '#FF9BD2', '#A0E0A8', '#6FB7C9', '#C7B299', '#F4B6A6'];

  const MAX_ROWS = 8, MAX_CHAIRS = 20;
  const DEFAULT_ROWS = [8, 10, 11, 11];

  function emptyState() { return { rows: DEFAULT_ROWS.slice(), musicians: [] }; }
  /* musicien : { id, name, instrument, member, row, seat } ; row = null si non placé */

  function colorOf(instrument) {
    let i = INSTRUMENTS.indexOf(instrument);
    if (i < 0) i = Array.from(String(instrument)).reduce((a, c) => a + c.codePointAt(0), 0);
    return COLORS[i % COLORS.length];
  }
  function at(state, row, seat) { return state.musicians.find(m => m.row === row && m.seat === seat) || null; }

  /* Place un musicien ; si la chaise est prise, les deux échangent leurs places. */
  function place(state, id, row, seat) {
    const m = state.musicians.find(x => x.id === id);
    if (!m) return;
    const other = at(state, row, seat);
    if (other && other !== m) { other.row = m.row; other.seat = m.seat; }
    m.row = row; m.seat = seat;
  }
  function unplace(state, id) {
    const m = state.musicians.find(x => x.id === id);
    if (m) { m.row = null; m.seat = null; }
  }
  /* Musiciens qui perdraient leur chaise avec cette nouvelle disposition */
  function displaced(state, rows) {
    return state.musicians.filter(m => m.row !== null && (m.row >= rows.length || m.seat >= rows[m.row]));
  }
  function setRows(state, rows) {
    displaced(state, rows).forEach(m => { m.row = null; m.seat = null; });
    state.rows = rows.slice();
  }
  function stats(state) {
    const chairs = state.rows.reduce((a, b) => a + b, 0);
    const placed = state.musicians.filter(m => m.row !== null).length;
    const by = {};
    state.musicians.forEach(m => { by[m.instrument] = (by[m.instrument] || 0) + 1; });
    const sections = Object.keys(by).map(k => ({ instrument: k, count: by[k] }))
      .sort((a, b) => order(a.instrument) - order(b.instrument) || a.instrument.localeCompare(b.instrument, 'fr'));
    return { total: state.musicians.length, chairs, placed, unplaced: state.musicians.length - placed, empty: chairs - placed,
      members: state.musicians.filter(m => m.member).length, sections };
  }
  function order(i) { const n = INSTRUMENTS.indexOf(i); return n < 0 ? INSTRUMENTS.length : n; }

  /* Positions des chaises : arcs de cercle autour du chef (en bas au centre). Rang 0 = le plus proche. */
  function layout(rows) {
    const W = 1000, side = 50, n = rows.length;
    const rMax = W / 2 - side, rMin = n > 1 ? Math.min(210, rMax) : 300;
    const step = n > 1 ? (rMax - rMin) / (n - 1) : 0;
    const top = 50, cy = top + rMax;
    const seats = [];
    let radius = 34;
    if (step) radius = Math.min(radius, step * 0.34);
    rows.forEach((count, row) => {
      const r = rMin + step * row;
      const a0 = Math.PI * 0.97, a1 = Math.PI * 0.03;
      const gap = count > 1 ? (a0 - a1) / (count - 1) : 0;
      if (count > 1) { const c = r * Math.sin(gap / 2); radius = Math.min(radius, Math.max(c - 11, c * 0.75)); }
      for (let seat = 0; seat < count; seat++) {
        const a = count > 1 ? a0 - gap * seat : Math.PI / 2;
        seats.push({ row, seat, x: W / 2 + r * Math.cos(a), y: cy - r * Math.sin(a) });
      }
    });
    return { width: W, height: cy + 90, conductor: { x: W / 2, y: cy + 20 }, radius, seats };
  }

  /* Valide un fichier importé ; lève une erreur s'il est invalide */
  function parse(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.rows) || !Array.isArray(d.musicians)) throw new Error('format');
    const rows = d.rows.slice(0, MAX_ROWS).map(n => Math.min(MAX_CHAIRS, Math.max(1, Math.floor(Number(n)) || 1)));
    if (!rows.length) throw new Error('format');
    const state = { rows, musicians: [] };
    d.musicians.forEach((m, i) => {
      if (!m || typeof m.name !== 'string' || typeof m.instrument !== 'string') throw new Error('format');
      const row = Number.isInteger(m.row) ? m.row : null, seat = Number.isInteger(m.seat) ? m.seat : null;
      const ok = row !== null && seat !== null && row >= 0 && seat >= 0 && row < rows.length && seat < rows[row] && !at(state, row, seat);
      state.musicians.push({ id: 'm' + i + '-' + Date.now().toString(36), name: m.name, instrument: m.instrument, member: m.member === true, row: ok ? row : null, seat: ok ? seat : null });
    });
    return state;
  }

  const api = { INSTRUMENTS, MAX_ROWS, MAX_CHAIRS, emptyState, colorOf, at, place, unplace, displaced, setRows, stats, layout, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
