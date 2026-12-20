import { describe, expect, it } from 'vitest';
import { achievementReadout, achievementsHeld, advance, returnReport, advanceTo, breatherRate, huskPace, cellHoneyRate, HEART, honeyRate, initialState, shellRecoveryOn, strengthReadout, strikes, type Deeds, type Defeat, type GameState, type ShellId, type Vows, TUNING } from './engine';
import { acted, habited } from './cadence.test-helper';
import { broodOf, crafted, lastCell } from './ground.test-helper';
import { D } from './num';
import { laying, shortOfWax } from './laying.test-helper';

const MIN = 60_000;

/** `shell`'s last cell, with `defeats` already behind it and the attempt bound to `vows`. */
const onLast = (shell: ShellId, vows: Vows = {}, before: readonly ShellId[] = []): GameState => {
  const s = lastCell(shell);
  return { ...s, vows, ladder: { ...s.ladder, defeats: before.map((b) => ({ shell: b, vows: {}, credited: 0 })) } };
};

/** `s` falling in the first second of a minute's untimed session, its report left up. */
const fell = (s: GameState): GameState => advanceTo(acted(advanceTo(s, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), MIN);

describe('achievements held (spec 08, The achievements)', () => {
  it('holds none in a new game, nor on a shell fallen plainly the first time', () => {
    expect(achievementsHeld(onLast('lilith'))).toEqual([]);
    expect(achievementsHeld(fell(onLast('lilith')))).toEqual([]);
  });

  it('holds Votum after a shell falls under one vow, and not before', () => {
    const s = onLast('samael', { adamant: 1 }, ['lilith', 'gamaliel']);
    expect(achievementsHeld(s)).toEqual([]);
    expect(achievementsHeld(fell(s))).toEqual(['votum']);
  });

  it('holds Votum after a shell falls under a vow at a higher level too', () => {
    expect(achievementsHeld(fell(onLast('samael', { vigil: 3 }, ['lilith', 'gamaliel'])))).toEqual(['votum']);
  });

  it('holds Triplex (and Votum) after a shell falls under all three vows at once, at any levels', () => {
    const two = fell(onLast('samael', { adamant: 2, vigil: 1 }, ['lilith', 'gamaliel']));
    expect(achievementsHeld(two)).toEqual(['votum']);
    const s = onLast('samael', { adamant: 1, vigil: 3, ascesis: 2 }, ['lilith', 'gamaliel']);
    expect(achievementsHeld(s)).toEqual([]);
    expect(achievementsHeld(fell(s))).toEqual(['votum', 'triplex']);
  });

  it('holds Iterum after a shell falls a second time', () => {
    const s = onLast('lilith', {}, ['lilith']);
    expect(achievementsHeld(s)).toEqual([]);
    expect(achievementsHeld(fell(s))).toEqual(['iterum']);
  });

  it('holds Transitus after Choronzon falls, and Corona after Thaumiel', () => {
    const choronzon = onLast('choronzon', {}, ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah']);
    expect(achievementsHeld(choronzon)).toEqual([]);
    expect(achievementsHeld(fell(choronzon))).toEqual(['transitus']);
    const thaumiel = onLast('thaumiel', {}, ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel']);
    expect(achievementsHeld(thaumiel)).toEqual(['transitus']);
    expect(achievementsHeld(fell(thaumiel))).toEqual(['transitus', 'corona']);
  });

  it('loses none to a swarm or an abandoned attempt, and none in tending', () => {
    const won = acted(fell(onLast('samael', { adamant: 1 }, ['lilith', 'gamaliel'])), { type: 'endFocus', at: MIN }, { type: 'dismiss', at: MIN });
    expect(achievementsHeld(won)).toEqual(['votum']);
    const swarmed = acted(won, { type: 'swarm', at: MIN });
    expect(achievementsHeld(swarmed)).toEqual(['votum']);
    // The next attempt, abandoned for another before it falls.
    const abandoned = acted(swarmed, { type: 'swarm', at: MIN });
    expect(achievementsHeld(abandoned)).toEqual(['votum']);
    expect(advance(won, 3600, 'tending')).toBe(won);
  });
});

/** `state` with `defeats` behind it: a ladder play could reach, spread to keep the test fast. */
const withDefeats = (defeats: readonly Defeat[], state: GameState = habited()): GameState => ({ ...state, ladder: { ...state.ladder, defeats } });

const plainly = (shell: ShellId): Defeat => ({ shell, vows: {}, credited: 0 });

/** The defeats that hold each achievement alone. */
const VOTUM: readonly Defeat[] = [plainly('lilith'), { shell: 'gamaliel', vows: { adamant: 1 }, credited: 0 }];
const TRIPLEX_ALSO_VOTUM: readonly Defeat[] = [{ shell: 'lilith', vows: { adamant: 1, vigil: 1, ascesis: 1 }, credited: 0 }];
const ITERUM = [plainly('lilith'), plainly('lilith')];
const TRANSITUS = [plainly('choronzon')];
const CORONA = [plainly('thaumiel')];

/** `state` in an untimed focus session on ♂'s habit (h2), begun at 0. */
const focused = (state: GameState): GameState => acted(state, { type: 'beginFocus', habit: 'h2', minutes: null, at: 0 });

describe('each achievement multiplies its one rate ×1.05, and the readout agrees with play', () => {
  /** The cell the soldiers strike hardest in `state`, its strike and recovery as read, and its hold's fall over the next played second. */
  const struck = (state: GameState) => {
    const [key, strike] = Object.entries(strikes(state)).sort(([, a], [, b]) => b - a)[0]!;
    const fell = state.map.cells[key]!.hold.toNumber() - advance(state, 1, 'focus').map.cells[key]!.hold.toNumber();
    return { strike, recovery: shellRecoveryOn(state, key), fell };
  };

  it('Triplex: each soldier’s strike (Votum leaves it alone)', () => {
    // On a new attempt on Propylaia, 400 bees with soldiers past what the front can use: every edge of her front full, so the hold falls.
    const striking = (state: GameState): GameState => {
      const pastUse = acted(state, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
      return { ...pastUse, ladder: { ...pastUse.ladder, shell: 'propylaia' }, map: initialState(5).map, hive: { ...pastUse.hive, ...broodOf(400) } };
    };
    const plain = struck(striking(habited()));
    const votum = struck(striking(withDefeats(VOTUM)));
    const held = struck(striking(withDefeats(TRIPLEX_ALSO_VOTUM)));
    expect(votum.strike).toBe(plain.strike);
    expect(held.strike / plain.strike).toBeCloseTo(1.05);
    expect(held.recovery).toBe(plain.recovery);
    expect(held.fell).toBeCloseTo(held.strike - held.recovery);
  });

  it('Votum: the wax each worker lays, ×1.05, and nothing else', () => {
    const plain = laying(shortOfWax());
    const votum = laying(withDefeats(VOTUM, shortOfWax()));
    expect(votum.read / plain.read).toBeCloseTo(1.05, 9);
    expect(votum.played).toBeCloseTo(votum.read, 9);
    expect([votum.honey, votum.strike]).toEqual([plain.honey, plain.strike]);
  });

  it('Iterum: honey each worker makes', () => {
    const honeyOver = (s: GameState): number => advance(s, 60, 'focus').honey.toNumber() - s.honey.toNumber();
    const plain = focused(habited());
    const held = focused(withDefeats(ITERUM));
    expect(honeyRate(held).toNumber() / honeyRate(plain).toNumber()).toBeCloseTo(1.05);
    expect(honeyOver(held) / honeyOver(plain)).toBeCloseTo(1.05);
    expect(honeyRate(withDefeats(TRANSITUS)).toNumber()).toBe(honeyRate(habited()).toNumber());
  });

  it('Transitus: the hatching', () => {
    const hatching = (state: GameState) => ({
      read: strengthReadout(state).kinds.find((k) => k.kind === 'brood')!.before,
      played: 3600 * (advance(state, 1, 'focus').hive.brood - state.hive.brood),
    });
    const plain = hatching(habited());
    const held = hatching(withDefeats(TRANSITUS));
    expect(held.read / plain.read).toBeCloseTo(1.05);
    expect(held.played).toBeCloseTo(held.read);
  });

  it('Corona: her husks’ rate during a breather ÷ (#425; it was the breather’s rate)', () => {
    const breathing = (state: GameState): GameState => {
      const ended = acted(advanceTo(focused(state), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
      return acted(ended, { type: 'takeBreather', at: 50 * MIN });
    };
    const held = breathing(withDefeats(CORONA));
    expect(breatherRate(held)).toBe(2);
    expect(huskPace(breathing(habited()))).toBe(1);
    expect(huskPace(held)).toBeCloseTo(1 / 1.05);
    expect(advance(held, 100, 'breather').hive.played - held.hive.played).toBe(200);
    expect(honeyRate(withDefeats(CORONA)).toNumber()).toBe(honeyRate(habited()).toNumber());
  });
});

describe('the return report names an achievement first held during it', () => {
  const ended = (s: GameState): GameState => acted(fell(s), { type: 'endFocus', at: MIN });

  it('after its fall line and the bounty, one line each', () => {
    const lines = returnReport(ended(onLast('samael', { adamant: 1, vigil: 1, ascesis: 1 }, ['lilith', 'gamaliel'])));
    expect(lines[0]).toMatchObject({ kind: 'falls', name: 'Samael falls' });
    const earned = lines.filter((l) => l.kind === 'achievement');
    expect(earned).toEqual([
      { kind: 'achievement', name: 'Achievement', value: 'Votum', detail: 'wax ×1.05' },
      { kind: 'achievement', name: 'Achievement', value: 'Triplex', detail: 'strike ×1.05' },
    ]);
    expect(lines.findIndex((l) => l.kind === 'achievement')).toBe(lines.findIndex((l) => l.kind === 'bounty') + 1);
  });

  it('names none on a plain first fall, nor one already held', () => {
    expect(returnReport(ended(onLast('lilith'))).some((l) => l.kind === 'achievement')).toBe(false);
    const again = onLast('lilith', {}, ['lilith', 'lilith']);
    expect(achievementsHeld(again)).toEqual(['iterum']);
    expect(returnReport(ended(again)).some((l) => l.kind === 'achievement')).toBe(false);
  });
});

/** A built save's deeds with none that award anything: no swarm, no Abyss, nothing made, nothing unsealed or fulfilled. */
const NONE: Deeds = { swarms: 0, abyssCrossed: false, stonesMade: 0, unsealed: [], vowsFulfilled: [], shellsFallen: [] };

/** A new game carrying a built save's `deeds`, with none of the rewrite's defeats. */
const carrying = (deeds: Partial<Deeds>, state: GameState = habited()): GameState => ({ ...state, deeds: { ...NONE, ...deeds } });

describe('the built save’s deeds award their achievements (spec 08, The achievements)', () => {
  it('awards each from its built deed alone', () => {
    expect(achievementsHeld(carrying({ vowsFulfilled: ['Wards'] }))).toEqual(['votum']);
    expect(achievementsHeld(carrying({ abyssCrossed: true }))).toEqual(['transitus']);
    expect(achievementsHeld(carrying({ swarms: 1 }))).toEqual(['examen']);
    expect(achievementsHeld(carrying({ stonesMade: 1 }))).toEqual(['opus']);
    expect(achievementsHeld(carrying({ unsealed: ['Mercury'] }))).toEqual(['apertum']);
  });

  it('awards one achievement for a count, never one per unit', () => {
    expect(achievementsHeld(carrying({ swarms: 12, stonesMade: 4 }))).toEqual(['examen', 'opus']);
    expect(achievementReadout(carrying({ swarms: 12 })).map((a) => a.name)).toEqual(['Examen']);
  });

  it('reads each held achievement\'s effect as its rate and factor', () => {
    expect(achievementReadout(carrying({ swarms: 1 })).map((a) => a.effect)).toEqual([`breathers ×${TUNING.achievements.find((r) => r.id === 'examen')?.factor}`]);
  });

  it('awards nothing for the shells fallen, nor for no deeds or none that count', () => {
    expect(achievementsHeld(carrying({ shellsFallen: ['Mars', 'Venus'] }))).toEqual([]);
    expect(achievementsHeld(carrying({}))).toEqual([]);
    expect(achievementsHeld(habited())).toEqual([]);
  });

  it('holds a deed’s achievement once beside the same achievement from a defeat', () => {
    expect(achievementsHeld(carrying({ abyssCrossed: true, vowsFulfilled: ['Wards'] }, withDefeats([...VOTUM, ...TRANSITUS])))).toEqual(['votum', 'transitus']);
  });

  it('Examen: her husks’ rate during a breather ÷; Opus: honey from deposits; Apertum: the shell’s recovery ÷', () => {
    const plain = habited();
    const examen = carrying({ swarms: 1 });
    expect(huskPace({ ...examen, session: { ...examen.session, mode: 'breather' } })).toBeCloseTo(1 / 1.05);
    // A held ×4 deposit beside the Heart's ring, with bees for every post.
    const ground = crafted({ '2,0': { side: 'hive', yield: 4, hold: D(100) } }, 400);
    const opus = carrying({ stonesMade: 1 }, ground);
    expect(cellHoneyRate(opus, '2,0').toNumber() / cellHoneyRate(ground, '2,0').toNumber()).toBeCloseTo(1.05);
    expect(cellHoneyRate(opus, HEART).toNumber()).toBeCloseTo(cellHoneyRate(ground, HEART).toNumber());
    const key = '2,0';
    expect(shellRecoveryOn(plain, key) / shellRecoveryOn(carrying({ unsealed: ['Mercury'] }), key)).toBeCloseTo(1.05);
  });
});
