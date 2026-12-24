// PROTOTYPE, throwaway. Scripted players over sim.js. node players.mjs [full] <name…> [--T path=value …] [--ab Sun=0,Mars=1 …] [--cap hours]
import './sim.js';
const D = globalThis.DH, { T } = D;
let DT = 5, CAP = 8 * 3600; const AB = {}; let ONLY = null;
const args = process.argv.slice(2), names = [];
export const set = (p, v) => { const ks = p.split('.'); let o = T; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = v; };
for (let i = 0; i < args.length; i++) if (args[i] === '--T') { const [p, v] = args[++i].split('='); set(p, JSON.parse(v)); } else if (args[i] === '--ab') for (const x of args[++i].split(',')) { const [p, n] = x.split('='); AB[p] = +n; } else if (args[i] === '--only') { const [p, n] = args[++i].split('='); ONLY = [p, +n]; } else if (args[i] === '--dt') DT = +args[++i]; else if (args[i] === '--cap') CAP = +args[++i] * 3600; else names.push(args[i]);
export const START = { hours: { Sun: 14, Moon: 2, Saturn: 2, Mercury: 2, Venus: 2, Mars: 2, Jupiter: 2 }, queen: { Jupiter: 1, Mars: 1, Sun: 1 } };
export const clock = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
const fmt = (n) => (n < 1e4 ? Math.round(n) : n.toExponential(1)), ALL = D.PLANETS;
// The plain player follows the author's round 2: every building evenly, everything on "All", the cheapest first, combs that gain, abilities as soon as they can be paid for.
const HIS = { jelly: ['Moon', 'Venus', 'Sun', 'Jupiter'] };
const PLAIN = { bias: {}, combs: true, priority: 'buildings', first: ['Venus'], jelly: ['Moon', 'Venus', 'Saturn', 'Mercury'], picks: { Sun: 0, Venus: 0, Jupiter: 0, Mars: 0, Saturn: 0, Moon: 0, Mercury: 0 }, order: ['Venus', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Saturn'], aim: 'wide', minutes: 25, levers: ALL };
// follow: puts the Armoury and the Shrine up to `follow` levels apart, by which class leads on the front.
const PLAYERS = {
  plain: {}, allEven: { first: [] }, follow: { follow: 2 }, against: { follow: -2 }, leanS: { bias: { Mars: 2, Moon: -1 } }, leanM: { bias: { Moon: 2, Mars: -1 } },
  noPollen: { levers: ALL.filter((p) => p !== 'Mercury'), picks: null }, noPicks: { picks: null }, skipM: { levers: ALL.filter((p) => p !== 'Moon') }, skipS: { levers: ALL.filter((p) => p !== 'Mars') }, noSaturn: { levers: ALL.filter((p) => p !== 'Saturn') },
  his: HIS, hisEven: { ...HIS, first: [] }, hisFollow: { ...HIS, follow: 2 }, hisAgainst: { ...HIS, follow: -2 }, hisS: { ...HIS, bias: { Mars: 2, Moon: -2 } }, hisM: { ...HIS, bias: { Moon: 2, Mars: -2 } }, hisFar: { ...HIS, follow: 4 }, hisBoth: { ...HIS, arms: 0, first: ['Venus', 'Saturn', 'Mars', 'Moon'] }, hisArms: { ...HIS, first: [], arms: 1, follow: 2 }, hisArmsNot: { ...HIS, first: [], arms: -1, follow: -2 }, hisHeart: { ...HIS, aim: 'heart' }, hisPollen: { ...HIS, first: ['Mercury'] }, author: { jelly: ['Moon', 'Venus', 'Saturn', 'Mercury', 'Sun'] }, noFirst: { ...HIS, first: [] }, hisSkipM: { ...HIS, levers: ALL.filter((p) => p !== 'Moon') }, hisSkipS: { ...HIS, levers: ALL.filter((p) => p !== 'Mars') }, heart: { aim: 'heart' }, deposits: { aim: 'deposits' }, front: { priority: 'front' }, scouts: { first: ['Mercury'] }, jWar: { jelly: ['Moon', 'Mars', 'Moon', 'Mars'] }, jHoney: { jelly: ['Sun', 'Venus', 'Sun', 'Venus'] }, noCombs: { combs: false }, idle: { tendUntil: 1500 },
};
export const NAMES = Object.keys(PLAYERS);
export function setup(from) { const s = D.fresh(from); if (!from) { s.hours = { ...START.hours }; Object.assign(s.queen, START.queen); } return s; }
export function tend(s, P) {
  if (P.combs) for (let go = true; go; ) { go = false; const best = D.held(s).filter((k) => s.cells[k].yield > 1 && D.combAsks(s, k) < D.workers(s) * 0.4).map((k) => ({ k, g: D.combGain(s, k) })).sort((a, b) => b.g - a.g)[0]; if (best && best.g > 0) go = D.act(s, { type: 'comb', k: best.k }); }
  const bias = { ...P.bias };
  if (P.follow) { const n = D.plan(s).front.reduce((a, k) => a + Math.sign(D.rating(s, k, 'Mars') - D.rating(s, k, 'Moon')), 0); if (n) { bias.Moon = P.follow / 2 * Math.sign(n); bias.Mars = -bias.Moon; } }
  for (;;) { const p = P.levers.slice().sort((a, b) => D.priceOf(s, a, Math.max(0, s.levels[a] - (bias[a] || 0))) - D.priceOf(s, b, Math.max(0, s.levels[b] - (bias[b] || 0))))[0]; if (!D.act(s, { type: 'raise', p })) break; }
  for (const p of D.TRAINERS) if (s.levels[p] > 0 && !D.standing(s, p)) { const k = D.freeCell(s); if (k) D.act(s, { type: 'move', p, k }); }
  // arms: nurses first, then whichever arm the front turns less (or more, for -1).
  if (P.arms) { const n = D.plan(s).front.reduce((a, k) => a + D.rating(s, k, 'Mars') - D.rating(s, k, 'Moon'), 0) * P.arms; s.first = { Venus: true, Saturn: true, Moon: n > 0, Mars: n < 0 }; }
  s.aim = P.aim;
  // --only Mars=1: that ability alone, given once its building is at the level for it.
  if (ONLY) { const [p, i] = ONLY; if (s.levels[p] >= T.pollen.at) s.abilities[p] = i < 0 ? [] : [i]; } else if (P.picks) { for (const p of P.order) { const i = AB[p] ?? P.picks[p]; if (i >= 0 && !s.abilities[p].length) D.act(s, { type: 'ability', p, i }); } for (const p of s.both) if (s.abilities[p].length === 1) D.act(s, { type: 'ability', p, i: 1 - s.abilities[p][0] }); }
}
export function run(name, from, cap = CAP) {
  const P = { ...PLAIN, ...PLAYERS[name] }, s = setup(from);
  s.priority = P.priority; for (const p of P.first) s.first[p] = true; let j = 0; while (D.act(s, { type: 'jelly', p: P.jelly[j % P.jelly.length] })) j++;
  const rows = [], got = [], habits = ['Sun', 'Saturn', 'Mercury', 'Sun']; let n = 0;
  while (!s.fallen && s.time < cap) {
    if (s.time < (P.tendUntil ?? Infinity)) { const b = JSON.stringify(s.abilities); tend(s, P); if (JSON.stringify(s.abilities) !== b) got.push(clock(s.time)); }
    s.own = habits[n % 4]; const f = { taken: s.tally.taken, lost: s.tally.lost, wax: s.tally.waxHoney, made: s.tally.made, pollen: s.tally.pollen };
    for (let i = 0; i < P.minutes * 60 && !s.fallen; i += DT) D.step(s, DT);
    s.hours[s.own] += P.minutes / 60; s.own = null; n++;
    const p = D.plan(s); rows.push([clock(s.time), D.held(s).length, D.toHer(s), Math.floor(s.bees), fmt(p.rate) + `(${Math.round(100 * p.rate / p.full)}%)`, 'wax ' + Math.round(100 * (s.tally.waxHoney - f.wax) / (s.tally.made - f.made)) + '%', fmt(s.honey), D.PLANETS.map((x) => s.levels[x]).join('/'), D.TRAINERS.map((x) => s.trained[x] + (s.trained[x] < D.roomOf(s, x) ? '<' : '')).join('/'), `+${s.tally.taken - f.taken} -${s.tally.lost - f.lost}`, `pol +${(s.tally.pollen - f.pollen).toFixed(0)} =${s.pollen.toFixed(0)}`, `ab ${D.PLANETS.reduce((a, x) => a + s.abilities[x].length, 0)}`]);
  }
  return { s, rows, got };
}
export const line = (n, { s, got }) => `${n.padEnd(9)} ${s.fallen ? clock(s.fallenAt) : `stands ${D.toHer(s)} away`} lost ${s.tally.lost} bees ${fmt(s.bees)} wax ${(100 * s.tally.waxHoney / s.tally.made).toFixed(0)}% S/M ${s.tally.byStrike}/${s.tally.byMagic} pollen ${s.tally.pollen.toFixed(0)} abilities at ${got.join(' ')}`;
if (import.meta.url === `file://${process.argv[1]}`) {
  if (names[0] === 'full') { const x = run(names[1]); for (const r of x.rows) console.log(r.join('\t')); console.log(line(names[1], x)); if (x.s.fallen) { const y = run(names[1], x.s); console.log('retake', line('', y), (y.s.time / x.s.fallenAt).toFixed(2)); } }
  else for (const n of names) console.log(line(n, run(n)));
}
