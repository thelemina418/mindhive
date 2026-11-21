import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, grimoireEntries, hasUnseen, initialState, reveal, type Action, type CellState, type GameState, type Variety } from './engine';
import { D } from './num';
import { startFlow } from './flow.test-helper';

const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

describe('the Grimoire', () => {
  it('has Heart, Qliphoth, Element lock and Sanctum appeared, unseen, in a fresh game, and nothing else', () => {
    // Every first hive holds a locked qliphah and both sanctums in ring 2, within the map.
    expect(grimoireEntries(initialState())).toEqual([
      { concept: 'Heart', seen: false },
      { concept: 'Qliphoth', seen: false },
      { concept: 'Element lock', seen: false },
      { concept: 'Sanctum', seen: false },
    ]);
  });

  describe('Element lock', () => {
    /** A fresh game whose hive is reshaped by `cell` before anything is revealed. */
    const reshaped = (cell: (k: string, c: CellState) => CellState): GameState => {
      const s = initialState();
      const cells = Object.fromEntries(Object.entries(s.hive.cells).map(([k, c]) => [k, cell(k, c)]));
      return { ...s, hive: { ...s.hive, cells }, grimoire: { appeared: ['Heart', 'Qliphoth'], seen: [] } };
    };
    const unlocked = (_: string, c: CellState): CellState => (c.kind === 'sealed' ? { ...c, lock: null } : c);

    it('does not appear while no locked qliphah lies within the map', () => {
      expect(appeared(reveal(reshaped(unlocked)))).toEqual(['Heart', 'Qliphoth', 'Sanctum']);
    });

    it('does not appear for a locked qliphah beyond the arc’s radius', () => {
      const beyond = reshaped((k, c) =>
        k === '3,0' ? { kind: 'sealed', sanctum: null, resistance: D(1e11), lock: 'Water' } : unlocked(k, c),
      );
      expect(appeared(reveal(beyond))).toEqual(['Heart', 'Qliphoth', 'Sanctum']);
    });

    it('appears with the first locked qliphah within the map', () => {
      const one = reshaped((k, c) => (k === '0,2' && c.kind === 'sealed' ? { ...c, lock: 'Earth' } : unlocked(k, c)));
      expect(appeared(reveal(one))).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum']);
    });
  });

  const A = { q: 1, r: 0 };
  const B = { q: 2, r: 0 };
  const place = (variety: Variety, cell: typeof A): Action => ({ type: 'place', variety, cell, at: 0 });
  const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
  /** Sol on B behind Luna on A: routed, tinted Water at the Heart, Samekh active, Tide fixed in flow. */
  const lunaPuzzle = () => run(initialState(), place('Sol', B), place('Luna', A));
  /** A visible flow session of `seconds` on `s`, ended and dismissed back to tending. */
  const flowFor = (s: GameState, seconds: number) => {
    const ended = apply(advance(startFlow(s, 0), seconds, 'flow'), { type: 'endFlow', at: seconds * 1000 });
    return apply(ended, { type: 'dismiss', at: seconds * 1000 });
  };

  it('reveals Sun on the first placement of a ☉ glyph, and Moon on the first ☽', () => {
    const sun = apply(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 });
    expect(appeared(sun)).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Sun']);
    const moon = apply(sun, { type: 'place', variety: 'Luna', cell: A, at: 0 });
    expect(appeared(moon)).toContain('Moon');
  });

  it('never removes an entry once revealed', () => {
    const placed = apply(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 });
    const removed = apply(placed, { type: 'remove', cell: B, at: 0 });
    expect(appeared(removed)).toContain('Sun');
  });

  it('reveals Route on the first source whose qi reaches the Heart, not on a stranded one', () => {
    const stranded = run(initialState(), place('Sol', B));
    expect(appeared(stranded)).not.toContain('Route');
    expect(appeared(run(initialState(), place('Sol', A)))).toContain('Route');
  });

  it('reveals Paths on the first active path, with no Tint while the qi arrives raw', () => {
    // Sol on A routes raw; Luna behind it on B joins its component: Samekh.
    const s = run(initialState(), place('Sol', A), place('Luna', B));
    expect(appeared(s)).toContain('Paths');
    expect(appeared(s)).not.toContain('Tint');
  });

  it('reveals Tint on the first tinted qi at the Heart', () => {
    expect(appeared(lunaPuzzle())).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Sun', 'Moon', 'Route', 'Tint', 'Paths']);
  });

  it('reveals Tide on the first Tide fixed in flow, through advance', () => {
    const flowing = startFlow(lunaPuzzle(), 0);
    expect(appeared(flowing)).not.toContain('Tide');
    expect(appeared(advance(flowing, 10, 'flow'))).toContain('Tide');
  });

  it('reveals Tide through advanceTo as well', () => {
    const flowing = advanceTo(startFlow(lunaPuzzle(), 0), 0);
    expect(appeared(advanceTo(flowing, 10_000))).toContain('Tide');
  });

  it('reveals Breather on the first breather banked, and keeps it once taken', () => {
    const short = flowFor(initialState(), 60);
    expect(appeared(short)).not.toContain('Breather');
    const banked = flowFor(initialState(), 600);
    expect(banked.banked).not.toBeNull();
    expect(appeared(banked)).toContain('Breather');
    const taken = apply(banked, { type: 'takeBreather', at: 700_000 });
    expect(taken.banked).toBeNull();
    expect(appeared(taken)).toContain('Breather');
  });

  it('reveals the variety-to-come entry for ☉ at ☉ level 3, and for its levels 7 and 12', () => {
    // ☉ level 3 needs 3 hours of credited time; level 2, 1.5 hours.
    const at = (hours: number) => appeared(advance(startFlow(initialState(), 0, 180), hours * 3600, 'flow'));
    expect(at(2.9)).not.toContain('Sun 3');
    expect(at(3)).toContain('Sun 3');
    expect(at(3)).not.toContain('Moon 3');
    expect(at(3)).not.toContain('Sun 7');
    const late = (s: GameState, hours: number) => advance(s, hours * 3600, 'flow');
    let s = late(startFlow(initialState(), 0, 180), 3);
    for (const [level, hours] of [[7, 17], [12, 60]] as const) {
      expect(appeared(s)).not.toContain(`Sun ${level}`);
      s = late(s, hours);
      expect(appeared(s)).toContain(`Sun ${level}`);
    }
  });

  it('reveals each entry once, in the order it appeared', () => {
    const s = advance(startFlow(lunaPuzzle(), 0), 60, 'flow');
    const concepts = appeared(advance(s, 60, 'flow'));
    expect(new Set(concepts).size).toBe(concepts.length);
  });

  it('returns the very same state when an action changes nothing', () => {
    const s = initialState();
    expect(apply(s, { type: 'dismiss', at: 0 })).toBe(s);
  });

  describe('markSeen', () => {
    it('marks an opened entry as seen; the unseen dot clears once every appeared entry is', () => {
      let s = run(initialState(), place('Sol', B));
      expect(hasUnseen(s)).toBe(true);
      s = apply(s, { type: 'markSeen', concept: 'Heart', at: 0 });
      expect(grimoireEntries(s).find((e) => e.concept === 'Heart')).toEqual({ concept: 'Heart', seen: true });
      s = apply(s, { type: 'markSeen', concept: 'Qliphoth', at: 0 });
      s = apply(s, { type: 'markSeen', concept: 'Element lock', at: 0 });
      s = apply(s, { type: 'markSeen', concept: 'Sanctum', at: 0 });
      expect(hasUnseen(s)).toBe(true);
      s = apply(s, { type: 'markSeen', concept: 'Sun', at: 0 });
      expect(hasUnseen(s)).toBe(false);
      // A new concept brings the dot back.
      s = run(s, place('Luna', A));
      expect(hasUnseen(s)).toBe(true);
    });

    it('works in any mode, and ignores an entry not yet appeared or already seen', () => {
      const flowing = startFlow(initialState(), 0);
      const opened = (['Heart', 'Qliphoth', 'Element lock', 'Sanctum'] as const).reduce((s, concept) => apply(s, { type: 'markSeen', concept, at: 0 }), flowing);
      expect(hasUnseen(opened)).toBe(false);
      const s = initialState();
      expect(apply(s, { type: 'markSeen', concept: 'Tide', at: 0 })).toBe(s);
      const seen = apply(s, { type: 'markSeen', concept: 'Heart', at: 0 });
      expect(apply(seen, { type: 'markSeen', concept: 'Heart', at: 0 })).toBe(seen);
    });
  });
});
