import { bounty, carriedDeedsOn, carriedOn, groundOf, HEART, heartOf, initialState, isPlanet, isShellId, layOut, shellById, startingHusks, TUNING, type Deeds } from '../engine/engine';
import { D } from '../engine/num';
import { encode } from './codec';
import { deedsFit, isPlain } from './shape';

/**
 * The save's envelope and how an older one is brought up to the current
 * version: the migrations, one per version.
 */

/**
 * What is written to storage and exported, as JSON. `format` tells the
 * rewrite's saves from the game as built's, whose envelopes had none (ADR
 * 0017). `state` is the GameState with every `Num` replaced by
 * `{ "$num": [sign, layer, mag] }`. `revision` rises by one with every write,
 * so a newer save can be told from an older.
 */
export interface SaveBlob {
  readonly format: typeof FORMAT;
  readonly version: number;
  readonly revision: number;
  /** Wall-clock ms of the write. */
  readonly savedAt: number;
  readonly state: unknown;
}

/** The rewrite's save format. */
export const FORMAT = 'hive';

/** The version a save is written at. Bump it, and add a migration, whenever the saved state's shape changes in a way old saves cannot load. */
export const SAVE_VERSION = 19;

/**
 * Migrations, keyed by the version they upgrade from: `MIGRATIONS[n]` turns a
 * version-n blob into a version-(n+1) blob. A migration may meet a malformed
 * state; it passes it on and the shape check rejects it.
 */
export const MIGRATIONS: Readonly<Record<number, (blob: SaveBlob) => SaveBlob>> = {
  // 2 brings the map (spec 02): a fresh Lilith, seeded from the envelope.
  1: (blob) => ({
    ...blob,
    version: 2,
    state: isPlain(blob.state) ? { ...blob.state, map: encode(layOut(envelopeSeed(blob.savedAt, blob.revision), LILITH)) } : blob.state,
  }),
  // 3 brings the hive's life (spec 02, The simulation): a fresh brood, nothing carried. The tally is version 19's (`withTally`).
  2: (blob) => ({
    ...blob,
    version: 3,
    state: isPlain(blob.state) ? { ...blob.state, hive: (({ tally: _, ...hive }) => hive)(initialState().hive) } : blob.state,
  }),
  // 4 brings the front's word (spec 02): nothing played yet, no ground gained or lost.
  3: (blob) => ({
    ...blob,
    version: 4,
    state: isPlain(blob.state) && isPlain(blob.state.hive) ? { ...blob.state, hive: { ...blob.state.hive, played: 0, gained: null, lost: null } } : blob.state,
  }),
  // 5 brings the return report (spec 03): the ground taken and lost so far, Lilith's fall, and no start kept for a session or report under way.
  4: (blob) => ({ ...blob, version: 5, state: withReportCounts(blob.state) }),
  // 6 brings the Grimoire (spec 03): nothing read, nothing flagged; the next pass of time flags what the hive already shows. A literal, not NO_GRIMOIRE: a migration writes version 6's shape whatever a new game's becomes.
  5: (blob) => ({ ...blob, version: 6, state: isPlain(blob.state) ? { ...blob.state, grimoire: { seen: [], flagged: [] } } : blob.state }),
  // 7 brings the orders and buildings (spec 04): the default orders, the bees cast as they were, the default plan, no buildings and nothing deployed or lost. Literals, as version 7 wrote them.
  6: (blob) => ({ ...blob, version: 7, state: withOrders(blob.state) }),
  // 8 brings strength (spec 05): no levels of any kind, no allowance points bought. A literal, as version 8 wrote it. A report owed is untouched: it reads no strength.
  7: (blob) => ({
    ...blob,
    version: 8,
    state: isPlain(blob.state) ? { ...blob.state, strength: { levels: { brood: 0, stingers: 0, wax: 0 }, points: 0 } } : blob.state,
  }),
  // 9 brings the ladder (spec 06): every older save attempts Lilith, the only shell before it, bound to no vows; her fall, if she has fallen, is recorded and paid.
  8: (blob) => ({ ...blob, version: 9, state: withLadder(blob.state) }),
  // 10 brings the carried plate (spec 07): owed if the save's planet time already grants an option, else never. Planet time of the wrong shape is passed on for the shape check to reject.
  9: (blob) => ({ ...blob, version: 10, state: withCarried(blob.state) }),
  // 11 brings the spur, the nectary and the nurse (spec 07): none of either kind deployed or lost, in the hive's counts by kind and a return report's start's, and a nurse share of 0 with no nurses hatched. Shapes that don't fit are passed on for the shape check to reject.
  10: (blob) => ({ ...blob, version: 11, state: withNurses(withNewKindCounts(blob.state)) }),
  // 12 brings the carried plate's achievements (spec 08): owed if the save's built deeds award any, else never. Deeds of the wrong shape are passed on for the shape check to reject.
  11: (blob) => ({ ...blob, version: 12, state: withCarriedDeeds(blob.state) }),
  // 13 brings placement and sites (spec 04, Placement and sites; ADR 0018): the build plan dropped, no site made from it, no Temenos mark (an attempt in progress already had its Temenos building), and the build plan's Grimoire entry gone from those read.
  12: (blob) => ({ ...blob, version: 13, state: withSites(blob.state) }),
  // 14 renames the threshold shell Propylaia (ADR 0020): her old id in the ladder, its defeats and the bivouac's choice, and her Grimoire entry's old name among those read, become hers. Nothing else moves.
  13: (blob) => ({ ...blob, version: 14, state: withPropylaia(blob.state) }),
  // 15 brings the tended hive's castes and cell levels (#340), a stop-gap until #350 begins an attempt in progress again: the brood kept, no builders or nurses kept, a new attempt's caste mix with the soldiers' share kept, no cell levels, and the wax strength kind dropped with the hive's recovery.
  14: (blob) => ({ ...blob, version: 15, state: withTendedCastes(blob.state) }),
  // 16 brings strength in four kinds (#343): foragers and craft at level 0 beside the brood and stingers kept.
  15: (blob) => ({ ...blob, version: 16, state: withFourKinds(blob.state) }),
  // 17 brings buildings on points, their levels and the champions (#342), a stop-gap until #350 begins an attempt in progress again: the retired kinds dropped, standing or marked, with their counts and Grimoire entries; no building levels, an empty build-up order, the training on, no champions.
  16: (blob) => ({ ...blob, version: 17, state: withBuildingPoints(blob.state) }),
  // 18 brings her push back (#344): walls, her husks, the walls kept, wax processing and the chandlery.
  17: (blob) => ({ ...blob, version: 18, state: withPushBack(blob.state) }),
  // 19 brings the tally (#348), a stop-gap until #350: nothing counted, in the hive and in a return report's start; a tally already there is kept.
  18: (blob) => ({ ...blob, version: 19, state: withTally(blob.state) }),
};

