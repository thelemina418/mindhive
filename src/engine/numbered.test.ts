import { describe, expect, it } from 'vitest';
import { advanceTo, goal, returnReport, grimoireEntries, heartOf, HEART, initialState, isShellId, layOut, ladderReadout, levelPrice, neighbours, NO_STRENGTH, nextUp, price, shellAt, shellById, TUNING, type GameState, type ShellId } from './engine';
import { fullShellHold } from './map';
import { mayChoose } from './bivouac';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** `state`'s shell taken in a 15-minute untimed session, its report dismissed, and the hive swarmed: the bivouac. */
const fallAndSwarm = (state: GameState): GameState => {
  const s = acted(advanceTo(state, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** Each shell below `place` fallen once. */
const defeatsBelow = (place: number) => Array.from({ length: place }, (_, p) => ({ shell: shellAt(p).id, vows: [], credited: 0 }));

/** The last cell of the shell at `place`, every shell below it fallen once. */
const climbedTo = (place: number): GameState => {
  const s = lastCell(shellAt(place).id);
  return { ...s, ladder: { ...s.ladder, defeats: defeatsBelow(place) } };
};

/** Whether `shell`'s heart is reachable from the Heart over its ground. */
const heartReachable = (place: number): boolean => {
  const shell = shellAt(place);
  const seen = new Set([HEART]);
  const queue = [HEART];
  while (queue.length > 0) {
    for (const n of neighbours(shell, queue.pop()!)) {
      if (seen.has(n)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return seen.has(heartOf(shell));
};

const FAR = [11, 12, 13, 20, 50, 100, 500, 1000, 1200];

describe('the numbered shells (spec 08, Numbered shells)', () => {
  it('names each by its place on the ladder, with no averse sphere', () => {
    expect([11, 12, 40].map((p) => [shellAt(p).id, shellAt(p).name, shellAt(p).place, shellAt(p).averse])).toEqual([
      ['shell-11', 'Shell 11', 11, null],
      ['shell-12', 'Shell 12', 12, null],
      ['shell-40', 'Shell 40', 40, null],
    ]);
    expect(shellById('shell-11')).toBe(shellAt(11));
  });

  it('grows Thaumiel’s grid by six columns and two rows every second shell, Shell 11 first, rows odd, up to the cap', () => {
    const { columns: c, rows: r } = shellAt(10);
    expect([TUNING.ladder.numbered.columns, TUNING.ladder.numbered.rows]).toEqual([6, 2]);
    expect([10, 11, 12, 13, 14].map((p) => [shellAt(p).columns, shellAt(p).rows])).toEqual([
      [c, r],
      [c + 6, r + 2],
      [c + 6, r + 2],
      [c + 12, r + 4],
      [c + 12, r + 4],
    ]);
    const { cap } = TUNING.ladder.numbered;
    for (const p of FAR) {
      const s = shellAt(p);
      expect(s.columns, `${p}`).toBeLessThanOrEqual(cap.columns);
      expect(s.rows, `${p}`).toBeLessThanOrEqual(cap.rows);
      expect(s.rows % 2, `${p}`).toBe(1);
    }
    // Each grows to its own bound and keeps it: the first shell at the cap keeps it for good.
    expect([cap.columns, cap.rows]).toEqual([61, 47]);
    const atCap = Array.from({ length: 100 }, (_, i) => 11 + i).find((p) => shellAt(p).columns === cap.columns && shellAt(p).rows === cap.rows)!;
    expect(shellAt(atCap - 1).rows < cap.rows || shellAt(atCap - 1).columns < cap.columns).toBe(true);
    for (const p of [atCap, atCap + 1, 1000]) expect([shellAt(p).columns, shellAt(p).rows], `${p}`).toEqual([61, 47]);
  });

  it('holds harder and prices higher at every place, finite into the thousands', () => {
    const at = '2,1';
    const places = [10, ...FAR];
    const holds = places.map((p) => fullShellHold(shellAt(p), at).toNumber());
    const prices = places.map((p) => price(shellAt(p), 'comb'));
    for (let i = 1; i < places.length; i++) {
      expect(holds[i], `${places[i]}`).toBeGreaterThan(holds[i - 1]!);
      expect(prices[i], `${places[i]}`).toBeGreaterThan(prices[i - 1]!);
    }
    for (const v of [...holds, ...prices, levelPrice(shellAt(1200), NO_STRENGTH, 'stingers')]) expect(Number.isFinite(v)).toBe(true);
    // Shell 11 holds × ladder.holds over Thaumiel, and prices × ladder.prices.
    expect(holds[1]! / holds[0]!).toBeCloseTo(1.1, 9);
    expect(price(shellAt(11), 'comb')).toBe(Math.round(150 * 1.75 ** 11));
  });

  it('lays each out with its heart on the middle row, reachable from the Heart', () => {
    for (const p of FAR) {
      const s = shellAt(p);
      expect(Object.keys(layOut(3, s).cells), `${p}`).toHaveLength(s.columns * s.rows);
      expect(heartOf(s)).toBe(`${s.columns - 1},0`);
      expect(heartReachable(p), `${p}`).toBe(true);
    }
  });

  it('opens Shell 11 on Thaumiel’s fall, and each numbered shell the next: nextUp never clamps', () => {
    const b = fallAndSwarm(climbedTo(10));
    expect(b.bivouac?.shell).toBe('shell-11');
    expect(goal(b)).toBe("Take Shell 11's heart");
    expect(ladderReadout(b).map((l) => l.name).at(-1)).toBe('Shell 11');
    expect(fallAndSwarm(climbedTo(11)).bivouac?.shell).toBe('shell-12');
    for (const p of [12, 99, 2000]) expect(nextUp(defeatsBelow(p + 1))).toBe(`shell-${p + 1}`);
  });

  it('reads a numbered shell’s name in the return report’s fall line', () => {
    const s = acted(advanceTo(climbedTo(11), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: 'Shell 11 falls', value: '1 min in', detail: null });
  });

  it('shows the Numbered shells entry in the Grimoire from Shell 11’s opening', () => {
    const concepts = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(concepts(climbedTo(10))).not.toContain('Numbered shells');
    expect(concepts(fallAndSwarm(climbedTo(10)))).toContain('Numbered shells');
  });

  it('lists every named shell and only the two highest numbered shells far up the ladder, while any open shell may be chosen', () => {
    const b = fallAndSwarm(climbedTo(500));
    const names = ladderReadout(b).map((l) => l.name);
    expect(names).toHaveLength(13);
    expect(names.slice(0, 11).at(-1)).toBe('Thaumiel');
    expect(names.slice(11)).toEqual(['Shell 500', 'Shell 501']);
    expect(mayChoose(b, 'shell-11')).toBe(true);
    expect(mayChoose(b, 'lilith')).toBe(true);
    expect(mayChoose(b, 'shell-502')).toBe(false);
  });

  it('knows a well-formed numbered id from a malformed one', () => {
    for (const id of ['shell-11', 'shell-12', 'shell-5000']) expect(isShellId(id), id).toBe(true);
    for (const id of ['shell-10', 'shell-0', 'shell-011', 'shell-11.5', 'shell-1e3', 'shell-', 'shell-x', 'Shell 11', 'shell--12', 'shell-99999999999999999999']) expect(isShellId(id), id).toBe(false);
  });

  it('begins a new game on a numbered shell', () => {
    const id: ShellId = 'shell-14';
    expect(Object.keys(initialState(5, id).map.cells)).toHaveLength(51 * 25);
  });
});
