// PROTOTYPE, throwaway. node scan.mjs <i> <n> '<json: path -> values>' : runs every combination whose index % n = i.
const grid = JSON.parse(process.argv[4]), [i0, n] = [+process.argv[2], +process.argv[3]];
process.argv.length = 2;
const { run } = await import('./players.mjs'); const { T } = globalThis.DH;
const set = (p, v) => { const ks = p.split('.'); let o = T; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = v; };
let combos = [{}]; for (const [p, vs] of Object.entries(grid)) combos = combos.flatMap((c) => vs.map((v) => ({ ...c, [p]: v })));
combos.forEach((c, i) => { if (i % n !== i0) return; for (const p in c) set(p, c[p]);
  const who = (process.env.ALSO || '').split(',').filter(Boolean).map((n) => { const x = run(n).s; return `${n} ${x.fallen ? (x.fallenAt / 3600).toFixed(2) : '99'}(${x.tally.lost})`; }).join(' ');
  const { s, rows } = run('plain'); const took = rows.map((r) => +r[8].split(' ')[0]); let re = '-';
  if (s.fallen) { const r = run('plain', s).s; re = r.fallen ? (r.fallenAt / s.fallenAt).toFixed(2) : 'no'; }
  console.log([s.fallen ? (s.fallenAt / 3600).toFixed(2) : `99(${globalThis.DH.toHer(s)})`, 're', re, 'lost', s.tally.lost, 'took', took.join(','), 'lost', rows.map((r) => r[8].split('-')[1]).join(','), who, 'bees', Math.round(s.bees), 'lv', Object.values(s.levels).join('/'), 'wax%', (100 * s.tally.waxHoney / s.tally.made).toFixed(1), JSON.stringify(Object.values(c))].join(' ')); });