/** Nothing counted, as version 19 wrote it: a literal, whatever a new attempt's tally becomes. */
const EMPTY_TALLY = encode({
  made: D(0),
  hatched: 0,
  nursesHatched: 0,
  buildersHatched: 0,
  levels: 0,
  builtUp: { nursery: 0, lodge: 0, armoury: 0, comb: 0, chandlery: 0, nectary: 0 },
  builtUpHoney: D(0),
  waited: 0,
  waxLaid: 0,
  scaffolds: 0,
  scaffoldHoney: D(0),
  wallsEmptied: 0,
  husksCame: 0,
  husksDied: 0,
  lostTo: {},
  trained: 0,
  trainedByHive: 0,
  trainingHoney: D(0),
  harried: 0,
});

/**
 * A version 18 state with the hive's tally (#348), a stop-gap until #350:
 * nothing counted in the hive, nor in the start a session, breather or
 * report kept, so a report under way counts from the load. A tally already
 * there is kept.
 */
function withTally(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const counted = (holder: unknown): unknown => (isPlain(holder) ? { tally: EMPTY_TALLY, ...holder } : holder);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  return { ...state, hive: counted(state.hive), session: start(state.session), report: start(state.report) };
}

/**
 * A version 17 state with her push back (#344), a stop-gap until #350
 * restarts an attempt in progress: on a shell that sends husks every held
 * cell but the Heart holds `wax.walls` full walls with their scaffolds, and
 * her first husk is due after her `every` seconds; every wall kept; wax
 * processing at level 0; no chandlery counted.
 */
