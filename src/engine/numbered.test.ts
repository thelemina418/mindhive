import { describe, expect, it } from 'vitest';
import { advanceTo, goal, returnReport, grimoireEntries, heartOf, HEART, highestNumberedOpen, initialState, isShellId, layOut, ladderReadout, levelPrice, mayScout, neighbours, NO_STRENGTH, nextUp, shellAt, shellById, shellReadout, TUNING, type GameState, type ShellId } from './engine';
import { depthOf, fullShellHold } from './map';
import { formationAt, placeSeed } from './numbered-formation';
import { acted } from './cadence.test-helper';
import { climbedTo, defeatsBelow, fallAndSwarm } from './climb.test-helper';

const MIN = 60_000;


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

  it('lays each on the formation generated from her place’s own fixed seed, the same on every attempt (spec 02, Formations)', () => {
    for (const p of FAR) expect(shellAt(p).formation, `${p}`).toEqual(formationAt(p));
    expect(new Set(FAR.map(placeSeed)).size).toBe(FAR.length);
    expect(shellAt(12).formation).not.toEqual(shellAt(13).formation);
    // Shell 11's heart winds 69 deep (#308): the deepest heart on the ladder.
    expect(depthOf(shellAt(11), heartOf(shellAt(11)))).toBe(69);
  });

  it('holds harder past Shell 11 and prices higher at every place, finite into the thousands', () => {
    // Beside the Heart: depth 1 on every formation.
    const at = '1,0';
    const places = [10, ...FAR];
    const holds = places.map((p) => fullShellHold(shellAt(p), at).toNumber());
    const prices = places.map((p) => levelPrice(shellAt(p), NO_STRENGTH, 'brood'));
    for (let i = 1; i < places.length; i++) {
      if (i > 1) expect(holds[i], `${places[i]}`).toBeGreaterThan(holds[i - 1]!);
      expect(prices[i], `${places[i]}`).toBeGreaterThan(prices[i - 1]!);
    }
    // A miss pinned by #352, to be met by #399: beside the Heart Shell 11 holds softer than Thaumiel. Her heart winds 69 deep, and any harder she never falls in one attempt without a flat stretch over 3 hours.
    expect(holds[1]).toBeLessThan(holds[0]!);
    for (const v of [...holds, ...prices, levelPrice(shellAt(1200), NO_STRENGTH, 'stingers')]) expect(Number.isFinite(v)).toBe(true);
    // Shell 11 holds × ladder.numbered.holds over Thaumiel's entry, at her own growth (#308), and prices × ladder.prices.
    const { holds: entries, growth, numbered } = TUNING.ladder;
    expect(holds[1]! / holds[0]!).toBeCloseTo((numbered.holds * numbered.growth) / growth.at(-1)!, 9);
    expect(entries).toHaveLength(growth.length);
    // Each numbered shell after × ladder.numbered.step a place.
    expect(holds[2]! / holds[1]!).toBeCloseTo(numbered.step, 9);
    expect(levelPrice(shellAt(11), NO_STRENGTH, 'brood')).toBe(Math.round(88 * 1.35 ** 11));
  });

  it('lays each out on her formation, her heart reachable from the Heart', () => {
    for (const p of FAR) {
      const s = shellAt(p);
      expect(Object.keys(layOut(3, s).cells), `${p}`).toHaveLength(s.formation.cells.length);
      expect(heartOf(s)).toBe(s.formation.shellHeart);
      expect(heartReachable(p), `${p}`).toBe(true);
    }
  });

  it('opens Shell 11 on Thaumiel’s fall, and each numbered shell the next: nextUp never clamps', () => {
    const b = fallAndSwarm(climbedTo(10));
    expect(b.ladder.shell).toBe('shell-11');
    expect(goal(b)).toBe("Take Shell 11's heart");
    expect(ladderReadout(b).map((l) => l.name).at(-1)).toBe('Shell 11');
    expect(fallAndSwarm(climbedTo(11)).ladder.shell).toBe('shell-12');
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

  it('draws every named shell and one numbered cell showing the highest open far up the ladder, stepping down to any defeated, while any open shell may be scouted', () => {
    const b = fallAndSwarm(climbedTo(500));
    const cells = ladderReadout(b);
    expect(cells).toHaveLength(13);
    expect(cells[0]!.name).toBe('Propylaia');
    expect(cells[11]!.name).toBe('Thaumiel');
    expect(cells[12]).toMatchObject({ name: 'Shell 501', open: true, defeats: 0, scouted: false, here: true });
    expect(highestNumberedOpen(b)).toBe(501);
    expect(highestNumberedOpen(climbedTo(10))).toBeNull();
    expect(shellReadout(b, 'shell-500')).toMatchObject({ name: 'Shell 500', open: true, defeats: 1, scouted: false });
    expect(shellReadout(b, 'shell-502')).toMatchObject({ open: false, scouted: true });
    expect(mayScout(b, 'shell-11')).toBe(true);
    expect(mayScout(b, 'lilith')).toBe(true);
    // Shell 502 is where the scout already follows, opened by Shell 501's fall; Shell 503 is beyond.
    expect(mayScout(b, 'shell-502')).toBe(false);
    expect(mayScout(b, 'shell-503')).toBe(false);
  });

  it('knows a well-formed numbered id from a malformed one', () => {
    for (const id of ['shell-11', 'shell-12', 'shell-5000']) expect(isShellId(id), id).toBe(true);
    for (const id of ['shell-10', 'shell-0', 'shell-011', 'shell-11.5', 'shell-1e3', 'shell-', 'shell-x', 'Shell 11', 'shell--12', 'shell-99999999999999999999']) expect(isShellId(id), id).toBe(false);
  });

  it('begins a new game on a numbered shell', () => {
    const id: ShellId = 'shell-14';
    expect(Object.keys(initialState(5, id).map.cells)).toHaveLength(shellAt(14).formation.cells.length);
  });
});
