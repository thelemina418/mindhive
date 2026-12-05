/**
 * Test helper: the scenario builder (#163). A test builds the state it needs
 * as a situation, `scenario(habit('Writing', 'Moon'), unsealed('Mercury'),
 * focusing(25))`, from `initialState()`, so the state's shape and the rules
 * that link its fields stay here and in the engine, not in each test.
 *
 * Each step is a plain `GameState => GameState`, so it also applies to a state
 * a test already has. A step either goes through real actions (`apply`,
 * `advanceTo`), throwing when the engine refuses one, or stands in for hours
 * of play by editing fields, then runs the result through the engine's own
 * derivations (`derived`). `edited` is the escape hatch for states play
 * cannot reach: it derives nothing, so a raw edit stays visible.
 */
import { advanceTo, apply, hexOf, initialState, isMapped, keyOf, permits, type Action, type ElementLevels, type GameState, type Hex, type HistoryEntry, type Length, type NewHabit, type Planet, type QueenLevels, type SignLevels, type SwarmEntry, TUNING, type Variety, type VowId } from './engine';
import { autoTargeted, conquer } from './conquest';
import { reveal } from './grimoire';
import { revealDecans } from './decans';
import { withConduit } from './queen';
import { add, D, max, mul, ZERO, type Num } from './num';
import { found } from './swarm';
import { fulfil } from './vows';

/** One step of a scenario: a change to the state, applied in order. */
export type Step = (s: GameState) => GameState;

/** The steps applied in turn, as one step: for a helper that names a situation. */
export const all =
  (...steps: Step[]): Step =>
  (s) =>
    steps.reduce((state, step) => step(state), s);

/** `initialState()` with each step applied in turn. */
export const scenario = (...steps: Step[]): GameState => all(...steps)(initialState());

/**
 * The escape hatch: `fn` applied as it stands, with nothing derived after it,
 * for a state play cannot reach (a raw save shape, a target dropped, a field
 * no action sets). Every such edit in a test goes through here, so it can be
 * found by name.
 */
export const edited =
  (fn: (s: GameState) => GameState): Step =>
  (s) =>
    fn(s);

/**
 * What the engine derives after a change, as `apply` does: the hive chooses
 * a target if it has none (`autoTargeted`), and the decans and Grimoire
 * concepts the state now shows are revealed. Every step that edits fields
 * ends here. It mirrors `engine.ts`'s private `withTarget` and `settle`, from
 * the same engine functions: a derivation added there belongs here too.
 */
function derived(s: GameState): GameState {
  const hive = s.hive.target ? null : autoTargeted(s);
  const targeted = hive ? { ...s, hive } : s;
  return reveal(revealDecans(fulfil(targeted)));
}

// ---- Through real actions --------------------------------------------------

/** Through actions: each action applied in turn, throwing when `permits` refuses one. */
export const acted =
  (...actions: Action[]): Step =>
  (s) =>
    actions.reduce((state, action) => {
      const permit = permits(state, action);
      if (permit !== true) throw new Error(`scenario: ${action.type} refused (${JSON.stringify(permit)}) in ${JSON.stringify(action)}`);
      return apply(state, action);
    }, s);

/** Through actions: a new habit `name` attuned to `planet` (`createHabit`). */
export const habit = (name: string, planet: Planet, at = 0): Step => acted({ type: 'createHabit', name, planet, at });

/** Through actions: the plan changed as the Begin focus sheet changes it (`setPlan`). */
export const planned = (plan: { habit?: string | null | NewHabit; hour?: Planet; length?: Length }, at = 0): Step => acted({ type: 'setPlan', ...plan, at });

/**
 * Through actions, after opening: each of `layout`'s cells (keys `q,r`)
 * opened as by `opened` when it is not yet open, then its glyph or sigil
 * placed (`place`, `placeSigil`), so the allowance and the varieties
 * available must allow it. Works with `FOUR` and `THREE`.
 */
export const laid =
  (layout: Readonly<Record<string, Variety | 'Conduit'>>, at = 0): Step =>
  (s) => {
    const closed = Object.keys(layout).filter((k) => s.hive.cells[k]?.kind !== 'open');
    const open = closed.length ? opened(...closed.map(hexOf))(s) : s;
    return acted(
      ...Object.entries(layout).map(([k, v]): Action => (v === 'Conduit' ? { type: 'placeSigil', sigil: 'Conduit', cell: hexOf(k), at } : { type: 'place', variety: v, cell: hexOf(k), at })),
    )(open);
  };

/** Through actions: `cell` targeted (`target`); unchanged when the hive targets it already, as it may have chosen it itself. */
export const targeting =
  (cell: Hex, at = 0): Step =>
  (s) =>
    s.hive.target && keyOf(s.hive.target) === keyOf(cell) ? s : acted({ type: 'target', cell, at })(s);

/**
 * Through actions: a focus session of `minutes` (null: untimed) begun at
 * `at` on the first habit, a Writing · ☽ habit made first if there is none
 * (`beginFocus`).
 */