function withPushBack(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const shell = isPlain(state.ladder) && isShellId(state.ladder.shell) ? shellById(state.ladder.shell) : null;
  const cells = isPlain(state.map) && isPlain(state.map.cells) ? state.map.cells : {};
  const full = { wax: TUNING.wax.walls * TUNING.wax.wall, scaffolds: TUNING.wax.walls };
  const walls = shell?.husks ? Object.fromEntries(Object.entries(cells).filter(([k, c]) => k !== HEART && isPlain(c) && c.side === 'hive').map(([k]) => [k, full])) : {};
  const husks = shell === null ? { next: 0, flying: [] } : startingHusks(shell);
  const counts = (byKind: unknown): unknown => (isPlain(byKind) ? { chandlery: 0, ...byKind } : byKind);
  const counted = (holder: unknown): unknown => (isPlain(holder) ? { ...holder, deployed: counts(holder.deployed), buildingsLost: counts(holder.buildingsLost) } : holder);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  const orders = isPlain(state.orders) ? { keep: 'all', ...state.orders } : state.orders;
  const strength = isPlain(state.strength) && isPlain(state.strength.levels) ? { ...state.strength, levels: { waxProcessing: 0, ...state.strength.levels } } : state.strength;
  return { ...state, walls, husks, orders, strength, hive: counted(state.hive), session: start(state.session), report: start(state.report) };
}

/** A version 15 state with foragers and craft at level 0 beside its brood and stingers; a level already there is kept. */
function withFourKinds(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.strength) || !isPlain(state.strength.levels)) return state;
  return { ...state, strength: { ...state.strength, levels: { foragers: 0, craft: 0, ...state.strength.levels } } };
}

/** The kinds #342 retired (spec 04, The tended hive): a version 16 save may hold them, standing, marked or counted. */
const RETIRED = ['fort', 'spur'];

/** A version 16 state with buildings on points: the retired kinds dropped, the counts by kind recast, building levels, the build-up order, the training and champions. */
function withBuildingPoints(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const kept = (placed: unknown): unknown => (isPlain(placed) ? Object.fromEntries(Object.entries(placed).filter(([, kind]) => !RETIRED.includes(kind as string))) : placed);
  const counts = (byKind: unknown): unknown =>
    isPlain(byKind) ? { nursery: 0, lodge: 0, armoury: 0, comb: byKind.comb, nectary: byKind.nectary } : byKind;
  const counted = (holder: unknown): unknown => (isPlain(holder) ? { ...holder, deployed: counts(holder.deployed), buildingsLost: counts(holder.buildingsLost) } : holder);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  const hive = isPlain(state.hive) ? { ...(counted(state.hive) as object), champions: 0, raising: false } : state.hive;
  const orders = isPlain(state.orders) ? { ...state.orders, buildUp: [], train: true } : state.orders;
  const grimoire = isPlain(state.grimoire) && Array.isArray(state.grimoire.seen) ? { ...state.grimoire, seen: state.grimoire.seen.filter((c: unknown) => c !== 'Fort' && c !== 'Spur') } : state.grimoire;
  return { ...state, buildings: kept(state.buildings), sites: kept(state.sites), buildingLevels: {}, hive, orders, grimoire, session: start(state.session), report: start(state.report) };
}

/** The threshold shell's id and Grimoire entry before ADR 0020 renamed her. */
const OLD_ID = 'naamah';
const OLD_ENTRY = 'Naamah';

/** A version 13 state with Propylaia's id and entry in place of her old ones, wherever a save names a shell or an entry read. */
function withPropylaia(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const id = (shell: unknown): unknown => (shell === OLD_ID ? 'propylaia' : shell);
  const named = (holder: unknown): unknown => (isPlain(holder) ? { ...holder, shell: id(holder.shell) } : holder);
  const ladder = isPlain(state.ladder) ? { ...state.ladder, shell: id(state.ladder.shell), defeats: Array.isArray(state.ladder.defeats) ? state.ladder.defeats.map(named) : state.ladder.defeats } : state.ladder;
  const grimoire = isPlain(state.grimoire) && Array.isArray(state.grimoire.seen) ? { ...state.grimoire, seen: state.grimoire.seen.map((c: unknown) => (c === OLD_ENTRY ? 'Propylaia' : c)) } : state.grimoire;
  return { ...state, ladder, bivouac: named(state.bivouac), grimoire };
}

