// PROTOTYPE, throwaway. Scripted players over sim.js. node prototypes/deeper-hive/players.mjs [name…] [--T path=value …]
import './sim.js';
const D = globalThis.DH, { T } = D;
let DT = 5, CAP = 7 * 3600;
const args = process.argv.slice(2), names = [];
for (let i = 0; i < args.length; i++) if (args[i] === '--T') { const [p, v] = args[++i].split('='); const ks = p.split('.'); let o = T; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = JSON.parse(v); } else if (args[i] === '--dt') DT = +args[++i]; else if (args[i] === '--cap') CAP = +args[++i] * 3600; else names.push(args[i]);
const HOURS = { Sun: 14, Moon: 2, Saturn: 2, Mercury: 2, Venus: 2, Mars: 2, Jupiter: 2 };
const fmt = (n) => (n < 1e4 ? Math.round(n) : n.toExponential(1));
const clock = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
// The plain player: spends evenly, the cheapest lever it uses first; raises combs that gain; keeps shares of bees; aims wide, then at her heart.
const PLAIN = { levers: ['Sun', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Moon'], bias: {}, combs: true, priority: 'deposits', shares: { Venus: 0.15, Jupiter: 0.12, Mars: 0.3, Saturn: 0.12, Moon: 0.15 }, jelly: ['Mars', 'Venus', 'Sun', 'Moon', 'Saturn', 'Jupiter'], aim: 'wide', minutes: 25 };
const S = { Venus: 0.15, Jupiter: 0.12, Saturn: 0.12 }, EVEN = ['Mars', 'Moon', 'Venus'];
const STRIKE = { jelly: ['Mars'], shares: { ...S, Mars: 0.4, Moon: 0.05 }, bias: { Mars: 1, Moon: -2 } }, MAGIC = { jelly: ['Moon'], shares: { ...S, Moon: 0.4, Mars: 0.05 }, bias: { Moon: 1, Mars: -2 } };
const G = ['Venus', 'Sun'], LS = { jelly: ['Mars', ...G], bias: { Mars: 1, Moon: -1 }, shares: { ...S, Mars: 0.35, Moon: 0.12 } }, LM = { jelly: ['Moon', ...G], bias: { Moon: 1, Mars: -1 }, shares: { ...S, Moon: 0.35, Mars: 0.12 } };
const PLAYERS = {
  jJMS: { jelly: ['Jupiter', 'Mars', 'Sun'] }, jJMSall: { jelly: ['Jupiter', 'Mars', 'Sun'], shares: {}, priority: 'buildings' }, jMMoS: { jelly: ['Mars', 'Moon', 'Sun'] }, jVMS: { jelly: ['Venus', 'Mars', 'Sun'] }, jVMoS: { jelly: ['Venus', 'Moon', 'Sun'] }, jSaMS: { jelly: ['Saturn', 'Mars', 'Sun'] }, jVJS: { jelly: ['Venus', 'Jupiter', 'Sun'] }, jVMMo: { jelly: ['Venus', 'Mars', 'Moon'] },
  leanS: LS, leanM: LM, leanSHeart: { ...LS, aim: 'heart' }, leanMHeart: { ...LM, aim: 'heart' }, skipM: { ...LS, levers: ['Sun', 'Venus', 'Mars', 'Jupiter', 'Saturn'] }, skipS: { ...LM, levers: ['Sun', 'Venus', 'Jupiter', 'Saturn', 'Moon'] }, evenG: { jelly: ['Mars', 'Moon', 'Sun'] },
  even: { jelly: EVEN }, strike: STRIKE, magic: MAGIC, evenHeart: { jelly: EVEN, aim: 'heart' }, strikeHeart: { ...STRIKE, aim: 'heart' }, magicHeart: { ...MAGIC, aim: 'heart' },
  strikeOnly: { ...STRIKE, levers: ['Sun', 'Venus', 'Mars', 'Jupiter', 'Saturn'] }, magicOnly: { ...MAGIC, levers: ['Sun', 'Venus', 'Jupiter', 'Saturn', 'Moon'] },
  plain: {}, all: { shares: {} }, noSaturn: { levers: ['Sun', 'Venus', 'Mars', 'Jupiter', 'Moon'] }, noJupiter: { levers: ['Sun', 'Venus', 'Mars', 'Saturn', 'Moon'] }, noVenus: { levers: ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Moon'] },
  noSun: { levers: ['Venus', 'Mars', 'Jupiter', 'Saturn', 'Moon'] }, noCombs: { combs: false }, front: { priority: 'front' }, buildings: { priority: 'buildings' }, deposits: { aim: 'deposits' }, long: { minutes: 50 }, idle: { tendUntil: 1500 },
};
export const NAMES = Object.keys(PLAYERS);
export function run(name, from, cap = CAP) {
  const P = { ...PLAIN, ...PLAYERS[name] }, s = D.fresh(from); if (!from) s.hours = { ...HOURS };
  s.priority = P.priority; for (let go = true; go; ) { go = false; const p = P.jelly.slice().sort((a, b) => s.queen[a] - s.queen[b])[0]; go = D.act(s, { type: 'jelly', p }); }
  const rows = [], habits = ['Sun', 'Saturn', 'Moon', 'Sun']; let n = 0;
  while (!s.fallen && s.time < cap) {
    if (s.time < (P.tendUntil ?? Infinity)) {
      if (P.combs) for (let go = true; go; ) { go = false; const best = D.held(s).filter((k) => s.cells[k].yield > 1 && D.combAsks(s, k) < D.workers(s) * 0.5).map((k) => ({ k, g: D.combGain(s, k) })).sort((a, b) => b.g - a.g)[0]; if (best && best.g > 0) go = D.act(s, { type: 'comb', k: best.k }); }
      for (;;) { const p = P.levers.slice().sort((a, b) => D.priceOf(s, a, Math.max(0, s.levels[a] - (P.bias[a] || 0))) - D.priceOf(s, b, Math.max(0, s.levels[b] - (P.bias[b] || 0))))[0]; if (!D.act(s, { type: 'raise', p })) break; }
      for (const p of D.TRAINERS) if (s.levels[p] > 0 && !D.standing(s, p)) { const k = D.freeCell(s); if (k) D.act(s, { type: 'move', p, k }); }
      s.aim = P.aim;
    }
    s.own = habits[n % 4]; const from2 = { t: s.time, taken: s.tally.taken, lost: s.tally.lost, wax: s.tally.waxHoney, made: s.tally.made };
    for (let i = 0; i < P.minutes * 60 && !s.fallen; i += DT) { if (i % 60 === 0) for (const p in P.shares) s.want[p] = Math.max(2, Math.floor(P.shares[p] * s.bees)); D.step(s, DT); }
    s.hours[s.own] += P.minutes / 60; s.own = null; n++;
    const p = D.plan(s); rows.push([clock(s.time), D.held(s).length, D.toHer(s), Math.floor(s.bees), fmt(p.rate) + '/s', 'wax ' + Math.round(100 * (s.tally.waxHoney - from2.wax) / (s.tally.made - from2.made)) + '%', fmt(s.honey), D.PLANETS.map((x) => s.levels[x]).join('/'), D.TRAINERS.map((x) => s.trained[x]).join('/'), `+${s.tally.taken - from2.taken} -${s.tally.lost - from2.lost}`, Math.max(...D.held(s).map((k) => s.cells[k].level)), p.lead ? (p.best / p.rec[p.lead]).toFixed(1) : '-']);
  }
  return { s, rows };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const head = ['time', 'ground', 'toHer', 'bees', 'honey', 'wax', 'hand', 'S/V/J/M/Sa/Mo', 'V/J/M/Sa/Mo', 'cells', 'top', 'lead×'];
  if (names[0] === 'full') { const { s, rows } = run(names[1]); console.log(head.join('\t')); for (const r of rows) console.log(r.join('\t')); console.log(s.fallen ? `falls ${clock(s.fallenAt)}` : 'stands', 'lost', s.tally.lost, 'wax honey', (100 * s.tally.waxHoney / s.tally.made).toFixed(1) + '%', 'stalled', clock(s.tally.stalled)); if (s.fallen) { const r2 = run(names[1], s).s; console.log('retake', r2.fallen ? clock(r2.fallenAt) : 'stands', (r2.time / s.fallenAt).toFixed(2), 'lost', r2.tally.lost); } }
  else for (const n of names.length ? names : Object.keys(PLAYERS)) { const { s } = run(n); console.log(n.padEnd(11), s.fallen ? clock(s.fallenAt) : `stands ${D.toHer(s)} from her heart, ${D.held(s).length} cells`, ' lost', s.tally.lost, ' bees', fmt(s.bees), ' wax', (100 * s.tally.waxHoney / s.tally.made).toFixed(1) + '%', ' stalled', clock(s.tally.stalled), ' by strike/magic', s.tally.byStrike + '/' + s.tally.byMagic, ' ahead', s.tally.ahead); }
}
