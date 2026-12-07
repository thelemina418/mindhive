/**
 * The bees on the map (spec 02, Drawing it): each dot a real bee at its real
 * post, travelling over held ground when its post changes.
 */
import { describe, expect, it } from 'vitest';
import { axialOf, HEART, initialState, neighbours, posts, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { broodOf, LILITH } from '../engine/ground.test-helper';
import { beesPerDot, dotPoint, settle, type Flock } from './flock';
import { centre, R } from './geometry';

/** A new game (seed 3) with `brood` bees and the cells given set by hand: broods and ground no play reaches, as the hive takes ground while its brood grows. */
function game(brood: number, cells: Record<string, Partial<Cell>> = {}): GameState {
  const s = initialState(3);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, hive: { ...s.hive, ...broodOf(brood) }, map: { ...s.map, cells: all } };
}

const held = (yieldOf: 1 | 4 | 8 = 1): Partial<Cell> => ({ side: 'hive', hold: D(100), yield: yieldOf });

/** How many dots rest at each cell. */
const at = (flock: Flock): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const d of flock.dots) out[d.post] = (out[d.post] ?? 0) + 1;
  return out;
};

describe('how many dots (spec 02, Bees)', () => {
  it('draws one dot a bee up to 160', () => {
    for (const n of [20, 61, 160]) {
      const flock = settle(null, game(n), 0);
      expect(flock.perDot).toBe(1);
      expect(flock.dots).toHaveLength(n);
    }
  });

  it('past 160, each dot stands for ⌈bees ÷ 160⌉ bees', () => {
    expect(beesPerDot(161)).toBe(2);
    expect(beesPerDot(320)).toBe(2);
    expect(beesPerDot(321)).toBe(3);
    expect(beesPerDot(1000)).toBe(7);
    const flock = settle(null, game(1000), 0);
    expect(flock.perDot).toBe(7);
    expect(flock.dots).toHaveLength(143);
  });
});

describe('a dot keeps its identity (spec 02, Bees)', () => {
  it('sets each dot at its post on the first frame, as many to a cell as bees posted there', () => {
    const s = game(20);
    const flock = settle(null, s, 0);
    for (const d of flock.dots) expect(d.cell).toBe(d.post);
    const posted = Object.fromEntries(Object.entries(posts(s)).map(([k, p]) => [k, p.workers + p.soldiers + p.waiting]));
    expect(at(flock)).toEqual(posted);
  });

  it('keeps every dot where it was when nothing changed', () => {
    const first = settle(null, game(20), 0);
    const again = settle(first, game(20), 0.5);
    expect(again.dots.map((d) => [d.id, d.post, d.cell])).toEqual(first.dots.map((d) => [d.id, d.post, d.cell]));
  });

  it('hatches a new dot at the Heart, with an identity never used before', () => {
    const first = settle(null, game(20), 0);
    const then = settle(first, game(21), 0.1);
    expect(then.dots).toHaveLength(21);
    const born = then.dots.filter((d) => !first.dots.some((o) => o.id === d.id));
    expect(born).toHaveLength(1);
    expect(born[0]!.id).toBe(first.next);
    expect(born[0]!.cell).toBe(HEART);
    for (const d of first.dots) expect(then.dots.find((o) => o.id === d.id)?.cell).toBe(d.cell);
  });
});

/** Plays the flock forward from `flock` for `seconds` in frames of `dt`, recording each frame. */
function frames(flock: Flock, state: GameState, seconds: number, dt = 1 / 60): Flock[] {
  const out: Flock[] = [];
  let f = flock;
  for (let t = dt; t <= seconds + 1e-9; t += dt) out.push((f = settle(f, state, flock.at + t)));
  return out;
}

