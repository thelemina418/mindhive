/**
 * The bees on the map (spec 02, Drawing it, Bees): each post's bees counted
 * out in tiered marks per caste, each mark keeping its identity and travelling
 * over held ground when its post changes.
 */
import { describe, expect, it } from 'vitest';
import { axialOf, HEART, initialState, neighbours, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { broodOf, LILITH } from '../engine/ground.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { counts, markPoint, settle, stack, type Caste, type Swarm } from './marks';
import { centre, R } from './geometry';

/** A new game (seed 3) with `brood` bees and the cells given set by hand: broods and ground no play reaches, as the hive takes ground while its brood grows. */
function game(brood: number, cells: Record<string, Partial<Cell>> = {}): GameState {
  const s = initialState(3, 'lilith');
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, hive: { ...s.hive, ...broodOf(brood) }, map: { ...s.map, cells: all } };
}

const held = (yieldOf: 1 | 4 | 8 = 1): Partial<Cell> => ({ side: 'hive', hold: D(100), yield: yieldOf });

/** The bees the marks at each post stand for, per caste. */
const summed = (sw: Swarm): Map<string, Record<Caste, number>> => {
  const out = new Map<string, Record<Caste, number>>();
  for (const m of sw.marks) {
    const c = out.get(m.post) ?? { worker: 0, soldier: 0, nurse: 0 };
    c[m.caste] += m.tier;
    out.set(m.post, c);
  }
  return out;
};

