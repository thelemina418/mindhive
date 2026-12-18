// PROTOTYPE, throwaway. Lilith's tending, round 7, as a pure module: no DOM, no clock.
// The rules are Naamah's as folded into the specs ("The tended hive"), on Lilith's formation, with the comb, sites and a push toward deposits.
// Push back is the author's idea from round 4: her heart sends husks (her bees), and a husk strikes the hive's cell of the front with the least wax.
// Round 5: workers lay the wax; a cell she takes back comes at half hold; her husks strike harder nearer her heart (her alarm).
// Round 6: wax stands in walls, each on a scaffold that costs honey; the player says how many walls to keep; a cell just taken starts with walls for one husk, and one more
// for each chandlery level; workers and soldiers are split by one share; champions are trained from soldiers for honey.
// Round 7: the hive keeps every wall a cell can hold unless the player names a number, and trains champions by itself in a session as the armouries make room.
// Rounds 1 to 6 are in round-1/ … round-6/.
// The page calls step() once a played second and act() with tending actions.
// Sets globalThis.LT (the repo is an ES-module package, so Node scripts require() this file and read globalThis.LT).
(function (root) {
  // Every number the prototype may tune.
  const T = {
    bees: 12, start: { workers: 6, builders: 2, soldiers: 4, nurses: 0 },
    // Honey in hand at the first tending, so it has something to buy.
    startHoney: 160,
    // Hatching, bees a second: the brood's own, and what each nurse adds × the warmth of its nursery's cell.
    hatch: 1 / 300, nurseHatch: 1 / 300,
    // Builders the hive has room for with no wax works; they work at full rate. Workers: `workersPerCell` to a held cell with no building.
    baseBuilders: 4, workersPerCell: 4,
    // Room: a held cell with no building holds `workersPerCell` workers, and `levelRoom` more for each of its levels.
    levelRoom: 1,
    // Honey a worker makes a second, × the cell's yield, × (1 + levelHoney × the cell's level).
    honey: 0.1, levelHoney: 0.5,
    // Deposits, fixed for the prototype so every attempt is the same ground (the game rolls them): the glossary's yields, ×4 and ×8.
    deposits: { '3,-3': 4, '1,2': 4, '6,-1': 8, '4,3': 4, '10,-2': 4, '9,1': 8, '12,-1': 4 },
    // Warmth: 1 at the Heart, × carry[level] across each held cell on the way.
    carry: [0.7, 0.85, 0.93, 0.97],
    // Building a cell up to level 1, 2, 3: builder-seconds of work. It costs no honey.
    work: [150, 600, 2400], buildersPerCell: 2,
    // Her ground: a cell holds `hold` × `holdGrowth` for each cell of its depth; her heart × heartHold. A cell recovers `recover` of its full hold a second.
    hold: 1000, holdGrowth: 1.055, heartHold: 1.5, recover: 0.0025,
    // Each soldier strikes `strike` hold a second × the warmth of the held cell it stands on, and at most `soldiersPerEdge` strike across one edge.
    strike: 1, soldiersPerEdge: 4,
    // Soldiers the front has no room for harry the cell the push points at: it recovers `harry` slower for each of them, and at most `harryMost` slower.
    harry: 0.05, harryMost: 0.5,
    // Her husks. Her heart sends one every `every` seconds, × `quicken` for each cell the hive has come nearer her heart than it started. A husk flies `fly` seconds for each
    // cell of the way to the hive's cell on the front with the least wax, and strikes it once: `strike` wax, × `harder` for each cell nearer. A cell with at least that much wax
    // loses it, and the husk dies. A cell with less is hers again, at `back` of its full hold. The Heart is never struck.
    her: { every: 240, quicken: 0.97, fly: 2, strike: 100, harder: 1.063, back: 0.5 },
    // Wax. It stands in walls of `wall` wax, `walls` to a cell and what the chandleries add. Workers lay it on the hive's cells of the front: each lays `lay` a second × the
    // cell's warmth, `layers` workers to a cell. Laying costs no honey. A wall needs a scaffold first: `scaffold` honey, × `wallGrowth` for each wall under it, × (1 + half her alarm)
    // to the power `alarmPower`. A husk empties walls from the outside in, and a wall it empties loses its scaffold. Wax stays on a cell when the front moves on.
    wax: { lay: 0.3, layers: 3, wall: 100, walls: 3, scaffold: 8, wallGrowth: 1.3, alarmPower: 2.5 },
    // A champion is trained from a soldier: `price` honey, × `growth` for each the hive has. An armoury has room for one a level.
    champion: { price: 250, growth: 1.8 },
    // The Queen power carried from Naamah, one of three: Fecund (the starting brood ×), Viaticum (honey to start with), Quickening (the hatching ×).
    queen: { fecund: 1.5, viaticum: 500, quickening: 1.25 },
    powers: {
      fecund: { label: 'Fecund', does: 'The attempt starts with half as many bees again: 18, not 12' },
      viaticum: { label: 'Viaticum', does: 'The attempt starts with 500 more honey' },
      quickening: { label: 'Quickening', does: 'Bees hatch a quarter faster, all attempt' },
    },
    // Strength, bought with honey, each kind on its own rising price: every level adds `adds` to one thing.
    strength: { price: 88, growth: 1.5, adds: 0.05 },
    kinds: {
      workers: { name: 'Foragers', does: 'honey from each worker' }, builders: { name: 'Craft', does: 'work from each builder' },
      soldiers: { name: 'Stingers', does: 'strike from each soldier' }, nurses: { name: 'Brood', does: 'hatching' },
      wax: { name: 'Wax processing', does: 'wax laid by each worker' },
    },
    // Buildings: one to a cell, never the Heart; a cell with one holds no workers, a comb's apart. A building costs points of the allowance and no honey.
    // The allowance is a budget: `startPoints`, and each point bought costs `pointPrice` × `pointGrowth` for each bought so far. Taking a building down frees its points.
    startPoints: 1, pointPrice: 1225, pointGrowth: 2.2,
    // Building a building up to level 2, 3: builder-seconds of work, and honey spent evenly as the work is done. Only what the player orders.
    up: { work: [300, 900], honey: [600, 2400] },
    // Builders go to an ordered building when the honey in hand covers `stretch` seconds of its work, and stay until it no longer covers the next second.
    stretch: 30,
    // Elites: cells of hers with something of their own, fixed on the formation and seen from the first tending.
    // stout: it holds `stout` times as much. close: only `close` soldiers may strike across an edge into it, and a champion adds none.
    // mending: while it stands, her cells beside it recover `mending` times as fast (it does not mend itself).
    elite: { stout: 1.5, close: 2, mending: 2 },
    elites: { '6,0': 'mending', '8,0': 'stout', '10,0': 'close', '11,-1': 'mending' },
    eliteKinds: {
      stout: { label: 'Stout', does: 'It holds half as much again, and so recovers half as much again a second' },
      close: { label: 'Close', does: 'Only two soldiers may strike across an edge into it, and a champion adds none' },
      mending: { label: 'Mending', does: 'While it stands, her cells beside it recover twice as fast' },
    },
    buildings: {
      nursery: { label: 'Nursery', mark: 'N', points: 1, levels: 3, caste: 'nurses', room: 3, does: 'Room for three nurses a level. They quicken the hatching, at its cell\'s warmth' },
      lodge: { label: 'Lodge', mark: 'L', points: 1, levels: 3, caste: 'builders', room: 4, does: 'Room for four more builders a level. They work at its cell\'s warmth' },
      armoury: { label: 'Armoury', mark: 'A', points: 1, levels: 3, adds: 1, does: 'Room for one champion a level, each trained from a soldier for honey. Champions go by themselves to where the push points. One more soldier for each champion across each edge of the cell they stand on and of the held cells beside it' },
      comb: { label: 'Comb', mark: 'C', points: 1, levels: 1, yield: 3, workers: 2, does: 'Its cell keeps its workers, holds two more, and each makes three times the honey there. Worth most on a deposit. One level' },
      chandlery: { label: 'Chandlery', mark: 'Ch', points: 1, levels: 3, walls: 1, does: 'One more wall to every cell a level, wherever it stands, and a cell just taken starts with one more' },
    },
  };

  // Lilith's formation, as `src/engine/formations.ts` draws it: the slit eye and the barbed spine, her heart at the hook's tip.
  const ART = ['. o o . . o o', ' . o o o o o', '. o o o o o o . . o', ' o o o . o o o . o o o o', 'H o o . . o o o o o o o o', ' o o o . o o o . . o . . o', '. o o o o o o . . . . @ o', ' . o o o o o'];
  const HEART_ROW = 4;
  const HEART = '0,0';
  const CELLS = [];
  let HER_HEART = null;
  ART.forEach((row, i) => {
    const r = i - HEART_ROW;
    [...row].forEach((ch, p) => {
      if (ch === ' ' || ch === '.') return;
      const q = (p - r) / 2, key = `${q},${r}`;
      CELLS.push({ key, q, r });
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
  const QR = {};
  for (const c of CELLS) QR[c.key] = c;
  // Cells between two cells along the ground, never across a gap.
  const GD = {};
  for (const k of KEYS) GD[k] = fieldFrom(k);
  const dist = (a, b) => GD[a][b];
  const CASTES = ['workers', 'builders', 'soldiers', 'nurses'];
  // The strength kinds: one for each caste, and wax.
  const KINDS = [...CASTES, 'wax'];
  const MAX_LEVEL = T.work.length;
  // How far the hive's ground starts from her heart.
  const START_TO_HER = Math.min(...KEYS.filter((k) => DEPTH[k] <= 1).map((k) => TO_HER[k]));

  function newAttempt(attempt, power) {
    const cells = {};
    for (const c of CELLS) {
      const elite = T.elites[c.key] || null;
      const max = Math.round(T.hold * Math.pow(T.holdGrowth, DEPTH[c.key]) * (c.key === HER_HEART ? T.heartHold : 1) * (elite === 'stout' ? T.elite.stout : 1)), y = T.deposits[c.key] || 1;
      cells[c.key] = DEPTH[c.key] <= 1 ? { side: 'hive', hold: 0, max, yield: y, level: 0, work: 0, wax: c.key === HEART ? 0 : T.wax.walls * T.wax.wall, scaf: c.key === HEART ? 0 : T.wax.walls } : { side: 'shell', hold: max, max, yield: y, level: 0, work: 0, wax: 0, scaf: 0, elite };
    }
    const start = { ...T.start };
    if (power === 'fecund') for (const c of CASTES) start[c] = Math.round(start[c] * T.queen.fecund);
    return {
      v: 7, attempt: attempt || 1, time: 0, cells, honey: T.startHoney + (power === 'viaticum' ? T.queen.viaticum : 0), bees: CASTES.reduce((n, c) => n + start[c], 0), hatching: 0,
      // `power`: the Queen power carried from Naamah, chosen before the first session; null until then.
      power: power || null,
      castes: start, unposted: 0,
      // New bees: nurses and builders, in `order`, take a bee when short of what they want: a target, or all their room when `fill` is set. Every other bee is a worker or a soldier.
      targets: { builders: start.builders, nurses: start.nurses }, fill: { builders: true, nurses: true }, order: ['nurses', 'builders'],
      // `share`: the soldiers' share of the workers and soldiers together. The hive keeps to it every second. `stopAtRoom`: never more soldiers than the front can use: its room, and enough to harry as far as harrying goes.
      share: T.start.soldiers / (T.start.soldiers + T.start.workers), stopAtRoom: true,
      // `keep`: how many walls the hive keeps on each of its cells of the front, as far as the cell can hold. `champions`: trained so far.
      // `keepAll`: keep every wall a cell can hold, so the number follows the chandlery. `autoTrain`: in a session, train a champion whenever an armoury has room and the honey is there.
      keep: T.wax.walls, keepAll: true, champions: 0, autoTrain: true,
      // `rally`: a cell of hers the player has marked, or none. Soldiers and champions take the front nearest it first.
      orders: { push: 'wide', rally: null },
      // Buildings: { id, kind, cell, level, work }. `queue` is the build-up order: the ids of buildings to build up a level, in sequence.
      // `sites`: cell → kind, placed on her ground, each holding its points; `siteLevels`: the level of a building she took the ground from under, kept for when it rises again. `bought`: allowance points bought with honey. `raising`: builders are at the first building in the order.
      buildings: [], queue: [], sites: {}, siteLevels: {}, bought: 0, nextId: 1, raising: false,
      // Her husks in flight: { id, target, left, of }. `nextBee`: seconds until her heart sends the next.
      herBees: [], nextBee: T.her.every, beeId: 1,
      strength: { workers: 0, builders: 0, soldiers: 0, nurses: 0, wax: 0 },
      fallen: false, fallenAt: null, lastTaken: 0, lastLost: null,
      // `lost`: cell → how many times she has taken it back.
      lost: {},
      stats: { lost: 0, came: 0, broke: 0, waxLaid: 0, scaffolds: 0, scaffoldHoney: 0, wallsBroken: 0, trained: 0, autoTrained: 0, trainHoney: 0, taken: 0, levels: 0, honeyMade: 0, honeySpent: 0, hatched: 0, stalled: 0, raised: 0, raiseHoney: 0, raiseWaited: 0, harried: 0, deployed: 0 },
      log: [],
    };
  }

  const held = (s) => KEYS.filter((k) => s.cells[k].side === 'hive');
  const buildingAt = (s, cell) => s.buildings.find((b) => b.cell === cell) || null;
  const byId = (s, id) => s.buildings.find((b) => b.id === id) || null;
  const roomOf = (s, kind) => s.buildings.reduce((n, b) => n + (b.kind === kind ? T.buildings[kind].room * b.level : 0), 0);
  const limitOf = (s, caste) => (caste === 'builders' ? T.baseBuilders + roomOf(s, 'lodge') : caste === 'nurses' ? roomOf(s, 'nursery') : Infinity);
  const factorOf = (s, caste) => 1 + T.strength.adds * s.strength[caste];
  const strengthPrice = (s, caste, level) => Math.round(T.strength.price * Math.pow(T.strength.growth, level == null ? s.strength[caste] : level));
  const pointPrice = (s) => Math.round(T.pointPrice * Math.pow(T.pointGrowth, s.bought));
  // A cell's honey for each worker on it, and its room for workers: `comb` when a comb stands on it.
  const cellHoney = (c, comb) => c.yield * (1 + T.levelHoney * c.level) * (comb ? T.buildings.comb.yield : 1);
  const roomIn = (c, comb) => T.workersPerCell + T.levelRoom * c.level + (comb ? T.buildings.comb.workers : 0);
  // The allowance: points in all, and those no standing building is using.
  const allowance = (s) => T.startPoints + s.bought;
  // A site holds its points from the moment it is placed.
  const freePoints = (s) => allowance(s) - s.buildings.reduce((n, b) => n + T.buildings[b.kind].points, 0) - Object.values(s.sites).reduce((n, kind) => n + T.buildings[kind].points, 0);
  // May a building stand here: held ground, not the Heart, no building already.
  const canStand = (s, cell) => cell !== HEART && !!s.cells[cell] && s.cells[cell].side === 'hive' && !buildingAt(s, cell);
  // May a building or a site be placed here: any cell but the two hearts, with nothing on it yet.
  const mayPlace = (s, cell) => !!s.cells[cell] && cell !== HEART && cell !== HER_HEART && !buildingAt(s, cell) && !s.sites[cell];
  // How many more levels a building may be ordered built up.
  const queueable = (s, b) => T.buildings[b.kind].levels - b.level - s.queue.filter((id) => id === b.id).length;
  // What nurses or builders want of the new bees: a target, or all their room when the player has said so. `room` is plan().room.
  const wantOf = (s, caste, room) => (s.fill[caste] ? room[caste] : Math.min(s.targets[caste], limitOf(s, caste)));
  // How many of the workers and soldiers together are soldiers: the share, and no more than the front can use when the player has said so. `room` is plan().use.
  const soldiersWanted = (s, room) => { const n = Math.round(s.share * (s.castes.workers + s.castes.soldiers)); return s.stopAtRoom ? Math.min(n, room) : n; };
  const balance = (s, room) => { const pool = s.castes.workers + s.castes.soldiers, n = Math.max(0, Math.min(pool, soldiersWanted(s, room))); s.castes.soldiers = n; s.castes.workers = pool - n; };
  // Champions: an armoury has room for one a level. Past their room they are soldiers again.
  const championRoom = (s) => s.buildings.reduce((n, b) => n + (b.kind === 'armoury' ? b.level : 0), 0);
  const championPrice = (s) => Math.round(T.champion.price * Math.pow(T.champion.growth, s.champions));
  // Train one champion from a soldier (a worker if there is none): honey, a bee, and room in an armoury. True if one was trained.
  const train1 = (s) => {
    const price = championPrice(s);
    if (s.champions >= championRoom(s) || s.honey < price || s.castes.soldiers + s.castes.workers < 1) return false;
    s.honey -= price; s.stats.honeySpent += price; s.stats.trainHoney += price; s.stats.trained++;
    if (s.castes.soldiers > 0) s.castes.soldiers--; else s.castes.workers--;
    s.champions++;
    return true;
  };
  const standDown = (s) => { const over = s.champions - championRoom(s); if (over > 0) { s.champions -= over; s.castes.soldiers += over; } };
  // The hive's cells of the front: held cells beside a cell of hers. The Heart is not counted: her husks never strike it.
  const hiveFront = (s) => KEYS.filter((k) => k !== HEART && s.cells[k].side === 'hive' && NB[k].some((n) => s.cells[n].side === 'shell'));
  // Those cells, the one her next bee would strike first: the least wax, then the nearest her heart.
  const byWax = (s, list) => list.slice().sort((a, b) => s.cells[a].wax - s.cells[b].wax || TO_HER[a] - TO_HER[b] || (a < b ? -1 : 1));
  // Seconds between her husks, and the wax one takes: sooner and harder for each cell the hive has come nearer her heart than it started.
  // Her alarm: one step for each cell the hive has come nearer her heart than it started. `at` asks about another alarm than now's.
  const nearer = (s) => Math.max(0, START_TO_HER - toHer(s));
  const alarm = nearer;
  const beeEvery = (s, at) => T.her.every * Math.pow(T.her.quicken, at == null ? alarm(s) : at);
  const herStrike = (s, at) => Math.round(T.her.strike * Math.pow(T.her.harder, at == null ? alarm(s) : at));
  // Walls a cell can hold: more for each level of each chandlery, wherever it stands. And the wax that is.
  const chandleryLevels = (s) => s.buildings.reduce((n, b) => n + (b.kind === 'chandlery' ? b.level : 0), 0);
  const wallCap = (s) => T.wax.walls + T.buildings.chandlery.walls * chandleryLevels(s);
  const waxCap = (s) => wallCap(s) * T.wax.wall;
  // Walls the hive keeps on a cell of the front: the player's number, as far as a cell can hold.
  const keepOf = (s) => s.keepAll ? wallCap(s) : Math.max(0, Math.min(s.keep, wallCap(s)));
  // Walls a cell just taken starts with, scaffolds and wax given: enough for one husk, and one more for each chandlery level.
  const startWalls = (s) => Math.min(wallCap(s), Math.ceil(herStrike(s) / T.wax.wall) + T.buildings.chandlery.walls * chandleryLevels(s));
  // The honey a cell's `n`th wall's scaffold costs now, or at another alarm.
  const scaffoldPrice = (s, n, at) => Math.round(T.wax.scaffold * Math.pow(T.wax.wallGrowth, n - 1) * Math.pow(1 + (at == null ? alarm(s) : at) / 2, T.wax.alarmPower));
  // What a cell of hers recovers a second: a share of its full hold, and more beside a mending cell that still stands.
  const mended = (s, k) => NB[k].some((n) => s.cells[n].side === 'shell' && s.cells[n].elite === 'mending');
  // Before any harrying: plan().rec has what a cell at the front recovers now.
  const recoverOf = (s, k) => s.cells[k].max * T.recover * (mended(s, k) ? T.elite.mending : 1);
  const recoverNow = (s, p, k) => (p.rec[k] != null ? p.rec[k] : recoverOf(s, k));

  // The Heart's warmth over the held ground: 1 at the Heart, × carry[level] across each cell on the best way there.
  function warmthOf(s) {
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
    const { str, parent } = warmthOf(s);
    const mine = held(s);
    const built = {};
    for (const b of s.buildings) built[b.cell] = b;
    // The front: her cells beside held ground. Each held cell beside one is an edge to strike across, the warmest first.
    const front = [], reach = {}, from = {}, edges = {};
    for (const k of KEYS) {
      if (s.cells[k].side !== 'shell') continue;
      const es = NB[k].filter((n) => s.cells[n].side === 'hive').sort((a, b) => str[b] - str[a] || (a < b ? -1 : 1));
      if (es.length) { front.push(k); edges[k] = es; reach[k] = str[es[0]]; from[k] = es[0]; }
    }
    // The way to the front: the held cells the front's warmth passes through.
    const way = new Set();
    for (const k of front) for (let n = from[k]; n && n !== HEART; n = parent[n]) way.add(n);
    // Workers: the richest held cells first; a cell with a building holds none, a comb's apart.
    const comb = (k) => !!built[k] && built[k].kind === 'comb';
    const honeyOf = (k) => cellHoney(s.cells[k], comb(k));
    const byHoney = mine.filter((k) => !built[k] || comb(k)).sort((a, b) => honeyOf(b) - honeyOf(a) || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1));
    // Wax: workers lay it on the hive's cells of the front with a scaffolded wall short of full, the cell with the least wax first, `layers` to a cell.
    const waxMost = waxCap(s), mineFront = hiveFront(s), short = byWax(s, mineFront.filter((k) => s.cells[k].wax < s.cells[k].scaf * T.wax.wall - 1e-9));
    const layOn = {};
    // Cells of the front whose walls are full and fewer than the hive keeps: each waits for its next scaffold.
    const keep = keepOf(s), wanting = byWax(s, mineFront.filter((k) => s.cells[k].wax >= s.cells[k].scaf * T.wax.wall - 1e-9 && s.cells[k].scaf < keep));
    let places = short.length * T.wax.layers;
    const lay = (n) => {
      const took = Math.max(0, Math.min(n, places));
      for (let rest = took, i = 0; rest > 0 && i < short.length; i++) { const m = Math.min(rest, T.wax.layers - (layOn[short[i]] || 0)); if (m > 0) { layOn[short[i]] = (layOn[short[i]] || 0) + m; rest -= m; } }
      places -= took; return took;
    };
    // The layers leave before any worker makes honey.
    const workers = [];
    let left = s.castes.workers, honeyRate = 0;
    left -= lay(left);
    for (const k of byHoney) {
      if (left <= 0) break;
      const n = Math.min(left, roomIn(s.cells[k], comb(k)));
      for (let i = 0; i < n; i++) workers.push(k);
      honeyRate += n * T.honey * factorOf(s, 'workers') * honeyOf(k);
      left -= n;
    }
    // Workers with no ground and no wax to lay wait.
    const idleWorkers = left;
    // What each cell's layers add a second: each at the cell's warmth.
    const layers = short.filter((k) => layOn[k]).map((k) => ({ cell: k, n: layOn[k], rate: layOn[k] * T.wax.lay * (str[k] || 0) * factorOf(s, 'wax') }));
    const laying = layers.reduce((n, l) => n + l.n, 0);
    // Her next husk: the cell it would strike, how often they come, and the wax one takes.
    const weakest = byWax(s, mineFront)[0] || null, every = beeEvery(s), strike = herStrike(s);
    // Nurses: in the nurseries, the warmest first. Each adds to the hatching at its nursery's warmth.
    const nurseSlots = [];
    for (const b of s.buildings) if (b.kind === 'nursery') for (let i = 0; i < T.buildings.nursery.room * b.level; i++) nurseSlots.push({ cell: b.cell, w: str[b.cell] || 0 });
    nurseSlots.sort((a, b) => b.w - a.w || (a.cell < b.cell ? -1 : 1));
    const nurses = nurseSlots.slice(0, s.castes.nurses);
    const hatchRate = (T.hatch + nurses.reduce((n, x) => n + T.nurseHatch * x.w, 0)) * factorOf(s, 'nurses') * (s.power === 'quickening' ? T.queen.quickening : 1);
    // Builders: the hive's own first, at full rate, then those the wax works make room for, at each one's warmth.
    const rates = [];
    for (let i = 0; i < T.baseBuilders; i++) rates.push(1);
    for (const b of s.buildings) if (b.kind === 'lodge') for (let i = 0; i < T.buildings.lodge.room * b.level; i++) rates.push(str[b.cell] || 0);
    rates.sort((a, b) => b - a);
    const mineRates = rates.slice(0, s.castes.builders).map((r) => r * factorOf(s, 'builders'));
    // The first building in the order is built up by up to `buildersPerCell` builders, in whole stretches: they go to it when the honey covers `stretch` seconds of the work, and stay while it covers the next.
    let bi = 0, raise = null;
    const builders = [];
    const head = s.queue.length ? byId(s, s.queue[0]) : null;
    if (head && mineRates.length - bi > 0) {
      const n = Math.min(T.buildersPerCell, mineRates.length - bi), rate = mineRates.slice(bi, bi + n).reduce((a, b) => a + b, 0);
      const need = rate * T.up.honey[head.level - 1] / T.up.work[head.level - 1];
      raise = { id: head.id, cell: head.cell, n, rate, need, paid: s.honey >= need * (s.raising ? 1 : T.stretch) };
      if (raise.paid) bi += n;
    }
    // The rest build up cells: lowest level first, the way to the front ahead of the rest, nearest the Heart first.
    const sites = mine.filter((k) => k !== HEART && s.cells[k].level < MAX_LEVEL)
      .sort((a, b) => (s.cells[a].level - way.has(a)) - (s.cells[b].level - way.has(b)) || way.has(b) - way.has(a) || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1));
    for (const k of sites) for (let i = 0; i < T.buildersPerCell && bi < mineRates.length; i++) builders.push({ cell: k, rate: mineRates[bi++] });
    const idleBuilders = mineRates.length - bi;
    // Soldiers: the front's cells in the push's order, each across all its edges, as many to an edge as may strike across it, and only cells they can beat.
    const struck = [], soldiers = [], each = T.strike * factorOf(s, 'soldiers'), cap = {};
    // The most her cell could be struck for, with every edge full. A wide push takes the cells it could strike hardest first.
    const full = {};
    // How many may strike into her cell `k` from held cell `a`: a close cell takes few, whatever stands beside it.
    const capInto = (k, a) => (s.cells[k].elite === 'close' ? Math.min(T.elite.close, cap[a]) : cap[a]);
    const fill = () => { for (const k of front) full[k] = edges[k].reduce((sum, a) => sum + capInto(k, a) * each * str[a], 0); };
    // Toward deposits: the nearest of her deposits along the ground, a richer one counted nearer.
    const herDeposits = KEYS.filter((k) => s.cells[k].side === 'shell' && s.cells[k].yield > 1);
    const toDeposit = (a) => Math.min(...herDeposits.map((d) => GD[a][d] - s.cells[d].yield / 4));
    const wide = (a, b) => full[b] - full[a] || DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1);
    const byPush = s.orders.push === 'heart' ? (a, b) => TO_HER[a] - TO_HER[b] || full[b] - full[a] || (a < b ? -1 : 1)
      : s.orders.push === 'deposits' && herDeposits.length ? (a, b) => toDeposit(a) - toDeposit(b) || wide(a, b)
      : wide;
    // With a rally marker, the front nearest it comes first, and the push orders the rest.
    const rally = s.orders.rally && s.cells[s.orders.rally] && s.cells[s.orders.rally].side === 'shell' ? s.orders.rally : null;
    const cmp = rally ? (a, b) => dist(a, rally) - dist(b, rally) || byPush(a, b) : byPush;
    for (const k of front) for (const a of edges[k]) cap[a] = T.soldiersPerEdge;
    fill();
    // Where the push points: its first cell.
    const lead = front.length ? front.slice().sort(cmp)[0] : null;
    // The champions: those trained, as far as the armouries have room. They go together to where the push points: the held cell beside the push's first cell
    // that reaches the most of that cell's edges. Each lets one more soldier strike across every edge of that cell and the held cells beside it.
    const champions = [];
    const trained = Math.min(s.champions, championRoom(s));
    if (trained && lead) {
      const covers = (c, a) => a === c || NB[c].includes(a);
      const reach = (c) => edges[lead].reduce((sum, a) => sum + (covers(c, a) ? str[a] : 0), 0);
      const cell = edges[lead].slice().sort((a, b) => reach(b) - reach(a) || str[b] - str[a] || (a < b ? -1 : 1))[0];
      for (let i = 0; i < trained; i++) champions.push({ id: i + 1, cell });
      const adds = trained * T.buildings.armoury.adds;
      for (const a in cap) if (covers(cell, a)) cap[a] += adds;
      fill();
    }
    // Soldiers the front has no room for harry the cell the push points at, and it recovers slower.
    const soldierRoom = front.reduce((n, k) => n + edges[k].reduce((m, a) => m + capInto(k, a), 0), 0);
    const avail = s.castes.soldiers;
    // Soldiers the front has no room for harry.
    const over = Math.max(0, avail - soldierRoom), harriers = over;
    const harried = lead && harriers ? { cell: lead, n: harriers, cut: Math.min(T.harryMost, T.harry * harriers) } : null;
    const rec = {};
    for (const k of front) rec[k] = recoverOf(s, k) * (harried && harried.cell === k ? 1 - harried.cut : 1);
    let sl = avail;
    for (const k of front.slice().sort(cmp)) {
      let n = 0, rate = 0;
      const use = [];
      for (const a of edges[k]) { const m = Math.min(sl - n, capInto(k, a)); if (m < 1) break; use.push({ from: a, n: m }); n += m; rate += m * each * str[a]; }
      if (n < 1 || rate <= rec[k]) continue;
      struck.push({ key: k, rate, n, use });
      for (const u of use) for (let i = 0; i < u.n; i++) soldiers.push({ key: k, from: u.from });
      sl -= n;
    }
    // Those with room at the front and no cell they can beat wait.
    const idleSoldiers = sl - over;
    // Her cells on the front that every edge full could not beat.
    const beyond = front.filter((k) => full[k] <= rec[k]);
    // Room for each caste now: the workers' is the held ground with no building, the soldiers' is every edge of the front, full.
    const room = { workers: byHoney.reduce((n, k) => n + roomIn(s.cells[k], comb(k)), 0), builders: limitOf(s, 'builders'), nurses: limitOf(s, 'nurses'), soldiers: soldierRoom };
    // What the front can use: its room, and the soldiers it takes to harry as far as harrying goes.
    const use = soldierRoom + (lead ? Math.ceil(T.harryMost / T.harry) : 0);
    return { use, str, reach, from, edges, cap, full, front, way, built, mineFront, layers, laying, wanting, keep, wallMost: wallCap(s), alarm: alarm(s), weakest, every, strike, waxMost, strikeRoom: soldierRoom, workers, idleWorkers, honeyRate, harried, rec, nurses, hatchRate, builders, idleBuilders, raise, struck, soldiers, idleSoldiers, beyond, champions, lead, room, capInto, rally };
  }

  function addLog(s, text) { s.log.push({ t: s.time, text }); if (s.log.length > 80) s.log.shift(); }

  function step(s) {
    if (s.fallen) return s;
    s.time++;
    const p = plan(s);
    s.raising = !!(p.raise && p.raise.paid);
    // Hatch: a new bee joins the nurses or the builders, in the hatching's order, when they are short of what they want. Every other is a worker or a soldier, by the share.
    s.hatching += p.hatchRate;
    while (s.hatching >= 1) {
      s.hatching -= 1; s.bees++; s.stats.hatched++;
      let to = 'workers';
      for (const c of s.order) if (s.castes[c] < wantOf(s, c, p.room)) { to = c; break; }
      s.castes[to]++;
    }
    balance(s, p.use);
    // Harvest.
    s.honey += p.honeyRate; s.stats.honeyMade += p.honeyRate;
    // Raise the building at the head of the queue, spending honey as the work is done.
    if (p.raise && p.raise.paid) {
      const b = byId(s, p.raise.id);
      s.honey -= p.raise.need; s.stats.honeySpent += p.raise.need; s.stats.raiseHoney += p.raise.need;
      b.work += p.raise.rate;
      if (b.work >= T.up.work[b.level - 1]) { b.work = 0; b.level++; s.queue.shift(); s.stats.raised++; addLog(s, `${T.buildings[b.kind].label} built up to level ${b.level}`); }
    } else if (p.raise) s.stats.raiseWaited++;
    // Build up cells.
    for (const x of p.builders) {
      const c = s.cells[x.cell];
      if (c.level >= MAX_LEVEL) continue;
      c.work += x.rate;
      if (c.work >= T.work[c.level]) { c.work = 0; c.level++; s.stats.levels++; }
    }
    if (p.harried) s.stats.harried++;
    // Her ground recovers, and the soldiers strike.
    for (const k of KEYS) { const c = s.cells[k]; if (c.side === 'shell' && c.hold < c.max) c.hold = Math.min(c.max, c.hold + recoverNow(s, p, k)); }
    if (!p.struck.length) s.stats.stalled++;
    for (const t of p.struck) {
      const c = s.cells[t.key];
      c.hold -= t.rate;
      if (c.hold > 0) continue;
      // Taken: it starts with walls for one husk and one more for each chandlery level, and an elite is broken for good. What the builders built on it before she took it back still stands.
      c.side = 'hive'; c.hold = 0; c.scaf = startWalls(s); c.wax = c.scaf * T.wax.wall; s.stats.taken++; s.lastTaken = s.time;
      if (c.yield > 1) addLog(s, `Deposit taken (×${c.yield})`);
      if (c.elite) { addLog(s, `${T.eliteKinds[c.elite].label} cell taken`); c.elite = null; }
      if (s.orders.rally === t.key) s.orders.rally = null;
      if (t.key === HER_HEART) { s.fallen = true; s.fallenAt = s.time; addLog(s, 'Lilith falls'); return s; }
    }
    // The layers lay wax in the walls that have a scaffold.
    for (const l of p.layers) {
      const c = s.cells[l.cell]; if (c.side !== 'hive') continue;
      const add = Math.max(0, Math.min(c.scaf * T.wax.wall - c.wax, l.rate));
      c.wax += add; s.stats.waxLaid += add;
    }
    // A cell of the front whose walls are full, and fewer than the hive keeps, gets its next scaffold when the honey in hand covers it: the cell with the least wax first.
    for (const k of p.wanting) {
      const c = s.cells[k]; if (c.side !== 'hive' || c.scaf >= p.keep) continue;
      const price = scaffoldPrice(s, c.scaf + 1);
      if (s.honey < price) continue;
      s.honey -= price; c.scaf++; s.stats.scaffolds++; s.stats.scaffoldHoney += price; s.stats.honeySpent += price;
    }
    // Champions train themselves, after the scaffolds, when the player has left that on.
    if (s.autoTrain) while (train1(s)) s.stats.autoTrained++;
    // Her heart sends a husk toward the hive's cell of the front with the least wax.
    s.nextBee--;
    if (s.nextBee <= 0) {
      s.nextBee += beeEvery(s);
      const target = byWax(s, hiveFront(s))[0];
      if (target) { const of = Math.max(1, Math.round(T.her.fly * GD[HER_HEART][target])); s.herBees.push({ id: s.beeId++, target, left: of, of }); s.stats.came++; }
    }
    // A husk that arrives strikes its cell, or the weakest of the front if that cell is no longer on it.
    for (const b of s.herBees) b.left--;
    for (const b of s.herBees.filter((x) => x.left <= 0)) {
      const now = hiveFront(s), k = now.includes(b.target) ? b.target : byWax(s, now)[0];
      if (!k) { s.stats.broke++; continue; }
      const c = s.cells[k];
      const hit = herStrike(s);
      // Enough wax: the husk empties walls from the outside in and dies. A wall it empties loses its scaffold.
      if (c.wax >= hit) { c.wax -= hit; const stand = Math.ceil(c.wax / T.wax.wall - 1e-9); s.stats.wallsBroken += Math.max(0, c.scaf - stand); c.scaf = stand; s.stats.broke++; continue; }
      // Hers again, at part of its full hold. A building on it stands down to a site, keeping its level and its points, and rises when the hive takes the cell again.
      s.stats.wallsBroken += c.scaf;
      c.side = 'shell'; c.hold = c.max * T.her.back; c.wax = 0; c.scaf = 0;
      s.stats.lost++; s.lost[k] = (s.lost[k] || 0) + 1; s.lastLost = s.time; addLog(s, `${k} lost to her husk`);
      const bd = buildingAt(s, k);
      if (bd) {
        s.sites[k] = bd.kind; s.siteLevels[k] = bd.level;
        s.buildings = s.buildings.filter((x) => x !== bd); s.queue = s.queue.filter((id) => id !== bd.id);
        for (const caste of ['builders', 'nurses']) { const extra = s.castes[caste] - limitOf(s, caste); if (extra > 0) { s.castes[caste] -= extra; s.castes.workers += extra; } }
        standDown(s);
        addLog(s, `${T.buildings[bd.kind].label} at ${k} stood down`);
      }
    }
    s.herBees = s.herBees.filter((x) => x.left > 0);
    // Raise a site: one a second, the nearest the Heart first, once its ground is held. It has held its points since it was placed.
    const ready = Object.keys(s.sites).filter((k) => canStand(s, k)).sort((a, b) => DEPTH[a] - DEPTH[b] || (a < b ? -1 : 1));
    if (ready.length) {
      const k = ready[0], kind = s.sites[k];
      const level = s.siteLevels[k] || 1;
      delete s.sites[k]; delete s.siteLevels[k];
      s.buildings.push({ id: s.nextId++, kind, cell: k, level, work: 0 });
      s.stats.deployed++; addLog(s, `${T.buildings[kind].label} raised at ${k}`);
    }
    return s;
  }

  // The front's word.
  function word(s, p) {
    if (s.fallen) return 'Fallen';
    if (!(p || plan(s)).struck.length) return 'Stalled';
    if (s.lastLost != null && s.time - s.lastLost < 300 && s.lastLost >= s.lastTaken) return 'Contested';
    return s.time - s.lastTaken < 600 || s.time < 600 ? 'Advancing' : 'Striking';
  }

  // Tending actions. Each returns the state, changed or not.
  function act(s, a) {
    const next = act1(s, a);
    // The share holds after every action.
    if (!next.fallen) balance(next, plan(next).use);
    return next;
  }
  function act1(s, a) {
    switch (a.type) {
      // A bee to or from the nurses, the builders or 'unposted' (no caste). 'workers' is the workers and soldiers together: the share says which it is.
      // A target that stood at the caste's count follows it.
      case 'move': {
        const name = (c) => (c === 'soldiers' ? 'workers' : c);
        const from = name(a.from), to = name(a.to);
        const count = (c) => (c === 'unposted' ? s.unposted : c === 'workers' ? s.castes.workers + s.castes.soldiers : s.castes[c]);
        const add = (c, n) => {
          if (c === 'unposted') { s.unposted += n; return; }
          if (c === 'workers') { s.castes.workers += n; if (s.castes.workers < 0) { s.castes.soldiers += s.castes.workers; s.castes.workers = 0; } return; }
          if (s.targets[c] != null && s.targets[c] === s.castes[c]) s.targets[c] += n;
          s.castes[c] += n;
        };
        for (let i = 0; i < (a.n || 1); i++) {
          if (from === to || count(from) < 1) break;
          if (to !== 'unposted' && to !== 'workers' && s.castes[to] >= limitOf(s, to)) break;
          add(from, -1); add(to, 1);
        }
        break;
      }
      case 'target': if (s.targets[a.caste] != null) s.targets[a.caste] = Math.max(0, Math.round(a.value)); break;
      // Nurses or builders want all their room, or only their target.
      case 'fill': if (s.fill[a.caste] != null) s.fill[a.caste] = !!a.value; break;
      // The soldiers' share of the workers and soldiers together, in steps of a twentieth.
      case 'share': s.share = Math.max(0, Math.min(1, Math.round(a.value * 20) / 20)); break;
      case 'stopAtRoom': s.stopAtRoom = !!a.value; break;
      // How many walls the hive keeps on each of its cells of the front.
      case 'keep': s.keep = Math.max(0, Math.min(wallCap(s), Math.round(a.value))); s.keepAll = false; break;
      // Keep every wall a cell can hold, or go back to a number: the number starts at what was being kept.
      case 'keepAll': if (!a.value) s.keep = keepOf(s); s.keepAll = !!a.value; break;
      case 'autoTrain': s.autoTrain = !!a.value; break;
      // Train a champion from a soldier, or `n` of them: honey, a soldier, and room in an armoury.
      case 'train': {
        for (let i = 0; i < (a.n || 1); i++) if (!train1(s)) break;
        break;
      }
      // One more point of the allowance.
      case 'point': {
        const price = pointPrice(s);
        if (s.honey < price) break;
        s.honey -= price; s.stats.honeySpent += price; s.bought++;
        break;
      }
      case 'push': s.orders.push = a.value; break;
      // The rally marker: one cell of hers, or none.
      case 'rally': s.orders.rally = a.cell && s.cells[a.cell] && s.cells[a.cell].side === 'shell' ? a.cell : null; break;
      // Move nurses or builders one place earlier (-1) or later (1) in the order new bees are offered in.
      case 'prefer': {
        const list = s.order.slice(), i = list.indexOf(a.caste), j = i + a.dir;
        if (i < 0 || j < 0 || j >= list.length) break;
        [list[i], list[j]] = [list[j], list[i]]; s.order = list;
        break;
      }
      // One level of a strength kind, or `n` of them, or as many as the honey covers (`n: 'max'`).
      case 'strength': {
        if (s.strength[a.caste] == null) break;
        const n = a.n === 'max' ? Infinity : a.n || 1;
        for (let i = 0; i < n; i++) {
          const price = strengthPrice(s, a.caste);
          if (s.honey < price) break;
          s.honey -= price; s.stats.honeySpent += price; s.strength[a.caste]++;
        }
        break;
      }
      // Placing needs the building's points free. On held ground it stands at once; on her ground it is a site, which holds its points until the hive raises it.
      case 'place': {
        if (!T.buildings[a.kind] || !mayPlace(s, a.cell) || freePoints(s) < T.buildings[a.kind].points) break;
        if (canStand(s, a.cell)) {
          s.buildings.push({ id: s.nextId++, kind: a.kind, cell: a.cell, level: 1, work: 0 });
          addLog(s, `${T.buildings[a.kind].label} placed`);
        } else s.sites[a.cell] = a.kind;
        break;
      }
      // Taking a building down frees its points; its levels are lost and no honey comes back. A site is removed and its points freed.
      case 'takeDown': {
        if (s.sites[a.cell]) { delete s.sites[a.cell]; delete s.siteLevels[a.cell]; break; }
        const b = buildingAt(s, a.cell);
        if (!b) break;
        s.buildings = s.buildings.filter((x) => x !== b); s.queue = s.queue.filter((id) => id !== b.id);
        // Bees past their caste's room join the caste that takes the rest.
        for (const c of ['builders', 'nurses']) { const over = s.castes[c] - limitOf(s, c); if (over > 0) { s.castes[c] -= over; s.castes.workers += over; } }
        standDown(s);
        break;
      }
      // Moving a building is free, and it keeps its level and its work.
      case 'moveBuilding': { const b = byId(s, a.id); if (b && canStand(s, a.cell) && !s.sites[a.cell]) b.cell = a.cell; break; }
      case 'queue': { const b = byId(s, a.id); if (b && queueable(s, b) > 0) s.queue.push(b.id); break; }
      case 'unqueue': if (a.index >= 0 && a.index < s.queue.length) s.queue.splice(a.index, 1); break;
      // The Queen power carried from Naamah: chosen once, before the first session.
      case 'power': if (s.time === 0 && !s.power && T.powers[a.value]) return newAttempt(s.attempt, a.value); break;
      case 'swarm': return newAttempt(s.attempt + 1);
    }
    return s;
  }

  function toHer(s) { return Math.min(...held(s).map((k) => TO_HER[k])); }
  const snapshot = (s) => ({ time: s.time, stats: { ...s.stats }, lost: { ...s.lost }, ground: held(s).length, toHer: toHer(s), bees: s.bees, honey: s.honey, fallen: s.fallen });
  // What changed between a snapshot and now: the return report.
  const report = (before, s) => ({
    seconds: s.time - before.time, ground: [before.ground, held(s).length],
    levels: s.stats.levels - before.stats.levels, honey: s.stats.honeyMade - before.stats.honeyMade,
    hatched: s.stats.hatched - before.stats.hatched, raised: s.stats.raised - before.stats.raised,
    raiseHoney: s.stats.raiseHoney - before.stats.raiseHoney, raiseWaited: s.stats.raiseWaited - before.stats.raiseWaited, deployed: s.stats.deployed - before.stats.deployed,
    came: s.stats.came - before.stats.came, broke: s.stats.broke - before.stats.broke, waxLaid: s.stats.waxLaid - before.stats.waxLaid,
    scaffolds: s.stats.scaffolds - before.stats.scaffolds, scaffoldHoney: s.stats.scaffoldHoney - before.stats.scaffoldHoney, wallsBroken: s.stats.wallsBroken - before.stats.wallsBroken, trained: s.stats.trained - before.stats.trained, autoTrained: s.stats.autoTrained - before.stats.autoTrained, trainHoney: s.stats.trainHoney - before.stats.trainHoney,
    lost: Object.keys(s.lost).map((k) => [k, s.lost[k] - ((before.lost || {})[k] || 0)]).filter((x) => x[1] > 0), taken: s.stats.taken - before.stats.taken,
    stalled: s.stats.stalled - before.stats.stalled, harried: s.stats.harried - before.stats.harried, toHer: [before.toHer, toHer(s)], fell: !before.fallen && s.fallen,
  });

  root.LT = { T, CELLS, KEYS, NB, HEART, HER_HEART, DEPTH, TO_HER, CASTES, KINDS, MAX_LEVEL, newAttempt, step, act, plan, word, held, buildingAt, byId, limitOf, wantOf, recoverOf, recoverNow, hiveFront, byWax, beeEvery, herStrike, waxCap, wallCap, keepOf, startWalls, scaffoldPrice, alarm, championRoom, championPrice, soldiersWanted, roomIn, mended, dist, GD, allowance, freePoints, mayPlace, factorOf, strengthPrice, pointPrice, cellHoney, canStand, queueable, warmthOf, toHer, snapshot, report };
})(globalThis);
