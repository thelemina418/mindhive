/**
 * How an older save is brought up to the current version: the migrations, one
 * per version, and the Grimoire concepts an old version could not record.
 */
import { anySignAffordable, FIRST_SEED, generateHive, OPENING_ALLOWANCE, reveal, session as freshSession, type GameState } from '../engine/engine';
import { add, ZERO, type Num } from '../engine/num';
import { encode, numOf } from './codec';
import { isPlain, type Plain } from './shape';

/**
 * What is written to storage and exported, as JSON. `state` is the GameState
 * with every `Num` replaced by `{ "$num": [sign, layer, mag] }`. `revision`
 * rises by one with every write, so a newer save can be told from an older.
 */
export interface SaveBlob {
  readonly version: number;
  readonly revision: number;
  /** Wall-clock ms of the write. */
  readonly savedAt: number;
  readonly state: unknown;
}

/**
 * Migrations, keyed by the version they upgrade from: `MIGRATIONS[n]` turns a
 * version-n blob into a version-(n+1) blob. Add an entry here, and bump
 * SAVE_VERSION in store.ts, whenever the shape of a saved state changes in a way old saves
 * cannot load. A migration may meet a malformed state; it passes it on and the
 * shape check rejects it.
 */
export const MIGRATIONS: Record<number, (blob: SaveBlob) => SaveBlob> = {
  // v2: the session records its trusted and provisional seconds, and the state
  // carries its clock. A v1 save's clock is its write time.
  1: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 2 };
    const { provisional, session, ...rest } = blob.state;
    const clock = typeof blob.savedAt === 'number' && Number.isFinite(blob.savedAt) ? blob.savedAt : null;
    return {
      ...blob,
      version: 2,
      state: { ...rest, session: isPlain(session) ? { ...session, trusted: 0, provisional } : session, clock },
    };
  },
  // v3: the state carries the hive and the Tide store. A v2 save gets the
  // first hive (laid out again at v13) and no Tide.
  2: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 3 };
    return { ...blob, version: 3, state: { ...blob.state, tide: encode(ZERO), hive: encode(generateHive(FIRST_SEED, 0)) } };
  },
  // v4: provisional time and the honesty report hold the Tide fixed in hidden
  // focus alongside its honey. A v3 save held none.
  3: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 4 };
    const { session, honesty } = blob.state;
    const noTide = (away: unknown) => (isPlain(away) ? { ...away, tide: encode(ZERO) } : away);
    return {
      ...blob,
      version: 4,
      state: {
        ...blob.state,
        session: isPlain(session) ? { ...session, provisional: noTide(session.provisional) } : session,
        honesty: noTide(honesty),
      },
    };
  },
  // v5: the state carries habits, and a focus session records its habit and
  // planned length. A v4 save has no habits; one caught mid-focus has no habit
  // to credit, so its session is ended at its save time and credits nothing
  // new (its provisional time is dropped; any report already owed is kept).
  4: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 5 };
    const { session } = blob.state;
    const savedAt = typeof blob.savedAt === 'number' && Number.isFinite(blob.savedAt) ? blob.savedAt : null;
    const migrated = !isPlain(session)
      ? session
      : session.mode === 'flow'
        ? encode(freshSession('tending', savedAt))
        : { ...session, habit: null, minutes: null };
    return { ...blob, version: 5, state: { ...blob.state, session: migrated, habits: [], habitCount: 0, lastHabit: null } };
  },
  // v6: the state carries the session history, the banked breather and the
  // end-of-session report, and a session counts the honey its trusted time
  // made. A v5 save has no history, breather or report; one caught mid-focus
  // counts its honey from the load on.
  5: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 6 };
    const { session } = blob.state;
    const counted = isPlain(session) ? { ...session, made: encode(ZERO) } : session;
    return { ...blob, version: 6, state: { ...blob.state, session: counted, history: [], banked: null, report: null } };
  },
  // v7: a focus session records whether it is paused. No v6 session was.
  6: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 7 };
    const { session } = blob.state;
    return { ...blob, version: 7, state: { ...blob.state, session: isPlain(session) ? { ...session, paused: false } : session } };
  },
  // v8: the state carries credited focus time per planet, and provisional time
  // remembers the planet it would credit. A v7 save starts every planet at
  // zero; its session's provisional time is held for the session habit's
  // planet, and a report already owed credits no planet.
  7: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 8 };
    const { session, honesty, habits } = blob.state;
    const planetOf = (habit: unknown) =>
      (Array.isArray(habits) ? habits.find((h) => isPlain(h) && h.id === habit)?.planet : undefined) ?? null;
    const held = (away: unknown, planet: unknown) => (isPlain(away) ? { ...away, planet } : away);
    return {
      ...blob,
      version: 8,
      state: {
        ...blob.state,
        planetTime: {},
        session: isPlain(session) ? { ...session, provisional: held(session.provisional, planetOf(session.habit)) } : session,
        honesty: held(honesty, null),
      },
    };
  },
  // v9: the state carries the running breather. A v8 save had none running.
  8: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 9 };
    return { ...blob, version: 9, state: { ...blob.state, breather: null } };
  },
  // v10: the state carries the Almanac's daily intentions. A v9 save set none.
  9: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 10 };
    return { ...blob, version: 10, state: { ...blob.state, intentions: {} } };
  },
  // v11: the state carries the Grimoire. A v10 save starts with nothing seen
  // and nothing appeared; `read` then reveals what its state shows, by the
  // same predicates as play (GRIMOIRE_FROM).
  10: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 11 };
    return { ...blob, version: 11, state: { ...blob.state, grimoire: { appeared: [], seen: [] } } };
  },
  // v12: three shape changes.
  // - Allowance is derived from planet level, so the hive keeps only its base:
  //   a v11 hive stored ☉ and ☽ as opening base plus level, and gets back the
  //   opening base (the only way either could have grown).
  // - Provisional time keeps each planet's seconds apart (`planets`) instead
  //   of one `planet` for the whole stretch: a v11 stretch credits its one
  //   planet with all of it, as v11 did.
  // - History entries and the report carry a `kind`, told from the shape
  //   (a breather's has `released`).
  11: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 12 };
    const { hive, session, honesty, history, report } = blob.state;
    const base = (h: unknown) => {
      if (!isPlain(h) || !isPlain(h.allowance)) return h;
      return { ...h, allowance: { ...h.allowance, planets: { ...(isPlain(h.allowance.planets) ? h.allowance.planets : {}), ...OPENING_ALLOWANCE } } };
    };
    const split = (away: unknown) => {
      if (!isPlain(away)) return away;
      const { planet, ...rest } = away;
      // An earlier migration may have written the current shape already.
      if (isPlain(away.planets)) return rest;
      return { ...rest, planets: typeof planet === 'string' ? { [planet]: away.awaySeconds } : {} };
    };
    const kinded = (e: unknown) => (isPlain(e) ? { ...e, kind: 'released' in e ? 'breather' : 'session' } : e);
    return {
      ...blob,
      version: 12,
      state: {
        ...blob.state,
        hive: base(hive),
        session: isPlain(session) ? { ...session, provisional: split(session.provisional) } : session,
        honesty: split(honesty),
        history: Array.isArray(history) ? history.map(kinded) : history,
        report: kinded(report),
      },
    };
  },
  // v13: the hive is generated from a seed (spec 04), its qliphoth carrying
  // resistance and locks. A v12 hive was the fixed opening ring, so it is
  // laid out again from the first seed, before any swarm, and its contents
  // carried over: before v13 only the opening cells, which stay open, could
  // be occupied. Nothing had been absorbed, conquered or unsealed yet, nor any
  // diversion held in provisional time or an owed honesty report, so the
  // session has diverted nothing and a session report shown has no conquest.
  12: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 13 };
    const { hive, session, honesty, report } = blob.state;
    const generated = encode(generateHive(FIRST_SEED, 0)) as Plain;
    const contents = isPlain(hive) ? hive.contents : undefined;
    const undiverted = (away: unknown) => (isPlain(away) ? { ...away, diverted: encode(ZERO) } : away);
    return {
      ...blob,
      version: 13,
      state: {
        ...blob.state,
        seed: FIRST_SEED,
        swarms: 0,
        absorbed: {},
        unsealed: [],
        hive: { ...generated, contents },
        session: isPlain(session)
          ? { ...session, provisional: undiverted(session.provisional), diverted: encode(ZERO), conquered: [], unsealed: [] }
          : session,
        honesty: undiverted(honesty),
        report: isPlain(report) && report.kind === 'session' ? { ...report, conquest: null } : report,
      },
    };
  },
  // v14: the state carries the zodiac's sign levels (spec 05). No v13 sign
  // had been bought, so every sign starts at level 0. `read` then reveals the
  // Zodiac if the save holds honey enough for an open sign (ZODIAC_FROM).
  13: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 14 };
    return { ...blob, version: 14, state: { ...blob.state, zodiac: {} } };
  },
  // v15: the state carries royal jelly, the Queen row's levels, the honey
  // made by this hive and, on the hive, the cell of each sanctum (spec 06).
  // No v14 save had swarmed, so it has no jelly, nothing bought, and its
  // first hive is its only hive: hive honey is all the
  // honey it made, read from what it recorded (sanctumSites, hiveHoneyOf).
  14: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 15 };
    const { hive } = blob.state;
    return {
      ...blob,
      version: 15,
      state: {
        ...blob.state,
        royalJelly: encode(ZERO),
        queen: {},
        hiveHoney: hiveHoneyOf(blob.state),
        hive: isPlain(hive) ? { ...hive, sanctums: sanctumSites(blob.state, hive) } : hive,
      },
    };
  },
  // v16: Citrinitas (spec 07). ♄ can be unsealed and Kronos placed, which a
  // v15 reader cannot load. The zodiac auto-buy toggle starts on (#23). No v15
  // hive had a Kronos, so it has no crystals (#20). The state carries decan
  // levels and the revealed decans (#24): no v15 save could reveal or buy one.
  // No v15 save could cross the Abyss (#22), and no v15 hive drew the
  // Supernals sanctum: a hive that maps the ♄ sanctum keeps its ring 5
  // unmapped until its next swarm draws the Supernals.
  15: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 16 };
    const state: Record<string, unknown> = { ...blob.state, autoBuy: true, decans: {}, revealedDecans: [], abyssCrossed: false };
    if (isPlain(blob.state.hive)) state.hive = { ...blob.state.hive, crystals: [] };
    return { ...blob, version: 16, state };
  },
  // v17: the hive records its averse shells (#35). No v16 hive laid any: a
  // Citrinitas hive keeps its corners as ordinary qliphoth until its next
  // swarm lays the shells.
  16: (blob) => {
    if (!isPlain(blob.state) || !isPlain(blob.state.hive)) return { ...blob, version: 17 };
    return { ...blob, version: 17, state: { ...blob.state, hive: { ...blob.state.hive, shells: {} } } };
  },
  // v18: the hive records its zodiacal shells (#45). No v17 hive laid any: a
  // Citrinitas hive keeps its cells as ordinary qliphoth until its next swarm
  // lays them. A v17 hive may be targeting the Supernals sanctum with a
  // planetary shell still standing, which the gate now forbids (#47): the
  // target is dropped, and what the sanctum has absorbed is kept.
  17: (blob) => {
    if (!isPlain(blob.state) || !isPlain(blob.state.hive)) return { ...blob, version: 18 };
    const hive = blob.state.hive;
    return { ...blob, version: 18, state: { ...blob.state, hive: { ...hive, signShells: {}, ...(targetsGatedSupernals(hive) ? { target: null } : {}) } } };
  },
  // v19: Rubedo (spec 08). Every Rubedo ticket's new fields join this one
  // migration (`atV19`): no v18 save could hold any of them. A crossed v18
  // save is in Rubedo as soon as it loads (#50) and keeps its hive until its
  // next swarm. Auto-swarm (#55) starts off with no threshold set, and the
  // finale (#53) unseen.
  18: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 19 };
    return { ...blob, version: 19, state: atV19(blob.state) };
  },
  // v20: focus sessions (spec 10, #81). The session mode once called 'flow'
  // is 'focus'; a v19 session caught in one loads in focus. The plan takes
  // the last-used habit's place, with no length yet, so Begin focus opens
  // the sheet as it did.
  19: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 20 };
    const { session, lastHabit, ...rest } = blob.state;
    const focus = isPlain(session) && session.mode === 'flow' ? { ...session, mode: 'focus' } : session;
    const plan = { habit: typeof lastHabit === 'string' ? lastHabit : null, length: null };
    return { ...blob, version: 20, state: { ...rest, session: focus, plan } };
  },
  // v21: the Opening (spec 10, #85), shown once before the first screen of a
  // new game. A v20 save is a game already under way, so its Opening is left.
  20: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 21 };
    return { ...blob, version: 21, state: { ...blob.state, openingSeen: true } };
  },
  // v22: session end (spec 11, #90). The Overrun and Mute settings, at their
  // defaults (on, and off), and an untimed session's hidden stretch: a v21
  // session held none apart from its provisional time.
  21: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 22 };
    const { session } = blob.state;
    const stretch = { awaySeconds: 0, held: encode(ZERO), tide: encode(ZERO), planets: {}, diverted: encode(ZERO), stone: encode(ZERO) };
    return { ...blob, version: 22, state: { ...blob.state, overrun: true, mute: false, session: adding(session, { stretch }) } };
  },
  // v23: a habit carries whether it is archived (#92). A v22 save archived none.
  22: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 23 };
    const { habits } = blob.state;
    return { ...blob, version: 23, state: { ...blob.state, habits: Array.isArray(habits) ? habits.map((h) => adding(h, { archived: false })) : habits } };
  },
  // v24: the state carries the tithe (spec 12, #99). A v23 hive diverted at Light.
  23: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 24 };
    return { ...blob, version: 24, state: { ...blob.state, tithe: 'Light' } };
  },
  // v25: the state carries whether it is in the bivouac (spec 13, #110). A v24 swarm founded its hive at once.
  24: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 25 };
    return { ...blob, version: 25, state: { ...blob.state, bivouac: false } };
  },
  // v26: unsealing ☿ grants its Conduit for good (spec 13, #111). A v25 hive
  // founded after ☿ was unsealed had only the Queen level's Conduits, so a
  // player with ☿ unsealed gets the one plus the Queen level at once. In the
  // bivouac the hive is unfurnished, and founding gives it.
  25: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 26 };
    const { unsealed, queen, hive, bivouac } = blob.state;
    if (bivouac === true || !Array.isArray(unsealed) || !unsealed.includes('Mercury') || !isPlain(hive) || !isPlain(hive.allowance)) {
      return { ...blob, version: 26 };
    }
    const level = isPlain(queen) && typeof queen.conduit === 'number' ? queen.conduit : 0;
    const allowance = { ...hive.allowance, sigils: adding(hive.allowance.sigils, { Conduit: 1 + level }) };
    return { ...blob, version: 26, state: { ...blob.state, hive: { ...hive, allowance } } };
  },
  // v27: a planet holds one practice (spec 14, #117, ADR 0011). The planets
  // holding a habit count as held since the bivouac, as if one had just
  // ended. A save with a habit on ☉, or a planet holding several, opens the
  // one-time Re-attunement; its archived habits and their history are kept.
  26: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 27 };
    const { habits } = blob.state;
    const planets = (Array.isArray(habits) ? habits : []).filter((h) => isPlain(h) && h.archived !== true).map((h) => (h as Plain).planet);
    const heldSinceBivouac = [...new Set(planets.filter((p) => p !== 'Sun'))];
    const reattunement = planets.includes('Sun') || new Set(planets).size !== planets.length;
    return { ...blob, version: 27, state: { ...blob.state, heldSinceBivouac, reattunement } };
  },
  // v28: Dignity (spec 14, #118), a planet's standing in this hive. A v27
  // save kept no record of focus since the hive was founded, so its hive
  // starts with none; planet levels are untouched.
  27: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 28 };
    return { ...blob, version: 28, state: { ...blob.state, dignity: {} } };
  },
  // v29: the Hour (spec 15, #124, ADR 0012). Until now a session levelled its
  // habit's planet, so every past session, the plan and a session under way
  // take their habit's planet as their Hour; a session with no habit took
  // none. Held time levelled and dignified the same planets, so its Dignity
  // share is its level share, ☉'s aside.
  28: (blob) => {
    if (!isPlain(blob.state)) return { ...blob, version: 29 };
    const { habits, plan, session, honesty, history, report } = blob.state;
    const planetOf = (habit: unknown): unknown => {
      const found = Array.isArray(habits) ? habits.find((h) => isPlain(h) && h.id === habit) : undefined;
      return isPlain(found) && found.planet !== 'Sun' ? (found.planet ?? null) : null;
    };
    const dignified = (away: unknown): unknown => {
      if (!isPlain(away) || !isPlain(away.planets)) return away;
      const { Sun: _sun, ...dignity } = away.planets;
      return { ...away, dignity };
    };
    const hourOf = (e: unknown): unknown => (isPlain(e) && e.kind === 'session' ? { ...e, hour: planetOf(e.habit) } : e);
    const migratedSession = isPlain(session)
      ? { ...session, hour: session.mode === 'focus' ? planetOf(session.habit) : null, provisional: dignified(session.provisional), stretch: dignified(session.stretch) }
      : session;
    return {
      ...blob,
      version: 29,
      state: {
        ...blob.state,
        plan: isPlain(plan) ? { ...plan, hour: planetOf(plan.habit) } : plan,
        session: migratedSession,
        honesty: dignified(honesty),
        history: Array.isArray(history) ? history.map(hourOf) : history,
        report: hourOf(report),
      },
    };
  },
};