describe('bees counted like change (spec 02, Bees)', () => {
  it('stands a mark for each hundred, ten and one of a caste at a post, adding up to its bees', () => {
    for (const n of [20, 61, 400, 1000]) {
      const s = game(n);
      const sw = settle(null, s, 0);
      const want = [...counts(s)].filter(([, c]) => c.worker + c.soldier + c.nurse > 0);
      expect(new Map(want)).toEqual(summed(sw));
    }
  });

  it('counts 244 waiting workers at the Heart as two hundreds, four tens and four ones, with its posted four', () => {
    // 400 bees at a 35% share, pastUse: round(0.35 × 400) = 140 soldiers, 260 workers. Four held cells of room 4
    // post 16 of them, so 244 wait at the Heart, beside the Heart's own posted 4: 248 = 2 hundreds, 4 tens, 8 ones.
    const s = acted(game(400), { type: 'setCastes', soldiers: 35, at: 0 }, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const sw = settle(null, s, 0);
    const tiers = sw.marks.filter((m) => m.post === HEART && m.caste === 'worker').map((m) => m.tier);
    expect(tiers.sort((a, b) => b - a)).toEqual([100, 100, 10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('stacks three to a row, like dice pips, inside its cell', () => {
    const wants = stack('0,0', { worker: 7, soldier: 0, nurse: 0 }, false);
    expect(wants).toHaveLength(7);
    const rows = new Set(wants.map((w) => w.slot.y.toFixed(2)));
    expect(rows.size).toBe(3);
    for (const w of stack('0,0', { worker: 999, soldier: 999, nurse: 999 }, false)) expect(Math.hypot(w.slot.x, w.slot.y)).toBeLessThan(R * 0.8);
  });

  it('stacks low in the cell under a building', () => {
    const open = stack('0,0', { worker: 4, soldier: 0, nurse: 0 }, false);
    const low = stack('0,0', { worker: 4, soldier: 0, nurse: 0 }, true);
    expect(Math.min(...low.map((w) => w.slot.y))).toBeGreaterThan(Math.max(...open.map((w) => w.slot.y)) - 1);
  });
});

describe('a mark keeps its identity (spec 02, Bees)', () => {
  it('sets each mark at its post on the first frame', () => {
    for (const m of settle(null, game(20), 0).marks) expect(m.cell).toBe(m.post);
  });

  it('keeps every mark where it was when nothing changed', () => {
    const first = settle(null, game(20), 0);
    const again = settle(first, game(20), 0.5);
    expect(again.marks.map((m) => [m.id, m.post, m.cell])).toEqual(first.marks.map((m) => [m.id, m.post, m.cell]));
  });

  it('hatches a new mark at the Heart, with an identity never used before', () => {
    const first = settle(null, game(20), 0);
    const then = settle(first, game(21), 0.1);
    const born = then.marks.filter((m) => !first.marks.some((o) => o.id === m.id));
    expect(born.length).toBeGreaterThan(0);
    for (const m of born) expect(m.id).toBeGreaterThanOrEqual(first.next);
    for (const m of born) expect(m.cell === HEART || first.marks.some((o) => o.cell === m.cell)).toBe(true);
  });
});

/** Plays the marks forward from `sw` for `seconds` in frames of `dt`, recording each frame. */
function frames(sw: Swarm, state: GameState, seconds: number, dt = 1 / 60): Swarm[] {
  const out: Swarm[] = [];
  let f = sw;
  for (let t = dt; t <= seconds + 1e-9; t += dt) out.push((f = settle(f, state, sw.at + t)));
  return out;
}

describe('a mark travels to a new post (spec 02, Bees)', () => {
  // A deposit at 0,3 joined to the hive the long way round, by 1,1 and 1,2: 0,2 between them is the shell's.
  const before = game(20, { '1,1': held(), '1,2': held() });
  const after = game(20, { '1,1': held(), '1,2': held(), '0,3': held(8) });

  it('crosses held ground only, cell to cell, about a cell a second', () => {
    const start = settle(null, before, 0);
    const run = frames(start, after, 8);
    const movers = run.at(-1)!.marks.filter((m) => m.post === '0,3' && start.marks.some((o) => o.id === m.id));
    expect(movers.length).toBeGreaterThan(0);
    for (const { id } of movers) {
      const cells = [start, ...run].map((f) => f.marks.find((m) => m.id === id)!.cell);
      const visits = cells.filter((c, i) => i === 0 || c !== cells[i - 1]);
      expect(visits.at(-1)).toBe('0,3');
      for (const c of visits) expect(after.map.cells[c]!.side).toBe('hive');
      expect(visits).not.toContain('0,2');
      visits.slice(1).forEach((c, i) => expect(neighbours(LILITH, visits[i]!)).toContain(c));
      const arrivals = cells.flatMap((c, i) => (i > 0 && c !== cells[i - 1] ? [i / 60] : []));
      arrivals.slice(1).forEach((t, i) => expect(t - arrivals[i]!).toBeCloseTo(1, 1));
    }
  });

  it('turns back from ground the shell takes mid-crossing, and never sets foot on it', () => {
    const start = settle(null, before, 0);
    // 12 workers of 20 bees (round(0.4 × 20) = 8 soldiers) fill the Heart, 0,1 and 1,-1 before the deposit; after it,
    // 1,-1's four go to 0,3 by 1,0, 1,1 and 1,2, a cell a second: between 2 and 3 seconds they are stepping onto 1,2.
    const halfway = frames(start, after, 2.5).at(-1)!;
    const crossing = halfway.marks.filter((m) => m.path[0] === '1,2');
    expect(crossing.length).toBeGreaterThan(0);
    const lost = game(20, { '1,1': held(), '0,3': held(8) });
    const run = frames(halfway, lost, 6);
    for (const m of run.at(-1)!.marks) expect(lost.map.cells[m.cell]!.side).toBe('hive');
    const gone = centre(axialOf('1,2'));
    for (const { id } of crossing) {
      const mark = run[0]!.marks.find((m) => m.id === id);
      if (!mark) continue;
      const p = markPoint(mark, 0, true);
      const q = markPoint(halfway.marks.find((m) => m.id === id)!, 0, true);
      expect(Math.hypot(p.x - gone.x, p.y - gone.y)).toBeGreaterThanOrEqual(Math.hypot(q.x - gone.x, q.y - gone.y) - 0.5);
    }
  });

  it('never jumps: between frames a mark moves well under a cell', () => {
    const start = settle(null, before, 0);
    const first = [start, ...frames(start, after, 8)];
    // Then the brood triples: coins change, tens replace ones.
    const run = [...first, ...frames(first.at(-1)!, game(60, { '1,1': held(), '1,2': held(), '0,3': held(8) }), 4)];
    for (let i = 1; i < run.length; i++)
      for (const m of run[i]!.marks) {
        const was = run[i - 1]!.marks.find((o) => o.id === m.id);
        if (!was) continue;
        const [a, b] = [markPoint(was, run[i - 1]!.at), markPoint(m, run[i]!.at)];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(R * 0.5);
      }
  });
});

describe('a mark drifts at its post (spec 02, Bees)', () => {
  it('drifts the same way every time for the same mark, slowly, and not at all when still', () => {
    const [a, b] = [settle(null, game(20), 0).marks[0]!, settle(null, game(20), 0).marks[0]!];
    for (const t of [0, 3.5, 40]) expect(markPoint(a, t)).toEqual(markPoint(b, t));
    expect(markPoint(a, 3)).not.toEqual(markPoint(a, 7));
    expect(markPoint(a, 3, true)).toEqual(markPoint(a, 7, true));
    let last = markPoint(a, 0);
    for (let t = 0.1; t < 30; t += 0.1) {
      const p = markPoint(a, t);
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(R * 0.02);
      last = p;
    }
  });
});