export const focusing =
  (minutes: number | null = 25, at = 0): Step =>
  (s) => {
    const made = s.habits.length ? s : habit('Writing', 'Moon', at)(s);
    return acted({ type: 'beginFocus', habit: made.habits[0]!.id, minutes, at })(made);
  };

/**
 * Through actions: the banked breather taken at `at`. With none banked, a
 * 25-minute focus session with no habit is run from `at` and ended at its
 * plan first, and the breather taken as it ends.
 */
export const inBreather =
  (at = 0): Step =>
  (s) => {
    if (s.banked !== null) return acted({ type: 'takeBreather', at })(s);
    const end = at + 25 * 60_000;
    const begun = acted({ type: 'beginFocus', habit: null, minutes: 25, at })(advanceTo(s, at));
    return acted({ type: 'endFocus', at: end }, { type: 'takeBreather', at: end })(advanceTo(begun, end));
  };

/**
 * Through `advanceTo`: `seconds` of wall-clock time passed in the session's
 * mode, from the clock, started when the session began (else at 0) if it
 * has none. A session or breather that ends within them ends as the clock
 * would end it.
 */
export const passed =
  (seconds: number): Step =>
  (s) => {
    const from = s.clock ?? s.session.since ?? 0;
    return advanceTo(advanceTo(s, from), from + seconds * 1000);
  };

/**
 * Through actions: an honesty report owed. An untimed session begun at `at`
 * with the tab hidden runs past the away stretch (`TUNING.awayStretch`) and
 * is ended, so its time is held for the report.
 */
export const owingReport =
  (at = 0): Step =>
  (s) => {
    const seconds = TUNING.awayStretch + 10;
    return all(focusing(null, at), acted({ type: 'hide', at }), passed(seconds), acted({ type: 'endFocus', at: at + seconds * 1000 }))(s);
  };

/** Through `advanceTo`: the clock brought up to `now` (ms), started there if it has none. */
export const clockAt =
  (now: number): Step =>
  (s) =>
    advanceTo(s, now);

/** Through actions: a swarm into the bivouac (`swarm`), so ☿ and ♀ must be unsealed. */
export const inBivouac = (at = 0): Step => acted({ type: 'swarm', at });

/** Through actions, in the bivouac: each of `vows` taken (`setVow`). */
export const vowed = (...vows: VowId[]): Step => acted(...vows.map((vow): Action => ({ type: 'setVow', vow, taken: true, at: 0 })));

/** Through actions, in the bivouac: each of `vows` set aside (`setVow`). */
export const vowsSetAside = (...vows: VowId[]): Step => acted(...vows.map((vow): Action => ({ type: 'setVow', vow, taken: false, at: 0 })));

/** Through actions: a swarm, then the next hive founded (`found`), ending the bivouac. */
export const throughBivouac = (at = 0): Step => all(inBivouac(at), acted({ type: 'found', at }));

// ---- Standing in for long play ---------------------------------------------

/**
 * Stands in for conquering sanctums: `planets` added to the unsealed, in
 * order, with the Conduit ☿ grants (`withConduit`). The hive's sanctum
 * cells are left as they are.
 */
export const unsealed =
  (...planets: Planet[]): Step =>
  (s) => {
    const list = [...s.unsealed, ...planets.filter((p) => !s.unsealed.includes(p))];
    return derived({ ...s, unsealed: list, hive: { ...s.hive, allowance: withConduit(s.hive.allowance, list, s.queen, s.vows.rewards) } });
  };

/** A history of `swarms` swarms that paid `jelly` royal jelly in all: the first paid it all. */
export const swarmsPaying = (jelly: number | Num, swarms = 2, after = 0): SwarmEntry[] =>
  Array.from({ length: swarms }, (_, i) => ({ kind: 'swarm', at: 0, jelly: i === 0 ? D(jelly) : D(0), swarms: after + i + 1 }));

/**
 * Stands in for `n` swarms, the first paying `jelly` royal jelly and the rest
 * none (`swarmsPaying`): the swarms counted and in the history, the jelly
 * held, what a swarm clears cleared, and the next hive founded by the
 * engine's own `found`, from the same seed in the arc they give. Unseal
 * planets and cross the Abyss first: the hive is laid out for them.
 */
export const swarmed =
  (n: number, jelly: number | Num = 0): Step =>
  (s) => {
    const cleared: GameState = {
      ...s,
      swarms: s.swarms + n,
      history: [...s.history, ...swarmsPaying(jelly, n, s.swarms)],
      royalJelly: add(s.royalJelly, D(jelly)),
      bivouac: true,
      honey: ZERO,
      hiveHoney: ZERO,
      tide: ZERO,
      absorbed: {},
      zodiac: {},
      elements: {},
      decans: {},
      dignity: {},
      report: null,
    };
    return derived(found(cleared));
  };