/** `nested` with `fields` added when it is a record; anything else (null, or malformed) passed on for the shape check. */
const adding = (nested: unknown, fields: Plain): unknown => (isPlain(nested) ? { ...nested, ...fields } : nested);

/**
 * A v18 state with the fields v19 adds, each at what a v18 game held. The
 * Stone (#52): none gathered and no Stone made, and nothing filled by the
 * running session, the Spirit held in provisional time and in an owed report,
 * the running breather or the report shown. Auto-swarm (#55): off, with no
 * threshold set. The finale (#53): not seen. A later Rubedo ticket adds its
 * own fields here, top-level ones to `top` and nested ones beside the Stone's.
 */
function atV19(state: Plain): Plain {
  const top: Plain = { stone: encode(ZERO), stonesMade: 0, autoSwarm: { on: false, threshold: null }, finaleSeen: false };
  const { session, honesty, breather, report } = state;
  return {
    ...state,
    ...top,
    session: isPlain(session) ? { ...session, stone: 0, provisional: adding(session.provisional, { stone: encode(ZERO) }) } : session,
    honesty: adding(honesty, { stone: encode(ZERO) }),
    breather: adding(breather, { stone: 0 }),
    report: adding(report, { stone: 0 }),
  };
}

/**
 * Whether a saved hive targets its Supernals sanctum while a planetary shell
 * it laid still stands: allowed before the gate (#47), refused since.
 */
