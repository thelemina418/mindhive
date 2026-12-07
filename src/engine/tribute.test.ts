import { describe, expect, it } from 'vitest';
import { advance, advanceTo, fallen, grimoireEntries, heartOf, mapCells, returnReport, shellById, type Cell, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;

/** `shell` (seed 5) with the hive holding every cell but its heart, struck down to a hold of 1: it falls in the first second played. */
const lastCell = (shell: ShellId = 'lilith'): GameState => {
  const heart = heartOf(shellById(shell));
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(shellById(shell)).map(({ key }) => [key, key === heart ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return advanceTo(crafted(cells, 400, shell), 0);
};

const jelly = (s: GameState): number => s.jelly.toNumber();

/** `state`, its clock at `at` (ms), focused for `minutes` untimed and ended, the report left showing. */
const sessionFrom = (state: GameState, at: number, minutes: number): GameState => {
  const s = acted(advanceTo(state, at), { type: 'beginFocus', habit: null, minutes: null, at });
  const end = at + minutes * MIN;
  return acted(advanceTo(s, end), { type: 'endFocus', at: end });
};

/** Lilith fallen in a 15-minute session (banking a breather), its report dismissed at 15 minutes: 10 jelly, her first bounty, and her tribute since. */
const fallenLilith = (): GameState => acted(sessionFrom(lastCell(), 0, 15), { type: 'dismiss', at: 15 * MIN });

/** `state`'s banked breather (5 minutes, the shortest) taken at `at` (ms) and run for `minutes` of real time: it ends by itself at 5. */
const breatherFrom = (state: GameState, at: number, minutes: number): GameState => advanceTo(acted(advanceTo(state, at), { type: 'takeBreather', at }), at + minutes * MIN);

describe('tribute (spec 06, Tribute)', () => {
  it('pays tribute.share of the last bounty per played hour of a session after the fall', () => {
    const fell = fallenLilith();
    expect(fallen(fell)).toBe(true);
    const before = jelly(fell);
    const after = sessionFrom(fell, 15 * MIN, 60);
    // Lilith's bounty, 10, × 0.02 an hour.
    expect(jelly(after) - before).toBeCloseTo(0.2, 9);
  });

  it('pays a breather at the breather’s rate: more than a session of the same length', () => {
    const fell = fallenLilith();
    const session = jelly(sessionFrom(fell, 15 * MIN, 5)) - jelly(fell);
    const breather = jelly(breatherFrom(fell, 15 * MIN, 5)) - jelly(fell);
    // 5 minutes played ×2: 10 minutes of Lilith's 0.2 an hour.
    expect(session).toBeCloseTo(0.2 / 12, 9);
    expect(breather).toBeCloseTo(0.2 / 6, 9);
  });

  it('pays the same over many small advances as over one large one', () => {
    const s = acted(lastCell(), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    let small = s;
    for (let t = 1; t <= 600; t++) small = advanceTo(small, t * 1000);
    const large = advanceTo(s, 600_000);
    expect(jelly(small)).toBeCloseTo(jelly(large), 9);
    expect(jelly(large)).toBeCloseTo(10 + (0.2 * 599) / 3600, 9);
  });

  it('pays nothing in tending: an hour leaves jelly, the map and the hive exactly as they were', () => {
    const fell = fallenLilith();
    expect(advance(fell, 3600, 'tending')).toBe(fell);
    expect(advanceTo(fell, 15 * MIN + 3_600_000).jelly).toBe(fell.jelly);
  });

  it('changes nothing on the map or in the hive after the fall but jelly', () => {
    const fell = fallenLilith();
    const after = breatherFrom(acted(sessionFrom(fell, 15 * MIN, 60), { type: 'dismiss', at: 75 * MIN }), 75 * MIN, 10);
    expect(after.map).toEqual(fell.map);
    expect(after.hive).toEqual(fell.hive);
    expect(after.buildings).toEqual(fell.buildings);
    expect(after.honey).toEqual(fell.honey);
    expect(after.ladder).toEqual(fell.ladder);
    expect(jelly(after)).toBeGreaterThan(jelly(fell));
  });

  it('pays the bounty its last defeat paid: a repeat defeat’s tribute is smaller', () => {
    const s = lastCell();
    const again = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith' as const, vows: [], credited: 0 }] } };
    const fell = acted(sessionFrom(again, 0, 15), { type: 'dismiss', at: 15 * MIN });
    // The second defeat paid 3 (10 × 0.25, rounded): 0.06 an hour.
    expect(jelly(sessionFrom(fell, 15 * MIN, 60)) - jelly(fell)).toBeCloseTo(0.06, 9);
  });
});

describe('the return report’s tribute (spec 06, The return report)', () => {
  const tribute = (s: GameState) => returnReport(s).find((l) => l.kind === 'tribute');

  it('shows the tribute a session after the fall paid', () => {
    const after = sessionFrom(fallenLilith(), 15 * MIN, 60);
    expect(tribute(after)).toEqual({ kind: 'tribute', name: 'Royal jelly', value: '+0.2', detail: 'tribute' });
    expect(returnReport(after).map((l) => l.kind)).not.toContain('bounty');
  });

  it('shows the tribute a breather after the fall paid', () => {
    const after = breatherFrom(fallenLilith(), 15 * MIN, 10);
    // 5 minutes ×2: 10 minutes of Lilith's 0.2 an hour, 0.033…
    expect(tribute(after)).toEqual({ kind: 'tribute', name: 'Royal jelly', value: '+0.03', detail: 'tribute' });
  });

  it('shows no tribute before a fall, nor when the tribute paid is under a hundredth', () => {
    expect(tribute(sessionFrom(crafted({}, 400), 0, 10))).toBeUndefined();
    // The fall's own session: its bounty, and under a hundredth of tribute after it.
    const fell = sessionFrom(lastCell(), 0, 2);
    expect(returnReport(fell).map((l) => l.kind)).toContain('bounty');
    expect(tribute(fell)).toBeUndefined();
  });
});

describe('the Grimoire’s tribute (spec 06, Grimoire)', () => {
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Tribute from the first tribute paid, not at the fall', () => {
    const atFall = advanceTo(acted(lastCell(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 1000);
    expect(fallen(atFall)).toBe(true);
    expect(listed(atFall)).not.toContain('Tribute');
    const paying = advanceTo(atFall, 2000);
    expect(grimoireEntries(paying).find((e) => e.concept === 'Tribute')).toEqual({ concept: 'Tribute', seen: false });
    // Flagged: it stays listed once the session ends.
    expect(listed(acted(advanceTo(paying, 15 * MIN), { type: 'endFocus', at: 15 * MIN }))).toContain('Tribute');
  });
});