describe('a dot travels to a new post (spec 02, Bees)', () => {
  // A deposit at 3,0 joined to the hive the long way round: 2,0 between them is the shell's.
  const before = game(20, { '2,-1': held(), '3,-1': held() });
  const after = game(20, { '2,-1': held(), '3,-1': held(), '3,0': held(8) });

  it('crosses held ground only, cell to cell, about a cell a second', () => {
    const start = settle(null, before, 0);
    const run = frames(start, after, 8);
    const end = run[run.length - 1]!;
    const movers = end.dots.filter((d) => d.post === '3,0');
    expect(movers.length).toBeGreaterThan(0);
    for (const { id } of movers) {
      const cells = [start, ...run].map((f) => f.dots.find((d) => d.id === id)!.cell);
      const visits = cells.filter((c, i) => i === 0 || c !== cells[i - 1]);
      expect(visits[visits.length - 1]).toBe('3,0');
      for (const c of visits) expect(after.map.cells[c]!.side).toBe('hive');
      expect(visits).not.toContain('2,0');
      visits.slice(1).forEach((c, i) => expect(neighbours(LILITH, visits[i]!)).toContain(c));
      // Each crossing takes about a second.
      const arrivals = cells.flatMap((c, i) => (i > 0 && c !== cells[i - 1] ? [i / 60] : []));
      arrivals.slice(1).forEach((t, i) => expect(t - arrivals[i]!).toBeCloseTo(1, 1));
    }
  });

  it('turns back from ground the shell takes mid-crossing, and never sets foot on it', () => {
    const start = settle(null, before, 0);
    const halfway = frames(start, after, 1.5).at(-1)!;
    const crossing = halfway.dots.filter((d) => d.path[0] === '3,-1');
    expect(crossing.length).toBeGreaterThan(0);
    const lost = game(20, { '2,-1': held(), '3,0': held(8) });
    const run = frames(halfway, lost, 6);
    // Read at one time, so the drift is the same in every frame and only the crossing moves.
    const gone = centre(axialOf('3,-1'));
    const away = (f: Flock, id: number) => {
      const p = dotPoint(f.dots.find((d) => d.id === id)!, 0);
      return Math.hypot(p.x - gone.x, p.y - gone.y);
    };
    for (const { id } of crossing) [halfway, ...run].slice(1).forEach((f, i, all) => expect(away(f, id)).toBeGreaterThanOrEqual(away(i === 0 ? halfway : all[i - 1]!, id) - 1e-9));
    for (const d of run.at(-1)!.dots) expect(lost.map.cells[d.cell]!.side).toBe('hive');
  });

  it('never jumps: between frames a dot moves well under a cell', () => {
    const start = settle(null, before, 0);
    const run = [start, ...frames(start, after, 8)];
    for (let i = 1; i < run.length; i++)
      for (const d of run[i]!.dots) {
        const was = run[i - 1]!.dots.find((o) => o.id === d.id);
        if (!was) continue;
        const [a, b] = [dotPoint(was, run[i - 1]!.at), dotPoint(d, run[i]!.at)];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(R * 0.5);
      }
  });
});

describe('a dot drifts within its post (spec 02, Bees)', () => {
  it('drifts the same way every time for the same dot, and differently from its neighbours', () => {
    const one = settle(null, game(20), 0);
    const two = settle(null, game(20), 0);
    const [a, b] = [one.dots[0]!, two.dots[0]!];
    for (const t of [0, 3.5, 40]) expect(dotPoint(a, t)).toEqual(dotPoint(b, t));
    const c = one.dots[1]!;
    expect(dotPoint(c, 10)).not.toEqual(dotPoint({ ...a, cell: c.cell }, 10));
  });

  it('drifts slowly, and stays inside its cell', () => {
    const d = settle(null, game(20), 0).dots[0]!;
    const home = centre(axialOf(d.cell));
    let last = dotPoint(d, 0);
    let moved = 0;
    for (let t = 0.1; t < 60; t += 0.1) {
      const p = dotPoint(d, t);
      expect(Math.hypot(p.x - home.x, p.y - home.y)).toBeLessThan(R * 0.6);
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(R * 0.05);
      moved += Math.hypot(p.x - last.x, p.y - last.y);
      last = p;
    }
    expect(moved).toBeGreaterThan(R);
  });
});