function targetsGatedSupernals(hive: Plain): boolean {
  const { target, sanctums, shells, cells } = hive;
  if (!isPlain(target) || !isPlain(sanctums) || !isPlain(shells) || !isPlain(cells)) return false;
  if (`${target.q},${target.r}` !== sanctums.Supernals) return false;
  return Object.values(shells).some((key) => {
    const cell = typeof key === 'string' ? cells[key] : undefined;
    return isPlain(cell) && cell.kind === 'sealed';
  });
}

/**
 * The honey a v14 save's one hive made: every history entry's, the trusted
 * part of a report still owed (not yet in the history), and what a running
 * session or breather has made so far. Honey held for an owed report is not
 * made until it is answered Working, which then counts it.
 */
function hiveHoneyOf(state: Plain): unknown {
  const { history, report, honesty, session, breather } = state;
  const parts = [
    ...(Array.isArray(history) ? history.map((e) => (isPlain(e) ? e.honey : null)) : []),
    honesty && isPlain(report) && report.kind === 'session' ? report.honey : null,
    // 'focus' as well as the 'flow' a v14 save wrote, so a blob already carrying v20's name migrates alike.
    isPlain(session) && (session.mode === 'flow' || session.mode === 'focus') ? session.made : null,
    isPlain(breather) ? breather.made : null,
  ];
  return encode(parts.reduce<Num>((sum, p) => add(sum, numOf(p)), ZERO));
}