/** A version 14 state with the tended hive's castes, caste mix and cell levels in place of the caste broods and the nurse share. */
function withTendedCastes(state: unknown): unknown {
  if (!isPlain(state)) return state;
  // A version 14 hive keeps no builders or nurses; a caste or order already in the new shape is kept as it is.
  const kept = (x: unknown): unknown => (typeof x === 'number' ? x : 0);
  const hive = isPlain(state.hive) ? (({ soldierBrood: _s, nurseBrood: _n, ...rest }) => ({ ...rest, builders: kept(rest.builders), nurses: kept(rest.nurses) }))(state.hive) : state.hive;
  const orders = isPlain(state.orders)
    ? { capped: true, nurses: 'all', builders: 'all', first: 'nurses', ...(({ nurses: share, ...rest }) => (typeof share === 'number' ? rest : { ...rest, nurses: share }))(state.orders) }
    : state.orders;
  const strength = isPlain(state.strength) && isPlain(state.strength.levels) ? { ...state.strength, levels: (({ wax: _w, ...rest }) => rest)(state.strength.levels) } : state.strength;
  return { ...state, hive, orders, strength, levels: {} };
}

/** A version 12 state with sites and the Temenos mark in place of the build plan: the standing buildings kept, no sites, the mark `none`, and `Build plan` no longer among the entries read. */
function withSites(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { buildPlan: _plan, ...rest } = state;
  const grimoire = isPlain(state.grimoire) && Array.isArray(state.grimoire.seen) ? { ...state.grimoire, seen: state.grimoire.seen.filter((c: unknown) => c !== 'Build plan') } : state.grimoire;
  return { ...rest, sites: {}, temenos: 'none', grimoire };
}

/** A version 10 state with spur and nectary counts of 0 beside comb's and fort's: the hive's, and the start a session or report under way kept. */
function withNewKindCounts(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const counts = (byKind: unknown): unknown => (isPlain(byKind) ? { ...byKind, spur: 0, nectary: 0 } : byKind);
  const counted = (kept: unknown): unknown => (isPlain(kept) ? { ...kept, deployed: counts(kept.deployed), buildingsLost: counts(kept.buildingsLost) } : kept);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  return { ...state, hive: counted(state.hive), session: start(state.session), report: start(state.report) };
}

/** A version 10 state with a nurse share of 0 in its orders and no nurse brood: the soldiers' share, the brood and the rest as they were. */
function withNurses(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const orders = isPlain(state.orders) ? { ...state.orders, nurses: 0 } : state.orders;
  const hive = isPlain(state.hive) ? { ...state.hive, nurseBrood: 0 } : state.hive;
  return { ...state, orders, hive };
}

/** A version 11 state with `carriedDeeds`: owed if its built deeds award an achievement, else never owed. */
function withCarriedDeeds(state: unknown): unknown {
  if (!isPlain(state) || !deedsFit(state.deeds)) return state;
  return { ...state, carriedDeeds: carriedDeedsOn(state.deeds as Deeds | null) };
}

/** A version 9 state with `carried`: owed if its planet time already grants an option, else never owed. */
function withCarried(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.planetTime)) return state;
  const planetTime = Object.fromEntries(Object.entries(state.planetTime).filter(([p, s]) => isPlanet(p) && typeof s === 'number'));
  return { ...state, carried: carriedOn({ planetTime }) };
}

/** Lilith, the shell every save before version 9 was laid out as. */
const LILITH = shellById('lilith');

/**
 * A version 8 state with spec 06's ladder: attempting Lilith, no Queen
 * powers, bound to no vows, out of the bivouac, and no royal jelly, unless her heart is held. Then her defeat is
 * recorded, with no vows, at the credited time saved, and her first bounty
 * paid (spec 06, Save). The bounty is the engine's, so a save migrated pays
 * what her first defeat pays in play. A return report's start keeps the
 * royal jelly there was then, so the report shows no tribute. Each session
 * in the history records the planet its time was credited to: its habit's
 * now, ☉ for none, as no habit could be re-attuned before version 9.
 */
