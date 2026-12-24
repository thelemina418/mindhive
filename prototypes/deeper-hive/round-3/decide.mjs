// PROTOTYPE, throwaway. In round 3 w counts stone and bulwark, r veiled and shrouded. node decide.mjs <sim.js> <aim> <jelly,…> [path=value …] : at each tending of an even run, is the Armoury or the Shrine the better buy?
// Two copies of the hive, one given two Armoury levels, the other two Shrine levels, play the same session; what each is worth is her ground worn down.
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
await import(pathToFileURL(resolve(process.argv[2])).href); const D = globalThis.DH, aim = process.argv[3] || 'wide', JELLY = (process.argv[4] || 'Moon,Sun,Jupiter,Mars,Venus').split(','), DT = 5;
for (const a of process.argv.slice(5)) { const [p, v] = a.split('='), ks = p.split('.'); let o = D.T; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = +v; }
const LEV = D.PLANETS, s = D.fresh(); s.hours = { Sun: 14, Moon: 2, Saturn: 2, Mercury: 2, Venus: 2, Mars: 2, Jupiter: 2 }; Object.assign(s.queen, { Jupiter: 1, Mars: 1, Sun: 1 }); s.first = { Venus: true }; s.priority = 'buildings';
for (const p of JELLY) D.act(s, { type: 'jelly', p });
// Her ground, each cell counted by how much of its hold is gone, and for round 1 its ward too.
const worn = (z) => D.KEYS.reduce((n, k) => { const c = z.cells[k]; return n + (c.side === 'hive' ? 1 : 1 - (c.hold + (c.ward || 0)) / (c.max + (c.wardMax || 0))); }, 0);
const play = (z) => { for (let i = 0; i < 1500 && !z.fallen; i += DT) D.step(z, DT); return z; };
const out = [];
while (!s.fallen && s.time < 8 * 3600) {
  for (;;) { const p = LEV.slice().sort((a, b) => D.priceOf(s, a) - D.priceOf(s, b))[0]; if (!D.act(s, { type: 'raise', p })) break; } for (const p of ['Venus', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Saturn']) if (!s.abilities[p].length) D.act(s, { type: 'ability', p, i: 0 }); s.aim = aim;
  const w0 = worn(s), got = [null, 'Mars', 'Moon'].map((p) => { const z = structuredClone(s); if (p) z.levels[p] += 2; play(z); return z.fallen ? D.KEYS.length - w0 : worn(z) - w0; });
  const near = D.plan(s).front.map((k) => s.cells[k].kind || (s.cells[k].wardMax ? 'warded' : 'open')), n = {}; for (const x of near.map((x) => ({ stone: 'walled', bulwark: 'walled', veiled: 'warded', shrouded: 'warded' }[x] || 'plain'))) n[x] = (n[x] || 0) + 1;
  const a = got[1] - got[0], m = got[2] - got[0]; out.push({ t: s.time / 3600, a, m, n }); play(s);
}
// Which is better by more than half a cell, and whether it follows the ground: magic where walled leads, strike where it doesn't.
const say = out.map((o) => { const best = Math.abs(o.a - o.m) < 0.5 ? '=' : o.a > o.m ? '♂' : '☽', w = o.n.walled || 0, r = (o.n.warded || 0); return `${best}${w}/${r}/${(o.n.plain || o.n.open || 0)}(${o.a.toFixed(1)},${o.m.toFixed(1)})`; });
const c = (x) => say.filter((y) => y[0] === x).length;
console.log(`${process.argv.slice(2).join(' ')}  fell ${s.fallen ? (s.fallenAt / 3600).toFixed(2) : 'no'}  ♂ ${c('♂')} ☽ ${c('☽')} = ${c('=')}\n   ${say.join(' ')}`);
