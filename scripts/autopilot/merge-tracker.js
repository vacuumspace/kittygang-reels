// Git merge driver for autopilot/tracker.json: merges by record and field instead of by line, so two jobs (or the
// writing routine re-indenting the file) saving at the same moment never conflict. Set up by scripts/save.sh.
//   node scripts/autopilot/merge-tracker.js <base> <theirs (already on main)> <mine>   -> writes the result to <theirs>
const fs = require('fs');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

// my change wins when both sides changed the same value
function value(base, theirs, mine) {
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  if (isObj(theirs) && isObj(mine)) return object(isObj(base) ? base : {}, theirs, mine);
  return mine;
}
function object(base, theirs, mine) {
  const out = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const v = value(base[k], theirs[k], mine[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}
// reels and carousels have an id; ideas and research rows are known by their text. Repeats get a counter
function keyed(list) {
  const m = new Map(), seen = {};
  for (const x of list || []) {
    const k = x.id || JSON.stringify([x.added, x.type, x.idea, x.date, x.pattern, x.source, x.link]);
    seen[k] = (seen[k] || 0) + 1;
    m.set(k + '#' + seen[k], x);
  }
  return m;
}
function list(base, theirs, mine) {
  const b = keyed(base), t = keyed(theirs), m = keyed(mine), out = [];
  for (const k of new Set([...t.keys(), ...m.keys()])) {
    const v = value(b.get(k), t.get(k), m.get(k));
    if (v !== undefined) out.push(v);
  }
  return out;
}
function merge(base, theirs, mine) {
  const out = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const v = Array.isArray(theirs[k] || mine[k]) ? list(base[k], theirs[k], mine[k]) : value(base[k], theirs[k], mine[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}
module.exports = { merge };

if (require.main === module) {
  const [b, t, m] = process.argv.slice(2, 5).map((f) => { const s = fs.readFileSync(f, 'utf8'); return s.trim() ? JSON.parse(s) : {}; });
  fs.writeFileSync(process.argv[3], JSON.stringify(merge(b, t, m), null, 2));
}