function withLadder(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const habits: unknown[] = Array.isArray(state.habits) ? state.habits : [];
  const planetOf = (habit: unknown): unknown => {
    const kept = habits.find((h) => isPlain(h) && h.id === habit);
    return isPlain(kept) ? kept.planet : 'Sun';
  };
  const cells = isPlain(state.map) && isPlain(state.map.cells) ? state.map.cells : {};
  // Lilith's heart on the ground the map was laid out on: before #304 her rectangle's (`groundOf`).
  const heart = cells[heartOf(groundOf(LILITH, cells))];
  const fell = isPlain(heart) && heart.side === 'hive';
  const jelly = fell ? bounty(LILITH, 0, []) : 0;
  // A return report's start keeps the royal jelly then: none if she fell after it, else all there is (no tribute was paid before version 9).
  const fellAt = isPlain(state.hive) && typeof state.hive.fellAt === 'number' ? state.hive.fellAt : null;
  const start = (from: unknown): unknown =>
    isPlain(from) ? { ...from, jelly: encode(D(fellAt !== null && typeof from.played === 'number' && fellAt > from.played ? 0 : jelly)) } : from;
  return {
    ...state,
    ladder: { shell: 'lilith', defeats: fell ? [{ shell: 'lilith', vows: [], credited: state.credited }] : [] },
    jelly: encode(D(jelly)),
    queen: { fecund: 0, viaticum: 0, quickening: 0, temenos: 0 },
    vows: [],
    bivouac: null,
    session: isPlain(state.session) ? { ...state.session, from: start(state.session.from) } : state.session,
    report: isPlain(state.report) ? { ...state.report, from: start(state.report.from) } : state.report,
    history: Array.isArray(state.history) ? state.history.map((e: unknown) => (isPlain(e) && e.kind === 'session' ? { ...e, planet: planetOf(e.habit) } : e)) : state.history,
  };
}

/**
 * A version 6 state with spec 04's fields: the default orders (35% soldiers,
 * push `wide`, no rally marker), and a soldier brood of the floor of 35% of the whole bees, so the castes
 * read exactly as they did (soldiers the floor of it, workers the rest);
 * the default plan `comb · fort · comb` at its first kind, no buildings,
 * nothing deployed or lost, and a return report's start kept reading nothing
 * deployed or lost.
 */
function withOrders(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.hive)) return state;
  const brood = state.hive.brood;
  const soldierBrood = typeof brood === 'number' ? Math.floor(Math.floor(brood) * 0.35) : brood;
  const none = () => ({ comb: 0, fort: 0 });
  const start = (from: unknown): unknown => (isPlain(from) ? { ...from, deployed: none(), buildingsLost: none() } : from);
  return {
    ...state,
    orders: { soldiers: 35, push: 'wide', rally: null },
    buildings: {},
    buildPlan: { kinds: ['comb', 'fort', 'comb'], next: 0 },
    hive: { ...state.hive, soldierBrood, deployed: none(), buildingsLost: none() },
    session: isPlain(state.session) ? { ...state.session, from: start(state.session.from) } : state.session,
    report: isPlain(state.report) ? { ...state.report, from: start(state.report.from) } : state.report,
  };
}

/**
 * A version 4 state with the return report's fields: the hive's ground
 * beyond its starting ground counted as taken, none lost, Lilith's fall at
 * the step played if she has fallen, and no start kept for the session (so a
 * report shows its header and its breather banked only).
 */
function withReportCounts(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.hive) || !isPlain(state.map) || !isPlain(state.map.cells) || !isPlain(state.session)) return state;
  const cells = state.map.cells;
  const sideOf = (key: string): unknown => (isPlain(cells[key]) ? cells[key].side : undefined);
  const lilith = groundOf(LILITH, cells);
  const start = typeof state.map.seed === 'number' ? Object.values(layOut(state.map.seed, lilith).cells).filter((c) => c.side === 'hive').length : 0;
  const ground = Object.keys(cells).filter((key) => sideOf(key) === 'hive').length;
  const fellAt = sideOf(heartOf(lilith)) === 'hive' ? state.hive.played : null;
  return {
    ...state,
    hive: { ...state.hive, cellsTaken: Math.max(0, ground - start), cellsLost: 0, fellAt },
    session: { ...state.session, from: null },
  };
}

/**
 * A seed for a save that has no map, derived from its envelope's `savedAt`
 * and `revision` (FNV-1a over both), so laying one out stays pure: the same
 * save always gets the same Lilith.
 */
export function envelopeSeed(savedAt: unknown, revision: unknown): number {
  let h = 0x811c9dc5;
  for (const ch of `${String(savedAt)}:${String(revision)}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}
