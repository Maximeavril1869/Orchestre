const assert = require('assert');
const L = require('../logic.js');
const s = { rows: [3, 4], musicians: [
  { id: 'a', name: 'A', instrument: 'Flûte', row: 0, seat: 0 },
  { id: 'b', name: 'B', instrument: 'Tuba', row: 1, seat: 3 },
  { id: 'c', name: 'C', instrument: 'Flûte', row: null, seat: null }] };
L.place(s, 'a', 1, 3);                       // échange
assert.strictEqual(L.at(s, 1, 3).id, 'a'); assert.strictEqual(L.at(s, 0, 0).id, 'b');
L.place(s, 'c', 0, 0);                       // chaise prise : l'occupant passe sans chaise
assert.strictEqual(s.musicians[1].row, null);
let st = L.stats(s);
assert.deepStrictEqual([st.total, st.chairs, st.placed, st.unplaced, st.empty], [3, 7, 2, 1, 5]);
assert.deepStrictEqual(st.sections.map(x => x.count), [2, 1]);
assert.strictEqual(L.displaced(s, [3]).length, 1);
L.setRows(s, [3]); assert.strictEqual(s.musicians[0].row, null);
assert.strictEqual(L.parse(JSON.stringify(s)).musicians.length, 3);
assert.throws(() => L.parse('{}'));
assert.strictEqual(L.stats(L.parse(JSON.stringify(s))).members, 0);      // anciennes sauvegardes
s.musicians[0].member = true;
assert.strictEqual(L.stats(L.parse(JSON.stringify(s))).members, 1);
for (const rows of [[1], [8, 10, 11, 11], Array(8).fill(20)]) {
  const g = L.layout(rows);
  assert.strictEqual(g.seats.length, rows.reduce((a, b) => a + b));
  for (let i = 0; i < g.seats.length; i++) for (let j = i + 1; j < g.seats.length; j++)
    assert(Math.hypot(g.seats[i].x - g.seats[j].x, g.seats[i].y - g.seats[j].y) >= 2 * g.radius - 0.01, 'chevauchement');
}
console.log('OK');