/**
 * The cell of each sanctum of a v14 hive: a sealed sanctum where one stands,
 * and, for a planet already unsealed, the cell its seed's generator placed it
 * on, if that cell was conquered. A hive laid out before #58 moved the
 * sanctums may not match: its conquered sanctum then counts as an ordinary
 * conquest.
 */
function sanctumSites(state: Plain, hive: Plain): Record<string, string> {
  const sites: Record<string, string> = {};
  if (isPlain(hive.cells)) {
    for (const [k, c] of Object.entries(hive.cells)) if (isPlain(c) && c.kind === 'sealed' && typeof c.sanctum === 'string') sites[c.sanctum] = k;
  }
  const conquered = Array.isArray(hive.conquered) ? hive.conquered : [];
  const seed = typeof state.seed === 'number' ? state.seed : FIRST_SEED;
  for (const [planet, k] of Object.entries(generateHive(seed, 0).sanctums)) {
    if (!(planet in sites) && Array.isArray(state.unsealed) && state.unsealed.includes(planet) && conquered.includes(k)) sites[planet] = k!;
  }
  return sites;
}

/** The first version that saved the Grimoire; an older save's appeared set is recomputed on load. */
const GRIMOIRE_FROM = 11;

/** The first version that knew the Zodiac; an older save reveals it on load if its honey covers an open sign. */
const ZODIAC_FROM = 14;

/** `game`, read from version `from`, with the Grimoire concepts its version could not have recorded revealed. */
export function revealUnrecorded(game: GameState, from: number): GameState {
  if (from < GRIMOIRE_FROM) return reveal(game);
  if (from < ZODIAC_FROM && anySignAffordable(game) && !game.grimoire.appeared.includes('Zodiac')) {
    return { ...game, grimoire: { ...game.grimoire, appeared: [...game.grimoire.appeared, 'Zodiac'] } };
  }
  return game;
}
