// PROTOTYPE, throwaway. Naamah's tending as a pure module: no DOM, no clock.
// The page calls step() once a played second and act() with tending actions.
// Works in the browser (window.NT) and in Node (module.exports).
(function (root) {
  // Every number the prototype may tune.
  const T = {
    bees: 12, start: { workers: 6, builders: 2, soldiers: 4, nurses: 0 },
    // Hatching, bees a second: the brood's own, and what each nurse adds.
    hatch: 1 / 300, nurseHatch: 1 / 350,
    // The most bees a caste takes. Workers have no limit but the ground: `workersPerCell` to a held cell.
    limit: { builders: 4, nurses: 0 }, workersPerCell: 4,
    // Honey a worker makes a second, × the cell's yield, × (1 + levelHoney × the cell's level).
    honey: 0.1, levelHoney: 0.5,
    // Strength: 1 at the Heart, × carry[level] across each held cell on the way.
    carry: [0.7, 0.85, 0.93, 0.97],
    // Building a cell up to level 1, 2, 3: builder-seconds of work, and honey eaten per builder-second.
    work: [150, 600, 2400], feed: [0.2, 0.4, 0.8], buildersPerCell: 2,
    // Her ground: every cell holds the same; her heart × heartHold. A cell recovers `recover` of its full hold a second.
    hold: 700, heartHold: 2.5, recover: 0.002,
    // Each soldier strikes `strike` hold a second × the strength of the ground it strikes from, and at most `soldiersPerCell` strike one cell.
    strike: 1, soldiersPerCell: 6,
    // What honey opens within an attempt. One price for whichever is opened next: `openPrice`, × `openGrowth` for each thing opened so far.
    openPrice: 400, openGrowth: 2.2,
    open: {
      nursery: { caste: 'nurses', adds: 3, label: 'Nursery', does: 'Nurses, posted at the Heart, quicken the hatching' },
      waxworks: { caste: 'builders', adds: 4, label: 'Wax works', does: 'Room for more builders' },
      armoury: { caste: 'soldiers', adds: 1, label: 'Armoury', does: 'One more soldier can strike each cell' },
    },
  };

  // Naamah's formation, as `src/engine/formations.ts` draws it, with a second deposit fixed in her chamber.
  const ART = ['  o 4 . o o o', ' o o . . o o o', 'H o o o o . @ o', ' o o . . o o o', '  o o . o 4 o'];
  const HEART = '0,0';
  const CELLS = [];
  let HER_HEART = null;
  ART.forEach((row, i) => {
    const r = i - 2;
    [...row].forEach((ch, p) => {
      if (ch === ' ' || ch === '.') return;
      const q = (p - r) / 2, key = `${q},${r}`;
      CELLS.push({ key, q, r, yield: ch === '4' ? 4 : 1 });
      if (ch === '@') HER_HEART = key;
    });
  });
  const KEYS = CELLS.map((c) => c.key);
  const ON = new Set(KEYS);
  const NB = {};
  for (const c of CELLS) NB[c.key] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].map(([dq, dr]) => `${c.q + dq},${c.r + dr}`).filter((k) => ON.has(k));
  const fieldFrom = (from) => {
    const d = { [from]: 0 }, queue = [from];
    for (let i = 0; i < queue.length; i++) for (const n of NB[queue[i]]) if (d[n] == null) { d[n] = d[queue[i]] + 1; queue.push(n); }
    return d;
  };
  const DEPTH = fieldFrom(HEART), TO_HER = fieldFrom(HER_HEART);
  const CASTES = ['workers', 'builders', 'soldiers', 'nurses'];
  const MAX_LEVEL = T.work.length;

  function newAttempt(attempt) {
    const cells = {};
    for (const c of CELLS) {
      const max = T.hold * (c.key === HER_HEART ? T.heartHold : 1);
      cells[c.key] = DEPTH[c.key] <= 1 ? { side: 'hive', hold: 0, max, yield: c.yield, level: 0, work: 0 } : { side: 'shell', hold: max, max, yield: c.yield, level: 0, work: 0 };
    }
    return {
      v: 1, attempt: attempt || 1, time: 0, cells, honey: 0, bees: T.bees, hatching: 0,
      castes: { ...T.start }, unposted: 0,
      orders: { join: 'workers', push: 'wide', build: 'front' },
      opened: { nursery: 0, waxworks: 0, armoury: 0 },
      fallen: false, fallenAt: null, lastTaken: 0,
      stats: { taken: 0, levels: 0, honeyMade: 0, honeySpent: 0, hatched: 0, waited: 0, stalled: 0 },
      log: [],
    };
  }

  const held = (s) => KEYS.filter((k) => s.cells[k].side === 'hive');
  const limitOf = (s, caste) => (caste === 'builders' ? T.limit.builders + T.open.waxworks.adds * s.opened.waxworks : caste === 'nurses' ? T.limit.nurses + T.open.nursery.adds * s.opened.nursery : Infinity);
  const perCellOf = (s) => T.soldiersPerCell + T.open.armoury.adds * s.opened.armoury;
  const priceOf = (s) => Math.round(T.openPrice * Math.pow(T.openGrowth, Object.values(s.opened).reduce((a, b) => a + b, 0)));
  const cellHoney = (c) => c.yield * (1 + T.levelHoney * c.level);

  // The Heart's strength over the held ground: 1 at the Heart, × carry[level] across each cell on the best way there.
  function strengthOf(s) {
    const str = { [HEART]: 1 }, parent = {};
    for (let changed = true; changed; ) {
      changed = false;
      for (const k of KEYS) {
        if (str[k] == null) continue;
        for (const n of NB[k]) {
          const c = s.cells[n];
          if (c.side !== 'hive' || n === HEART) continue;
          const v = str[k] * T.carry[c.level];
          if (v > (str[n] || 0) + 1e-12) { str[n] = v; parent[n] = k; changed = true; }
        }
      }
    }
    return { str, parent };
  }

  // Everything the hive does this second, worked out from the state alone: where each bee is posted and at what rate it works.
  function plan(s) {
    const { str, parent } = strengthOf(s);
    const mine = held(s);
    // The front: her cells beside held ground, each struck from the strongest held cell beside it.
    const front = [], reach = {}, from = {};
    for (const k of KEYS) {
      if (s.cells[k].side !== 'shell') continue;
      let best = null;
      for (const n of NB[k]) if (s.cells[n].side === 'hive' && (best == null || str[n] > str[best])) best = n;
      if (best != null) { front.push(k); reach[k] = str[best]; from[k] = best; }
    }
    // The way to the front: the held cells the front's strength passes through.
    const way = new Set();
    for (const k of front) for (let n = from[k]; n && n !== HEART; n = parent[n]) way.add(n);
    // Workers: the richest held cells first.
    const byHoney = mine.slice().sort((a, b) => cellHoney(s.cells[b]) - cellHoney(s.cells[a]) || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1));
    const workers = [];
    let left = s.castes.workers, honeyRate = 0;
    for (const k of byHoney) {
      if (left <= 0) break;
      const n = Math.min(left, T.workersPerCell);
      for (let i = 0; i < n; i++) workers.push(k);
      honeyRate += n * T.honey * cellHoney(s.cells[k]);
      left -= n;
    }
    const idleWorkers = left;
    // Builders: lowest level first, nearest the Heart first. Under `front` the cells on the way to the front count a level lower than they are, and go first among equals, so they are kept ahead of the rest.
    const first = s.orders.build === 'front' ? way : new Set();
    const sites = mine.filter((k) => k !== HEART && s.cells[k].level < MAX_LEVEL)
      .sort((a, b) => (s.cells[a].level - first.has(a)) - (s.cells[b].level - first.has(b)) || first.has(b) - first.has(a) || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1));
    const builders = [];
    let bl = s.castes.builders;
    for (const k of sites) {
      if (bl <= 0) break;
      const n = Math.min(bl, T.buildersPerCell);
      for (let i = 0; i < n; i++) builders.push(k);
      bl -= n;
    }
    const idleBuilders = bl;
    // Soldiers: the front's cells in the push's order, as many to a cell as may strike it, and only cells they can beat.
    const cmp = s.orders.push === 'heart'
      ? (a, b) => TO_HER[a] - TO_HER[b] || reach[b] - reach[a] || (a < b ? -1 : 1)
      : (a, b) => reach[b] - reach[a] || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1);
    const struck = [], soldiers = [], cap = perCellOf(s);
    let sl = s.castes.soldiers;
    for (const k of front.slice().sort(cmp)) {
      const n = Math.min(sl, cap), rate = n * T.strike * reach[k];
      if (n < 1 || rate <= s.cells[k].max * T.recover) continue;
      struck.push({ key: k, rate, n });
      for (let i = 0; i < n; i++) soldiers.push(k);
      sl -= n;
    }
    const idleSoldiers = sl;
    // Her cells on the front that a full complement could not beat: the ground they would be struck from is too weak.
    const beyond = front.filter((k) => cap * T.strike * reach[k] <= s.cells[k].max * T.recover);
    return { str, reach, from, front, way, workers, idleWorkers, honeyRate, builders, idleBuilders, struck, soldiers, idleSoldiers, beyond, hatchRate: T.hatch + s.castes.nurses * T.nurseHatch };
  }

  function addLog(s, text) { s.log.push({ t: s.time, text }); if (s.log.length > 80) s.log.shift(); }

  function step(s) {
    if (s.fallen) return s;
    s.time++;
    const p = plan(s);
    // Hatch.
    s.hatching += p.hatchRate;
    while (s.hatching >= 1) {
      s.hatching -= 1; s.bees++; s.stats.hatched++;
      const to = s.orders.join;
      if (s.castes[to] < limitOf(s, to)) s.castes[to]++; else s.unposted++;
    }
    // Harvest.
    s.honey += p.honeyRate; s.stats.honeyMade += p.honeyRate;
    // Build up: each builder at a cell adds a second of work and eats honey for it; with no honey it waits.
    const at = {};
    for (const k of p.builders) at[k] = (at[k] || 0) + 1;
    let waited = p.idleBuilders;
    for (const k of Object.keys(at)) {
      const c = s.cells[k], need = at[k] * T.feed[c.level];
      if (s.honey < need) { waited += at[k]; continue; }
      s.honey -= need; s.stats.honeySpent += need; c.work += at[k];
      if (c.work >= T.work[c.level]) { c.work = 0; c.level++; s.stats.levels++; }
    }
    s.stats.waited += waited;
    // Her ground recovers, and the soldiers strike.
    for (const k of KEYS) { const c = s.cells[k]; if (c.side === 'shell' && c.hold < c.max) c.hold = Math.min(c.max, c.hold + c.max * T.recover); }
    if (!p.struck.length) s.stats.stalled++;
    for (const t of p.struck) {
      const c = s.cells[t.key];
      c.hold -= t.rate;
      if (c.hold > 0) continue;
      c.side = 'hive'; c.hold = 0; c.level = 0; c.work = 0; s.stats.taken++; s.lastTaken = s.time;
      if (c.yield > 1) addLog(s, `Deposit taken (×${c.yield})`);
      if (t.key === HER_HEART) { s.fallen = true; s.fallenAt = s.time; addLog(s, 'Naamah falls'); return s; }
    }
    return s;
  }

  // The front's word.
  function word(s, p) {
    if (s.fallen) return 'Fallen';
    if (!(p || plan(s)).struck.length) return 'Stalled';
    return s.time - s.lastTaken < 600 || s.time < 600 ? 'Advancing' : 'Striking';
  }

  // Tending actions. Each returns the state, changed or not.
  function act(s, a) {
    switch (a.type) {
      case 'move': {
        const count = (c) => (c === 'unposted' ? s.unposted : s.castes[c]);
        const add = (c, n) => { if (c === 'unposted') s.unposted += n; else s.castes[c] += n; };
        if (a.from === a.to || count(a.from) < 1) break;
        if (a.to !== 'unposted' && s.castes[a.to] >= limitOf(s, a.to)) break;
        add(a.from, -1); add(a.to, 1);
        break;
      }
      case 'join': if (CASTES.includes(a.caste)) s.orders.join = a.caste; break;
      case 'push': s.orders.push = a.value; break;
      case 'build': s.orders.build = a.value; break;
      case 'open': {
        const price = priceOf(s);
        if (s.honey < price) break;
        s.honey -= price; s.stats.honeySpent += price; s.opened[a.key]++;
        addLog(s, `${T.open[a.key].label} opened`);
        break;
      }
      case 'swarm': return newAttempt(s.attempt + 1);
    }
    return s;
  }

  const toHer = (s) => Math.min(...held(s).map((k) => TO_HER[k]));
  const snapshot = (s) => ({ time: s.time, stats: { ...s.stats }, ground: held(s).length, toHer: toHer(s), bees: s.bees, honey: s.honey, fallen: s.fallen });
  // What changed between a snapshot and now: the return report.
  const report = (before, s) => ({
    seconds: s.time - before.time, ground: [before.ground, held(s).length],
    levels: s.stats.levels - before.stats.levels, honey: s.stats.honeyMade - before.stats.honeyMade,
    hatched: s.stats.hatched - before.stats.hatched, waited: s.stats.waited - before.stats.waited,
    stalled: s.stats.stalled - before.stats.stalled, toHer: [before.toHer, toHer(s)], fell: !before.fallen && s.fallen,
  });

  const api = { T, CELLS, KEYS, NB, HEART, HER_HEART, DEPTH, TO_HER, CASTES, MAX_LEVEL, newAttempt, step, act, plan, word, held, limitOf, perCellOf, priceOf, cellHoney, strengthOf, toHer, snapshot, report };
  if (typeof module !== 'undefined') module.exports = api; else root.NT = api;
})(globalThis);
