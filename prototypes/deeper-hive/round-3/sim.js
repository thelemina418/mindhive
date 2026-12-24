// PROTOTYPE, throwaway. The deeper hive (docs/design/deeper-hive-ledger.md), round 3: Samael, with scouts, pollen, abilities and ratings. Pure: no DOM, no clock, no randomness.
// The page and the scripted players call step() once a played second and act() with tending actions. Sets globalThis.DH.
(function (root) {
  // Every number the prototype may tune.
  const T = {
    start: { bees: 20, honey: 900, ground: 3, jelly: 61, near: 2 },
    // A building's level: its bees' work × work^level, room for its bees, how fast it trains, and what the next costs. `level` counts practice's free levels; the price does not.
    level: { sun: 1.155, work: 1.08, room: 5, roomGrowth: 1.36, train: 20, trainGrowth: 1.2, price: 120, priceGrowth: 3.5 },
    // Crowding: the first bees at a place work in full, the rest at `rest`. Places: workers to a cell, soldiers to an edge, builders to a cell, chandlers to a cell.
    // This share of the bees always stays workers: training waits rather than take them.
    keep: 0.4, pure: 0.95,
    crowd: { rest: 0.25, workers: 4, soldiers: 4, builders: 2, chandlers: 3, melissae: 8 },
    // A cell's level strengthens what happens on it × cell.gives^level, and takes builders cell.work × cell.growth^level. A cell in the priority is treated as `ahead` levels lower.
    cell: { gives: 1.16, under: 1.07, work: 300, growth: 1.55, ahead: 4 },
    // Pollen: a marked cell of hers holds `store` × growth^depth, won when it is taken. While it is still hers, scouts within `reach` of your ground bring pollen from it without end, `scouts` places a cell.
    // An ability costs `price` × dearer for each one the hive has, and is offered at building level `at`.
    pollen: { share: 0.14, store: 3, growth: 1.08, rate: 0.0003, scouts: 3, reach: 2, price: 5, dearer: 2, at: 5 },
    honey: 0.1, hatch: 0.003, nurse: 0.00012, build: 1, strike: 1, magic: 0.9, lay: 0.12,
    comb: { asks: 5, dearer: 2.6, honey: 1.3 },
    // Her ground: one hold a cell, by depth, and what it heals a second.
    hold: { base: 5000, growth: 1.38, heart: 2.5, recover: 0.0025, back: 0.5 },
    // Ratings: the percent of strike (S) and of magic (M) a class of cell turns away.
    classes: {
      plain: { name: 'Plain', S: 0, M: 0 }, stone: { name: 'Stone', S: 90, M: 0 }, veiled: { name: 'Veiled', S: 0, M: 90 },
      bulwark: { name: 'Bulwark', S: 97, M: 25 }, shrouded: { name: 'Shrouded', S: 25, M: 97 }, heart: { name: 'Guarded', S: 50, M: 50 },
    },
    // Raids: `every` seconds, × quicken a step of alarm; 1 husk and one more each `more` steps, each taking `takes` × harder^alarm wax. A husk flies `fly` seconds.
    raid: { every: 240, quicken: 0.98, more: 2, takes: 70, harder: 1.55, fly: 25 },
    // Wax: a cell holds `holds` husks' worth. Each wax costs honey, dearer with her alarm.
    wax: { holds: 3, honey: 2, dearer: 1.12 },
    jelly: { price: 5, growth: 1.6, gives: 3 },
    bounty: { first: 130, again: 25 },
    own: 1.5, breather: 2,
    planetLevels: [0.5, 1.5, 3, 5, 8, 12, 17], sunLevels: [0.5, 2, 5.5, 9, 15.5, 24, 34],
    demons: { Malphas: 'holds half as much again', Buer: 'her cells beside it recover twice as fast', Bael: 'only the first soldier at each edge strikes in full', Vepar: 'sends a husk of its own with every raid', Amdusias: 'while he stands within three of your ground, her alarm is two higher' },
  };
  const LEVERS = {
    Sun: { sym: '☉', building: 'Heart', bee: 'worker', bees: 'workers', does: 'honey' },
    Venus: { sym: '♀', building: 'Nursery', bee: 'nurse', bees: 'nurses', does: 'hatching' },
    Jupiter: { sym: '♃', building: 'Lodge', bee: 'builder', bees: 'builders', does: 'raising cells' },
    Mars: { sym: '♂', building: 'Armoury', bee: 'soldier', bees: 'soldiers', does: 'strike' },
    Saturn: { sym: '♄', building: 'Chandlery', bee: 'chandler', bees: 'chandlers', does: 'wax' },
    Moon: { sym: '☽', building: 'Shrine', bee: 'melissa', bees: 'melissae', does: 'magic' },
    Mercury: { sym: '☿', building: 'Dance floor', bee: 'scout', bees: 'scouts', does: 'finding pollen' },
  };
  // One of two at level `pollen.at`, for this hive.
  const ABILITIES = {
    Sun: [['Rich ground', 'deposits give half as much again'], ['Open meadow', 'every cell that is not a deposit gives three times the honey']],
    Venus: [['Brood song', 'bees hatch a third again as fast'], ['Quick studies', 'every building has room for a third more bees, and only a quarter of the hive must stay workers']],
    Jupiter: [['Foundations', 'each level under a building strengthens its bees by 1.5% more'], ['Scaffolding', 'a cell you take starts as high as the best of yours beside it']],
    Mars: [['Spearhead', 'soldiers strike twice as hard at the first cell of their aim'], ['Rams', 'strike ratings count half']],
    Saturn: [['Thick wax', 'cells hold twice the wax, and a husk takes a quarter less'], ['Burning wax', 'a husk that dies on your wax burns an eighth off the hold of every cell of hers beside it']],
    Moon: [['Choir', 'melissae past the first eight at a cell do half the work, not a quarter'], ['Unveiling', 'where melissae work, strike ratings count for nothing']],
    Mercury: [['Full baskets', 'a scout brings three times the pollen'], ['Waggle dance', 'soldiers and melissae do half as much again where scouts are at work']],
  };
  const PLANETS = Object.keys(LEVERS), TRAINERS = PLANETS.slice(1);

  // Samael's formation and first five demon sites, as src/engine/formations.ts draws them.
  const ART = ['. . . . . . . . . . . . . . o o o', ' . . . . . . . . o . . . . o o . @', '. . . . . . . . o . . . . o o', ' . . . . . . . o . . . . o o', '. o o o o o o o . . . . o o', ' o o o o o o o o o o o o o', 'H o o o o o o o o o o o', ' o o o o o o o o o o o o o', '. o o o o o o . . . . . o o', ' . . . . o . . . . . . . o o', '. . . . o . . . . . . . . o o', ' . . . o . . . . . . . . . o o . o', '. . . . . . . . . . . . . . o o o'];
  const DEMONS = { '12,-1': 'Amdusias', '12,5': 'Vepar', '7,-1': 'Buer', '14,-3': 'Bael', '17,-6': 'Malphas' };
  const DEMON_CLASS = { '12,-1': 'bulwark', '12,5': 'bulwark', '7,-1': 'shrouded', '14,-3': 'bulwark', '17,-6': 'heart' };
  const HEART = '0,0', KEYS = [], QR = {};
  let HER = null;
  ART.forEach((row, i) => [...row].forEach((ch, p) => {
    if (ch === ' ' || ch === '.') return;
    const r = i - 6, q = (p - r) / 2, k = `${q},${r}`;
    KEYS.push(k); QR[k] = { q, r }; if (ch === '@') HER = k;
  }));
  const NB = {};
  for (const k of KEYS) NB[k] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].map(([a, b]) => `${QR[k].q + a},${QR[k].r + b}`).filter((n) => QR[n]);
  const field = (from) => { const d = { [from]: 0 }, q = [from]; for (let i = 0; i < q.length; i++) for (const n of NB[q[i]]) if (d[n] == null) { d[n] = d[q[i]] + 1; q.push(n); } return d; };
  const GD = {}; for (const k of KEYS) GD[k] = field(k);
  const DEPTH = GD[HEART], TO_HER = GD[HER];
  const hash = (k, salt) => { let h = 2166136261 ^ salt; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const START_TO_HER = Math.min(...KEYS.filter((k) => DEPTH[k] <= T.start.near).map((k) => TO_HER[k]));

  const has = (s, p, i) => s.abilities[p].includes(i);
  const table = (p) => (p === 'Sun' ? T.sunLevels : T.planetLevels);
  const freeLevels = (s, p) => table(p).filter((h) => (p === 'Sun' ? PLANETS.reduce((n, x) => n + (s.hours[x] || 0), 0) : s.hours[p] || 0) >= h).length;
  // The level a building works at: raised, plus practice's (half again in its own session). Nothing before it is raised once.
  const free = (s, p) => freeLevels(s, p) * (s.own === p ? T.own : 1);
  const acts = (s, p) => (s.levels[p] < 1 ? 0 : s.levels[p] + free(s, p));
  const jellyX = (s, p) => Math.pow(T.jelly.gives, s.queen[p]);
  const cellX = (s, k) => Math.pow(T.cell.gives, s.cells[k].level);
  const standing = (s, p) => p === 'Sun' || (s.levels[p] > 0 && s.cells[s.at[p]].side === 'hive');
  // A cell's level under a building strengthens its bees; the Shrine's in full, for melissae work from it.
  const underOf = (s, p) => (p === 'Sun' ? T.cell.under : (p === 'Moon' ? T.cell.gives : T.cell.under) + (has(s, 'Jupiter', 0) ? 0.015 : 0));
  // What one bee of a planet's does, × its building's level, its cell's level and the jelly.
  const workX = (s, p) => Math.pow(p === 'Sun' ? T.level.sun : T.level.work, acts(s, p)) * jellyX(s, p) * Math.pow(underOf(s, p), s.cells[p === 'Sun' ? HEART : s.at[p] || HEART].level);
  const roomOf = (s, p) => (standing(s, p) && s.levels[p] > 0 ? Math.floor((has(s, 'Venus', 1) ? 4 / 3 : 1) * T.level.room * Math.pow(T.level.roomGrowth, s.levels[p] + freeLevels(s, p) - 1)) : 0); // not the session's own half: bees trained for it would have no room after
  const trainEvery = (s, p) => T.level.train / Math.pow(T.level.trainGrowth, acts(s, p) - 1);
  const keepOf = (s) => (has(s, 'Venus', 1) ? 0.25 : T.keep);
  const priceOf = (s, p, n) => Math.round(T.level.price * Math.pow(T.level.priceGrowth, n == null ? s.levels[p] : n));
  const wantOf = (s, p) => (s.want[p] === 'all' ? roomOf(s, p) : Math.min(s.want[p], roomOf(s, p)));
  const workers = (s) => Math.floor(s.bees) - TRAINERS.reduce((n, p) => n + s.trained[p], 0);
  // Workers training may still take, and how many of a kind there will be once it has.
  const spare = (s) => Math.max(0, workers(s) - Math.max(1, Math.ceil(keepOf(s) * Math.floor(s.bees))));
  const reachOf = (s, p) => Math.min(wantOf(s, p), s.trained[p] + spare(s));
  const crowd = (n, places) => Math.min(n, places) + Math.max(0, n - places) * T.crowd.rest;
  const combAsks = (s, k) => Math.round(T.comb.asks * Math.pow(T.comb.dearer, s.cells[k].comb));
  const jellyPrice = (s, p) => T.jelly.price * Math.pow(T.jelly.growth, s.queen[p]);
  const built = (s) => { const b = {}; for (const p of TRAINERS) if (s.levels[p] > 0) b[s.at[p]] = p; return b; };
  const held = (s) => KEYS.filter((k) => s.cells[k].side === 'hive');
  const toHer = (s) => Math.min(...held(s).map((k) => TO_HER[k]));
  const roused = (s) => KEYS.filter((k) => s.cells[k].side === 'shell' && s.cells[k].demon === 'Amdusias' && KEYS.some((h) => s.cells[h].side === 'hive' && GD[k][h] <= 3)).length * 2;
  const alarm = (s) => Math.max(0, START_TO_HER - toHer(s)) + roused(s);
  const takes = (s, a) => T.raid.takes * Math.pow(T.raid.harder, a == null ? alarm(s) : a) * (has(s, 'Saturn', 0) ? 0.75 : 1);
  const waxHolds = (s) => T.wax.holds * (has(s, 'Saturn', 0) ? 2 : 1);
  const raidEvery = (s, a) => T.raid.every * Math.pow(T.raid.quicken, a == null ? alarm(s) : a);
  const raidSize = (s, a) => 1 + Math.floor((a == null ? alarm(s) : a) / T.raid.more);
  const waxPrice = (s) => T.wax.honey * Math.pow(T.wax.dearer, alarm(s));

  function fresh(from) {
    const zero = () => Object.fromEntries(PLANETS.map((p) => [p, 0]));
    const cells = {};
    const ground = KEYS.filter((k) => DEPTH[k] > T.start.near && hash(k, 9) >= 0.18).sort((a, b) => DEPTH[a] - DEPTH[b] || hash(a, 3) - hash(b, 3)).slice(0, T.start.ground);
    for (const k of KEYS) {
      const demon = DEMONS[k] || null, roll = hash(k, 9), near = DEPTH[k] <= T.start.near;
      const max = T.hold.base * Math.pow(T.hold.growth, DEPTH[k]) * (k === HER ? T.hold.heart : 1) * (demon === 'Malphas' ? 1.5 : 1);
      const mine = near || ground.includes(k);
      cells[k] = { side: mine ? 'hive' : 'shell', max, hold: mine ? 0 : max, kind: kindOf(k), pollen: mine ? 0 : pollenAt(k), byS: 0, byM: 0, demon, yield: near || k === HER || demon ? 1 : roll < 0.05 ? 8 : roll < 0.18 ? 4 : 1, level: 0, work: 0, comb: 0, wax: mine && k !== HEART ? T.raid.takes : 0, lost: 0 };
    }
    return {
      v: 1, attempt: from ? from.attempt + 1 : 1, time: 0, cells, honey: T.start.honey, bees: T.start.bees, hours: from ? from.hours : zero(),
      own: null, jelly: from ? from.jelly : T.start.jelly, queen: from ? from.queen : zero(), falls: from ? from.falls : [],
      levels: { ...zero(), Sun: 0 }, at: {}, trained: zero(), training: zero(), want: Object.fromEntries(TRAINERS.map((p) => [p, 'all'])), first: {}, pollen: 0, abilities: Object.fromEntries(PLANETS.map((p) => [p, []])), both: from ? from.both : ['Moon'],
      aim: 'wide', line: null, priority: 'deposits', raid: T.raid.every, husks: [], next: 1, fallen: false, fallenAt: null,
      tally: { made: 0, spent: 0, waxHoney: 0, hatched: 0, taken: 0, lost: 0, raids: 0, husks: 0, died: 0, cellLevels: 0, byStrike: 0, byMagic: 0, ahead: 0, combBees: 0, stalled: 0, pollen: 0, scouted: 0, burned: 0 }, lastTaken: 0, log: [],
    };
  }

  // The shortest way over her ground to the beeline's end, from the hive's.
  const lineNext = (s) => {
    if (s.aim !== 'line' || !s.line || s.cells[s.line].side === 'hive') return null;
    const d = GD[s.line];
    return KEYS.filter((k) => s.cells[k].side === 'shell' && NB[k].some((n) => s.cells[n].side === 'hive')).sort((a, b) => d[a] - d[b] || s.cells[a].hold - s.cells[b].hold)[0] || null;
  };

  // Everything the hive does this second, from the state alone.
  function plan(s) {
    const b = built(s), mine = held(s), a = alarm(s), P = {};
    for (const p of PLANETS) P[p] = workX(s, p);
    const on = (p) => (standing(s, p) ? s.trained[p] : 0);
    // Workers: fill the places of the richest cells first, then crowd the richest in proportion to what they give.
    const honeyOf = (k) => s.cells[k].yield * (s.cells[k].yield > 1 ? (has(s, 'Sun', 0) ? 1.5 : 1) : has(s, 'Sun', 1) ? 3 : 1) * Math.pow(T.comb.honey, s.cells[k].comb) * cellX(s, k);
    const ground = mine.filter((k) => !b[k]).map((k) => ({ k, v: honeyOf(k), n: 0 })).sort((x, y) => y.v - x.v || (x.k < y.k ? -1 : 1));
    let left = Math.max(0, workers(s)), honey = 0;
    for (const g of ground) { g.n = Math.min(left, T.crowd.workers); left -= g.n; honey += g.n * g.v; if (left <= 0) break; }
    const crowded = Math.max(0, left);
    if (crowded > 0) { const deposits = ground.filter((g) => g.v > 0).slice(0, 7), sum = deposits.reduce((n, g) => n + g.v, 0); for (const g of deposits) { const n = crowded * g.v / sum; g.n += n; honey += n * g.v * T.crowd.rest; } }
    const rate = honey * T.honey * P.Sun, full0 = ground.reduce((n, g) => n + T.crowd.workers * g.v, 0) * T.honey * P.Sun, places = ground.length * T.crowd.workers;
    const hatch = (T.hatch * jellyX(s, 'Venus') + on('Venus') * T.nurse * P.Venus) * (has(s, 'Venus', 0) ? 4 / 3 : 1);
    // The front. Her husks never strike the Heart or the six cells round it, so an attempt can always begin again from them.
    const front = [], edges = {}, near = [];
    for (const k of KEYS) if (s.cells[k].side === 'shell') { const e = NB[k].filter((n) => s.cells[n].side === 'hive'); if (e.length) { front.push(k); edges[k] = e; } }
    const mineFront = mine.filter((k) => DEPTH[k] > T.start.near && NB[k].some((n) => s.cells[n].side === 'shell'));
    // Two arms on one hold. Soldiers strike only cells that touch the hive's, over its edges; melissae reach two deep, with places at a cell and no edges.
    const far = {}, ring = front.slice(); for (const k of front) far[k] = 1; for (let i = 0; i < ring.length; i++) for (const n of NB[ring[i]]) if (s.cells[n].side === 'shell' && !far[n]) { far[n] = far[ring[i]] + 1; ring.push(n); }
    const reach = new Set(ring.filter((k) => far[k] <= 2));
    // Scouts: the richest marked cells within their flight, `scouts` places each, the rest crowding.
    const flight = T.pollen.reach, marked = ring.filter((k) => far[k] <= flight && s.cells[k].pollen > 0).sort((x, y) => s.cells[y].pollen - s.cells[x].pollen || (x < y ? -1 : 1)), scouted = {}, carry = {};
    let sc = on('Mercury'); for (const k of marked) { if (sc <= 0) break; scouted[k] = Math.min(sc, T.pollen.scouts); sc -= scouted[k]; }
    if (sc > 0) for (const k of marked) scouted[k] += sc / marked.length * T.crowd.rest;
    for (const k in scouted) carry[k] = scouted[k] * T.pollen.rate * P.Mercury * (has(s, 'Mercury', 0) ? 3 : 1);
    const danced = (k) => (scouted[k] && has(s, 'Mercury', 1) ? 1.5 : 1), unveil = has(s, 'Moon', 1), sentM = {};
    let spear = null;
    const thruS = (k) => (unveil && sentM[k] > 0 ? 1 : through(s, k, 'Mars')) * danced(k) * (k === spear ? 2 : 1), thruM = (k) => through(s, k, 'Moon') * danced(k);
    const each = T.strike * P.Mars, eachM = T.magic * P.Moon, rec = {}, full = {}, fullM = {}, touch = new Set(front);
    for (const k of reach) {
      const c = s.cells[k], buer = NB[k].some((n) => s.cells[n].side === 'shell' && s.cells[n].demon === 'Buer');
      rec[k] = c.hold <= 0 ? 0 : c.max * T.hold.recover * (buer ? 2 : 1); // worn to nothing, it stays open until the hive reaches it
      if (touch.has(k)) full[k] = edges[k].reduce((n, e) => n + (c.demon === 'Bael' ? 1 : T.crowd.soldiers) * cellX(s, e), 0) * each * thruS(k);
      fullM[k] = T.crowd.melissae * eachM * thruM(k);
    }
    const herDeposits = KEYS.filter((k) => s.cells[k].side === 'shell' && s.cells[k].yield > 1);
    const dep = (k) => (herDeposits.length ? Math.min(...herDeposits.map((d) => GD[k][d] - s.cells[d].yield / 4)) : DEPTH[k]);
    const next = lineNext(s);
    const by = (f) => (x, y) => (s.aim === 'heart' ? TO_HER[x] - TO_HER[y] : s.aim === 'deposits' ? dep(x) - dep(y) : s.aim === 'line' ? (y === next) - (x === next) : 0) || s.cells[x].hold / f[x] - s.cells[y].hold / f[y] || DEPTH[x] - DEPTH[y] || (x < y ? -1 : 1);
    const order = front.slice().sort(by(full)); if (has(s, 'Mars', 0)) { spear = order[0] || null; if (spear) full[spear] *= 2; }
    const deep = [...reach].filter((k) => !touch.has(k) && s.cells[k].hold > 0).sort(by(fullM)), orderM = front.slice().sort(by(fullM)).concat(deep);
    let sold = on('Mars'), mel = on('Moon'); const strike = {}, posts = {}, sentS = {}, magicX = {};
    const send = (k, n, places) => {
      // n soldiers over k's edges, the strongest first, each edge's places in full, the rest crowding evenly.
      const es = edges[k].slice().sort((x, y) => cellX(s, y) - cellX(s, x)), cap = s.cells[k].demon === 'Bael' ? 1 : places; let r = n, sum = 0; const at = {};
      for (const e of es) { const m = Math.min(r, cap); sum += m * cellX(s, e); r -= m; at[e] = m; }
      if (r > 0) for (const e of es) { sum += (r / es.length) * T.crowd.rest * cellX(s, e); at[e] += r / es.length; }
      return { sum: sum * each * thruS(k), at };
    };
    const sing = (k, n) => (Math.min(n, T.crowd.melissae) + Math.max(0, n - T.crowd.melissae) * (has(s, 'Moon', 0) ? 0.5 : T.crowd.rest)) * eachM * thruM(k);
    const putS = (k, n) => { sentS[k] = (sentS[k] || 0) + n; const g = send(k, sentS[k], T.crowd.soldiers); strike[k] = g.sum; posts[k] = g.at; sold -= n; };
    const putM = (k, n) => { sentM[k] = (sentM[k] || 0) + n; magicX[k] = sing(k, sentM[k]); mel -= n; };
    const bestS = (k) => send(k, on('Mars'), T.crowd.soldiers).sum, bestM = (k) => sing(k, on('Moon'));
    // Unveiling: melissae go first to the turned cells the soldiers would beat once they are there, one to a cell, as many cells as there are soldiers for.
    if (unveil) { let free = sold; for (const k of order.filter((x) => through(s, x, 'Mars') < 0.6)) { const n = (s.cells[k].demon === 'Bael' ? 1 : T.crowd.soldiers) * edges[k].length; if (mel <= 0 || free <= 0) break; sentM[k] = 1; if (send(k, Math.min(free, n), T.crowd.soldiers).sum + sing(k, 1) > rec[k]) { sentM[k] = 0; putM(k, 1); free -= n; } else delete sentM[k]; } }
    // In the aim's order each arm fills its places where it beats what the cell heals, the melissae counting the strike already there.
    for (const k of order) { if (sold <= 0) break; const n = Math.min(sold, (s.cells[k].demon === 'Bael' ? 1 : T.crowd.soldiers) * edges[k].length); if (send(k, n, T.crowd.soldiers).sum > rec[k]) putS(k, n); }
    for (const k of orderM) { if (mel <= 0) break; const n = Math.min(mel, T.crowd.melissae - (sentM[k] || 0)); if (n > 0 && sing(k, n + (sentM[k] || 0)) + (strike[k] || 0) > rec[k]) putM(k, n); }
    // The rest of each arm goes to the first cell of its order the two together can beat.
    if (sold > 0) { const k = order.find((x) => send(x, sold + (sentS[x] || 0), T.crowd.soldiers).sum + (magicX[x] || 0) > rec[x]); if (k) putS(k, sold); }
    if (mel > 0) { const k = orderM.find((x) => sing(x, mel + (sentM[x] || 0)) + (strike[x] || 0) > rec[x]); if (k) putM(k, mel); }
    // Neither alone beats anything: both on one cell, if that is enough.
    if (sold > 0 && mel > 0) { const k = order.find((x) => send(x, sold, T.crowd.soldiers).sum + sing(x, mel) > rec[x]); if (k) { putS(k, sold); putM(k, mel); } }
    const taking = front.filter((k) => (strike[k] || 0) + (magicX[k] || 0) > rec[k]), lead = order[0] || null, best = lead ? bestS(lead) : 0;
    // What each arm could beat alone, with every one of its bees there: what the panel compares them by.
    const beats = { Mars: front.filter((k) => bestS(k) > rec[k]).length, Moon: front.filter((k) => bestM(k) > rec[k]).length };
    // Wax: the weakest cells of the front first, `chandlers` places each, the rest crowding.
    const cap = waxHolds(s) * takes(s), short = mineFront.filter((k) => s.cells[k].wax < cap - 1e-6).sort((x, y) => s.cells[x].wax / cellX(s, x) - s.cells[y].wax / cellX(s, y) || (x < y ? -1 : 1));
    let ch = on('Saturn'); const lay = {}, ea = T.lay * P.Saturn;
    for (const k of short) { if (ch <= 0) break; const n = Math.min(ch, T.crowd.chandlers); lay[k] = n; ch -= n; }
    if (ch > 0 && short.length) for (const k of short) lay[k] += ch / short.length * T.crowd.rest;
    let wax = 0; for (const k in lay) { lay[k] *= ea * cellX(s, k); wax += lay[k]; }
    // Builders: the cell with the least work to its next level, a cell of the priority counted `ahead` levels lower.
    const group = (k) => (s.priority === 'buildings' ? k === HEART || !!b[k] : s.priority === 'front' ? mineFront.includes(k) : s.cells[k].yield > 1);
    const rises = mine.map((k) => ({ k, w: s.cells[k].level - (group(k) ? T.cell.ahead : 0) })).sort((x, y) => x.w - y.w || s.cells[y.k].work - s.cells[x.k].work || DEPTH[x.k] - DEPTH[y.k] || (x.k < y.k ? -1 : 1));
    let bu = on('Jupiter'); const raise = {}; const spots = rises.slice(0, 6);
    for (const r of spots) { if (bu <= 0) break; const n = Math.min(bu, T.crowd.builders); raise[r.k] = n; bu -= n; }
    if (bu > 0) for (const r of spots) raise[r.k] = (raise[r.k] || 0) + bu / spots.length * T.crowd.rest;
    for (const k in raise) raise[k] *= T.build * P.Jupiter;
    return { b, mine, a, P, ground, crowded, rate, hatch, front, edges, mineFront, rec, order, orderM, deep, lead, strike, posts, sentM, magicX, best, taking, beats, each, eachM, lay, wax, waxCap: cap, waxCost: wax * waxPrice(s), raise, next, every: raidEvery(s), takes: takes(s), size: raidSize(s), waiting: sold, waitingM: mel, full: full0, places, scouted, carry, marked, spear, far, pollenRate: Object.values(carry).reduce((a, b) => a + b, 0) };
  }

  // Her ground's class. The shaft is stone, so magic opens it; the neck and the tine to her heart are veiled, so strike does. The lower tine, a dead end, is stone and rich in pollen.
  const x0 = (k) => QR[k].q + QR[k].r / 2;
  const kindOf = (k) => {
    if (k === HER) return 'heart'; if (DEMON_CLASS[k]) return DEMON_CLASS[k]; if (DEPTH[k] <= 3) return 'plain';
    const r = QR[k].r, x = x0(k), roll = hash(k, 29);
    if (x < 8.4) return Math.abs(r) > 2 ? (r < 0 ? 'veiled' : 'stone') : roll < T.pure ? 'stone' : 'plain';
    if (Math.abs(r) <= 1) return roll < T.pure ? 'veiled' : 'plain';
    return r < 0 ? (r <= -4 && roll < 0.6 ? 'shrouded' : 'veiled') : r >= 4 && roll < 0.6 ? 'bulwark' : 'stone';
  };
  const pollenAt = (k) => (k === HER ? 0 : (x0(k) > 11.5 && QR[k].r > 2 ? hash(k, 47) < 0.6 : DEMONS[k] ? true : hash(k, 47) < T.pollen.share) ? T.pollen.store * Math.pow(T.pollen.growth, DEPTH[k]) * (DEMONS[k] ? 2 : 1) : 0);
  // The rating a cell turns an arm ('Mars' or 'Moon') by, and the share that gets through.
  const rating = (s, k, arm) => T.classes[s.cells[k].kind][arm === 'Mars' ? 'S' : 'M'] * (arm === 'Mars' && has(s, 'Mars', 1) ? 0.5 : 1);
  const through = (s, k, arm) => 1 - rating(s, k, arm) / 100;
  const abilityPrice = (s) => Math.round(T.pollen.price * Math.pow(T.pollen.dearer, PLANETS.reduce((n, p) => n + s.abilities[p].length, 0)));

  const cellWork = (s, k) => T.cell.work * Math.pow(T.cell.growth, s.cells[k].level);
  const say = (s, kind, text, k) => { s.log.push({ t: s.time, kind, text, k }); if (s.log.length > 400) s.log.shift(); };
  const nameOf = (s, k) => (k === HER ? 'her heart' : s.cells[k].demon ? s.cells[k].demon : s.cells[k].yield > 1 ? `a deposit ×${s.cells[k].yield}` : 'a cell');

  // `dt` played seconds (the page always 1; the scripted players 5, to run sooner). `s` is changed in place.
  function step(s, dt = 1) {
    const p = plan(s), t = s.tally;
    s.time += dt;
    s.honey += p.rate * dt; t.made += p.rate * dt;
    const was = Math.floor(s.bees); s.bees += p.hatch * dt; t.hatched += Math.floor(s.bees) - was;
    // Each building trains at its own pace, but a free bee goes to the kind furthest behind what is wanted of it, so a quick one can't take them all.
    for (const x of TRAINERS) { const want = wantOf(s, x); if (s.trained[x] > want) s.trained[x] = want; s.training[x] = s.trained[x] < want ? s.training[x] + dt / trainEvery(s, x) : 0; }
    const behind = () => TRAINERS.filter((x) => s.trained[x] < wantOf(s, x)).sort((x, y) => (s.first[y] ? 1 : 0) - (s.first[x] ? 1 : 0) || s.trained[x] / wantOf(s, x) - s.trained[y] / wantOf(s, y))[0];
    for (let x = behind(); x && s.training[x] >= 1 && spare(s) > 0; x = behind()) { s.training[x]--; s.trained[x]++; }
    for (const x of TRAINERS) s.training[x] = Math.min(s.training[x], 1 + dt / trainEvery(s, x));
    for (const k in p.raise) { const c = s.cells[k]; c.work += p.raise[k] * dt; while (c.work >= cellWork(s, k)) { c.work -= cellWork(s, k); c.level++; t.cellLevels++; } }
    for (const k in p.carry) { const got = p.carry[k] * dt; s.pollen += got; t.pollen += got; t.scouted += got; }
    // Wax, as far as the honey covers it.
    const pay = p.waxCost > 0 ? Math.min(1, s.honey / (p.waxCost * dt)) : 0;
    if (pay > 0) { let used = 0; for (const k in p.lay) { const c = s.cells[k], add = Math.min(p.waxCap - c.wax, p.lay[k] * pay * dt); c.wax += add; used += add; } const cost = used * waxPrice(s); s.honey -= cost; t.waxHoney += cost; t.spent += cost; }
    for (const k in p.rec) {
      const c = s.cells[k], a = p.strike[k] || 0, m = p.magicX[k] || 0, touches = p.edges[k];
      const was = c.hold; c.hold = Math.min(c.max, c.hold + (p.rec[k] - a - m) * dt); c.byS += a * dt; c.byM += m * dt;
      if (c.hold >= c.max) { c.byS = 0; c.byM = 0; }
      if (c.hold > 0) continue;
      c.hold = 0;
      if (!touches) { if (was > 0) { t.ahead++; say(s, 'open', `Magic opened ${nameOf(s, k)} ahead of you`, k); } continue; }
      if (has(s, 'Jupiter', 1)) c.level = Math.max(c.level, Math.max(0, ...touches.map((e) => s.cells[e].level)));
      { const got = c.pollen; c.pollen = 0; s.pollen += got; t.pollen += got; }
      c.side = 'hive'; c.wax = Math.min(p.waxCap, takes(s) * 1.01); t.taken++; if (c.byM > c.byS) t.byMagic++; else t.byStrike++; s.lastTaken = s.time;
      say(s, 'took', `Took ${nameOf(s, k)}, mostly by ${c.byM > c.byS ? 'magic' : 'strike'}`, k); c.byS = 0; c.byM = 0;
      if (s.line === k) { s.line = null; s.aim = 'wide'; }
      if (k === HER && !s.fallen) { s.fallen = true; s.fallenAt = s.time; const n = s.falls.length, pay2 = n ? T.bounty.again : T.bounty.first; s.jelly += pay2; s.falls.push(s.time); s.both = [...new Set([...s.both, 'Mercury'])]; s.husks = []; say(s, 'fell', `Samael fell and paid ${pay2} royal jelly`, k); }
    }
    if (s.time - s.lastTaken > 600) t.stalled += dt;
    // Her raids.
    if (!s.fallen) {
      s.raid -= dt;
      const strikeable = p.mineFront.filter((k) => s.cells[k].side === 'hive');
      if (s.raid <= 0 && strikeable.length) {
        s.raid = raidEvery(s); t.raids++;
        const by = strikeable.slice().sort((x, y) => s.cells[x].wax - s.cells[y].wax || TO_HER[x] - TO_HER[y]).slice(0, raidSize(s));
        for (const k of KEYS) if (s.cells[k].side === 'shell' && s.cells[k].demon === 'Vepar') { const at = strikeable.slice().sort((x, y) => GD[k][x] - GD[k][y])[0]; if (at && !by.includes(at)) by.push(at); }
        for (const k of by) s.husks.push({ id: s.next++, k, left: T.raid.fly, of: T.raid.fly });
        t.husks += by.length;
      }
      for (const h of s.husks) h.left -= dt;
      const landed = s.husks.filter((h) => h.left <= 0); s.husks = s.husks.filter((h) => h.left > 0);
      for (const h of landed) {
        const c = s.cells[h.k]; if (c.side !== 'hive') continue;
        const w = takes(s);
        if (c.wax >= w) { c.wax -= w; t.died++; if (has(s, 'Saturn', 1)) for (const n of NB[h.k]) { const e = s.cells[n]; if (e.side === 'shell') { const b = Math.min(e.hold, e.max / 8); e.hold -= b; t.burned += b; } } continue; }
        c.side = 'shell'; c.hold = c.max * T.hold.back; c.wax = 0; c.level = Math.floor(c.level / 2); c.work = 0; c.lost++; t.lost++;
        say(s, 'lost', `She took back ${nameOf(s, h.k)}${p.b[h.k] ? `, and your ${LEVERS[p.b[h.k]].building} stopped` : ''}`, h.k);
      }
    }
  }

  const freeCell = (s) => { const b = built(s); return held(s).filter((k) => k !== HEART && !b[k] && s.cells[k].yield === 1).sort((x, y) => DEPTH[x] - DEPTH[y] || s.cells[y].level - s.cells[x].level)[0] || null; };
  // Tending actions: true if the action was legal and done.
  function act(s, a) {
    if (a.type === 'raise') { let did = false; for (let i = 0; i < (a.n || 1); i++) { const pr = priceOf(s, a.p); if (s.honey < pr) break; if (a.p !== 'Sun' && s.levels[a.p] === 0) { const at = freeCell(s); if (!at) break; s.at[a.p] = at; } s.honey -= pr; s.tally.spent += pr; s.levels[a.p]++; did = true; } return did; }
    if (a.type === 'want') { s.want[a.p] = a.n === 'all' ? 'all' : Math.max(0, a.n); s.trained[a.p] = Math.min(s.trained[a.p], wantOf(s, a.p)); return true; }
    if (a.type === 'first') { s.first = { ...s.first, [a.p]: !s.first[a.p] }; return true; }
    if (a.type === 'ability') { const pr = abilityPrice(s), h = s.abilities[a.p]; if (s.levels[a.p] < T.pollen.at || h.includes(a.i) || s.pollen < pr) return false; s.pollen -= pr; s.abilities = { ...s.abilities, [a.p]: s.both.includes(a.p) ? [...h, a.i] : [a.i] }; return true; }
    if (a.type === 'move') { const b = built(s); if (a.k === HEART || s.cells[a.k].side !== 'hive' || b[a.k]) return false; s.at[a.p] = a.k; return true; }
    if (a.type === 'comb') { const n = combAsks(s, a.k); if (workers(s) <= n || s.cells[a.k].yield <= 1 || s.cells[a.k].side !== 'hive') return false; s.bees -= n; s.tally.combBees += n; s.cells[a.k].comb++; return true; }
    if (a.type === 'aim') { s.aim = a.aim; if (a.aim === 'line') s.line = a.k; else s.line = null; return true; }
    if (a.type === 'priority') { s.priority = a.to; return true; }
    if (a.type === 'jelly') { const pr = jellyPrice(s, a.p); if (s.jelly < pr) return false; s.jelly -= pr; s.queen[a.p]++; return true; }
    return false;
  }
  // The honey a second if the comb on k were a level higher, less now's: its bees given up.
  const combGain = (s, k) => { const z = { ...s, bees: s.bees - combAsks(s, k), cells: { ...s.cells, [k]: { ...s.cells[k], comb: s.cells[k].comb + 1 } } }; return plan(z).rate - plan(s).rate; };
  // The same comb's gain once there are bees enough: every full-strength place taken, before and after.
  const combFull = (s, k) => { const z = { ...s, cells: { ...s.cells, [k]: { ...s.cells[k], comb: s.cells[k].comb + 1 } } }; return plan(z).full - plan(s).full; };
  const withLevel = (s, p, n) => ({ ...s, levels: { ...s.levels, [p]: s.levels[p] + n }, at: s.at[p] || p === 'Sun' ? s.at : { ...s.at, [p]: freeCell(s) || HEART } });

  root.DH = { T, LEVERS, PLANETS, TRAINERS, KEYS, QR, NB, GD, DEPTH, TO_HER, HEART, HER, fresh, plan, step, act, held, toHer, alarm, takes, raidEvery, raidSize, waxPrice, freeLevels, free, acts, jellyX, cellX, workX, roomOf, trainEvery, priceOf, wantOf, workers, combAsks, combGain, jellyPrice, built, standing, cellWork, withLevel, nameOf, freeCell, table, through, rating, kindOf, spare, reachOf, keepOf, underOf, has, combFull, abilityPrice, ABILITIES, CLASSES: T.classes, wornOut: (s) => KEYS.filter((k) => s.cells[k].pollen > 0).length };
})(globalThis);