/**
 * Stands in for focus spent conquering: each of `cells`, a qliphah, in turn
 * made the target and conquered by the engine's own `conquer` (a sanctum
 * unseals its planet, the hive targets afresh). A target set before, still
 * sealed, is kept.
 */
export const conquered =
  (...cells: Hex[]): Step =>
  (s) => {
    const before = s.hive.target;
    const after = cells.reduce((state, cell) => {
      if (state.hive.cells[keyOf(cell)]?.kind !== 'sealed') throw new Error(`scenario: ${keyOf(cell)} is no qliphah to conquer`);
      return conquer({ ...state, hive: { ...state.hive, target: cell } });
    }, s);
    const kept = before && after.hive.cells[keyOf(before)]?.kind === 'sealed' ? { ...after, hive: { ...after.hive, target: before } } : after;
    return derived(kept);
  };

/**
 * Stands in for a hive conquered whole: every qliphah on a mapped cell
 * (`isMapped`) conquered as by `conquered`, so the hive has conquered every
 * cell it maps (spec 17: what discloses vows and fulfils them).
 */
export const cleared: Step = (s) =>
  conquered(...Object.keys(s.hive.cells).map(hexOf).filter((c) => s.hive.cells[keyOf(c)]!.kind === 'sealed' && isMapped(s.hive, c)))(s);

/**
 * Stands in for cells opened without conquest (a Queen kit, a hive laid
 * open): each of `cells` open and empty, not counted as conquered.
 */
export const opened =
  (...cells: Hex[]): Step =>
  (s) => {
    const open = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
    const target = s.hive.target && open[keyOf(s.hive.target)] ? null : s.hive.target;
    return derived({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...open }, target } });
  };

/** Stands in for crossing the Abyss (conquering the Supernals sanctum): `abyssCrossed`, for good. Cross before `swarmed` to found a Rubedo hive. */
export const crossed =
  (): Step =>
  (s) =>
    derived({ ...s, abyssCrossed: true });

/** Stands in for focus spent on a qliphah: `share` of `cell`'s resistance absorbed, `cell` sealed. */
export const holding =
  (cell: Hex, share: number): Step =>
  (s) => {
    const at = s.hive.cells[keyOf(cell)];
    if (at?.kind !== 'sealed') throw new Error(`scenario: ${keyOf(cell)} is no qliphah to hold qi`);
    return derived({ ...s, absorbed: { ...s.absorbed, [keyOf(cell)]: mul(at.resistance, share) } });
  };

/**
 * Stands in for sessions, breathers and swarms played: `entries` joined to
 * the history, oldest first. Nothing else is credited for them; set planet
 * time with `withPlanetTime`, swarms with `swarmed`.
 */
export const withHistory =
  (...entries: HistoryEntry[]): Step =>
  (s) =>
    derived({ ...s, history: [...s.history, ...entries] });

/** Stands in for focus fixing Tide: `tide` held for the next breather. */
export const withTide =
  (tide: number | Num): Step =>
  (s) =>
    derived({ ...s, tide: D(tide) });

/**
 * Stands in for the first swarm, keeping this hive: the arc is Albedo (or
 * later), so the signs whose rulers are unsealed open (spec 19, #207).
 */
export const inAlbedo: Step = (s) => derived({ ...s, swarms: Math.max(1, s.swarms) });

/** Stands in for honey spent on the zodiac: each sign at the level given. */
export const withSigns =
  (levels: SignLevels): Step =>
  (s) =>
    derived({ ...s, zodiac: { ...s.zodiac, ...levels } });

/** Stands in for honey spent on element levels: each at the level given. */
export const withElements =
  (levels: ElementLevels): Step =>
  (s) =>
    derived({ ...s, elements: { ...s.elements, ...levels } });

/** Stands in for royal jelly spent in the bivouac: each Queen row item at the level given. */
export const withQueen =
  (levels: QueenLevels): Step =>
  (s) =>
    derived({ ...s, queen: { ...s.queen, ...levels } });

/**
 * Stands in for credited focus: each planet's credited seconds (`planetTime`),
 * which its level keys off, set as given. Credited time is raised to ☉'s if
 * short of it, since ☉ counts every session.
 */
export const withPlanetTime =
  (seconds: Partial<Record<Planet, number>>): Step =>
  (s) =>
    derived({ ...s, planetTime: { ...s.planetTime, ...seconds }, credited: Math.max(s.credited, seconds.Sun ?? 0) });

/** Stands in for honey made and spent: `honey` in hand, hive honey raised to at least as much. */
export const withHoney =
  (honey: number | Num): Step =>
  (s) =>
    derived({ ...s, honey: D(honey), hiveHoney: max(s.hiveHoney, D(honey)) });

/** Stands in for focus on planets' habits this hive: each planet's Dignity, in credited seconds, set as given. */
export const withDignity =
  (seconds: Partial<Record<Planet, number>>): Step =>
  (s) =>
    derived({ ...s, dignity: { ...s.dignity, ...seconds } });
