/**
 * The bees on the map (spec 02, Drawing it, Bees): each post's bees counted
 * out in tiered marks per caste, each mark keeping its identity and travelling
 * over held ground when its post changes.
 */
import { describe, expect, it } from 'vitest';
import { axialOf, HEART, initialState, neighbours, strikePlanOf, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { army, broodOf, crafted, LILITH, trained } from '../engine/ground.test-helper';
import { figureSize } from './mapArt';
import { aims, CASTES, counts, FLOOR, markPoint, NO_BEES, onward, settle, stack, tierAt, type Caste, type Mark, type Swarm } from './marks';
import { centre, R } from './geometry';

/** A new game (seed 3) with `brood` bees, two in five of them soldiers up to what the front can use, and the cells given set by hand: broods and ground no play reaches, as the hive takes ground while its brood grows. */
function game(brood: number, cells: Record<string, Partial<Cell>> = {}): GameState {
  const s = initialState(3, 'lilith');
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return army({ ...s, hive: { ...s.hive, ...broodOf(brood) }, map: { ...s.map, cells: all } });
}

const held = (yieldOf: 1 | 4 | 8 = 1): Partial<Cell> => ({ side: 'hive', hold: D(100), yield: yieldOf });

/** The bees the marks at each post stand for, per caste. */
const summed = (sw: Swarm): Map<string, Record<Caste, number>> => {
  const out = new Map<string, Record<Caste, number>>();
  for (const m of sw.marks) {
    const c = out.get(m.post) ?? { ...NO_BEES };
    c[m.caste] += m.tier;
    out.set(m.post, c);
  }
  return out;
};

describe('bees counted like change (spec 02, Bees)', () => {
  it('stands a mark for each hundred, fifty, ten, five and one of a caste at a post, never more than its bees and never short by a mark of its largest tier', () => {
    for (const n of [20, 61, 400, 1000]) {
      const s = game(n);
      const sw = settle(null, s, 0);
      const drawn = summed(sw);
      for (const [post, c] of counts(s)) {
        for (const caste of Object.keys(c) as Caste[]) {
          const marks = sw.marks.filter((m) => m.post === post && m.caste === caste);
          const sum = drawn.get(post)?.[caste] ?? 0;
          // Never more than its bees, and never short by a whole mark of its largest tier: a crowded cell leaves out its small change before it draws its bees small (#418).
          expect(sum).toBeLessThanOrEqual(c[caste]);
          expect(c[caste] - sum).toBeLessThan(Math.max(1, ...marks.map((m) => m.tier)));
        }
      }
    }
  });

  it('counts 67 workers out as a fifty, a ten, a five and two ones, all of them, at about full size (#418)', () => {
    const wants = stack('1,0', { ...NO_BEES, worker: 67 }, 'open');
    expect(wants.map((w) => w.tier)).toEqual([50, 10, 5, 1, 1]);
    expect(wants[0]!.size).toBeGreaterThanOrEqual(FLOOR);
  });

  it('leaves out the small change before drawing a line’s soldiers small: they keep about one size however many share the edge (#418)', () => {
    for (const n of [9, 28, 75, 140, 190]) {
      const line = { to: '2,0', dir: { x: 1, y: 0 }, soldiers: n };
      const wants = stack('1,0', { ...NO_BEES, soldier: n }, 'open', { lines: new Map([['1,0', [line]]]) });
      for (const w of wants) expect(w.size, `${n} soldiers`).toBeGreaterThanOrEqual(FLOOR);
    }
  });

  it('leaves the small change out of a stack its cell cannot draw at half size: beside a pennant, 201 workers are two hundreds', () => {
    expect(stack('1,0', { ...NO_BEES, worker: 201 }, 'low').map((w) => w.tier)).toEqual([100, 100]);
  });

  it('gives the bees waiting at the Heart the most of its cell, each caste apart, clear of its mark', () => {
    const wants = stack(HEART, { ...NO_BEES, worker: 4, builder: 3, nurse: 10, chandler: 20, melissa: 40, scout: 20 }, 'heart');
    expect(new Set(wants.map((w) => w.caste)).size).toBe(6);
    expect(wants[0]!.size).toBeGreaterThan(0.6);
    expect(stack(HEART, { ...NO_BEES, worker: 4, builder: 3, scout: 10 }, 'heart')[0]!.size).toBeGreaterThan(0.85);
    const reach = (w: (typeof wants)[number]) => (w.tier === 10 ? 1.5 : 0.9) * w.size;
    for (const a of wants) for (const b of wants) if (a !== b) expect(Math.hypot(a.slot.x - b.slot.x, a.slot.y - b.slot.y)).toBeGreaterThanOrEqual(reach(a) + reach(b) - 0.25 * a.size);
    // The ring: 2.7 at 0.72, 5.5 to the left.
    for (const w of wants) expect(Math.hypot(w.slot.x + 5.5, w.slot.y + 1.1)).toBeGreaterThan(2.7 * 0.72 + reach(w) - 0.25);
  });

  it('moves a mark to one spot whether in one go or in many, so the map may move it between two drawings', () => {
    const at = { x: 0, y: 0, size: 1 };
    const [a, b] = neighbours(LILITH, HEART);
    const m: Mark = { id: 1, caste: 'worker', tier: 1, post: b!, cell: HEART, path: [a!, b!], progress: 0.3, slot: { x: 3, y: -2 }, off: at, was: at, step: -0.1, turn: 0, size: 0.9, edge: null };
    let many = m;
    for (let i = 0; i < 45; i++) many = onward(many, 0.02);
    const one = onward(m, 0.9);
    expect(markPoint(many).x).toBeCloseTo(markPoint(one).x, 6);
    expect(markPoint(many).y).toBeCloseTo(markPoint(one).y, 6);
    expect(onward(m, 5).off).toEqual({ x: 3, y: -2, size: 0.9 });
  });

  it('steps the marks of a cell to new places slowly at first, each in its own moment, and not on the beat', () => {
    const s = (n: number) => crafted({}, n);
    const before = settle(null, s(3), 0);
    const first = settle(before, s(4), 0.001);
    const stepping = first.marks.filter((m) => m.step < 0.7 && m.path.length === 0);
    expect(stepping.length).toBeGreaterThan(1);
    expect(new Set(stepping.map((m) => m.step.toFixed(3))).size).toBe(stepping.length);
    const next = settle(first, s(4), 0.05);
    for (const m of next.marks) {
      const was = first.marks.find((f) => f.id === m.id)!;
      if (m.path.length === 0) expect(Math.hypot(m.off.x - was.off.x, m.off.y - was.off.y)).toBeLessThan(0.2);
    }
    let done = next;
    for (let t = 0.1; t < 2; t += 0.1) done = settle(done, s(4), t);
    for (const m of done.marks) expect(m.off).toEqual({ ...m.slot, size: m.size });
  });

  it('goes on in fives and tens past a hundred without end: a count is as few marks at a billion as at a hundred (#476)', () => {
    expect(Array.from({ length: 9 }, (_, i) => tierAt(i))).toEqual([1, 5, 10, 50, 100, 500, 1000, 5000, 10_000]);
    const tiers = (n: number) => stack('1,0', { ...NO_BEES, worker: n }, 'open').map((w) => w.tier);
    expect(tiers(1000)).toEqual([1000]);
    // As 260 is: its small change is left out before its marks are drawn small.
    expect(tiers(260)).toEqual([100, 100]);
    expect(tiers(2600)).toEqual([1000, 1000]);
    expect(tiers(1e9)).toEqual([1e9]);
    // Every caste at a cell, each at the count with the most marks, at every size of hive a number holds exactly.
    for (let e = 2; e <= 15; e++) {
      const n = 10 ** e - 1;
      const wants = stack('1,0', { worker: n, builder: n, soldier: n, nurse: n, chandler: n, melissa: n, scout: 0 }, 'open');
      expect(wants.length, `${n}`).toBeLessThanOrEqual(5 * 14);
      // Its largest mark is of the count's own size, so a hive ten times larger never looks the same.
      expect(Math.max(...wants.map((w) => w.tier)), `${n}`).toBeCloseTo(5 * 10 ** (e - 1), -(e - 3));
    }
  });

  it('draws no more marks for a hive of a billion than for one of a thousand, on the same ground (#476)', () => {
    const marks = (n: number) => settle(null, trained(game(n), { soldiers: Math.floor(n * 0.4), nurses: Math.floor(n * 0.1), builders: Math.floor(n * 0.1) }), 0).marks.length;
    const small = marks(1000);
    for (const n of [25_000, 1e6, 123_456_789, 1e9]) expect(marks(n), `${n}`).toBeLessThanOrEqual(small * 1.5);
  });

  it('draws a crowded stack smaller, every mark by the same amount, and none over another', () => {
    // A front cell late in an attempt: soldiers, workers and nurses share it.
    const wants = stack('1,0', { ...NO_BEES, soldier: 28, worker: 9, nurse: 9 }, 'open');
    const size = wants[0]!.size;
    expect(size).toBeLessThan(1);
    expect(size).toBeGreaterThanOrEqual(FLOOR);
    expect(new Set(wants.map((w) => w.size)).size).toBe(1);
    // Each mark's reach at full size: a one's, a five's ring, a ten's, a hundred's ring.
    const reach = (w: (typeof wants)[number]) => (w.tier === 100 ? 2.3 : w.tier === 10 ? 1.5 : w.tier === 5 ? 1.53 : 0.9) * w.size;
    for (const a of wants) for (const b of wants) if (a !== b) expect(Math.hypot(a.slot.x - b.slot.x, a.slot.y - b.slot.y)).toBeGreaterThanOrEqual(reach(a) + reach(b) - 0.25 * size);
    // The soldiers stand above the rest when two bands fit larger than one row.
    expect(stack('1,0', { ...NO_BEES, worker: 3 }, 'open')[0]!.size).toBe(1);
  });

  it('leaves clear ground between a figure and its ring, whatever the caste', () => {
    for (const caste of CASTES) {
      expect(figureSize(caste, 50), caste).toBeLessThanOrEqual(figureSize(caste, 10));
      expect(figureSize(caste, 5), caste).toBeLessThanOrEqual(figureSize(caste, 1));
      // Its farthest corner, with its ink, from its ring's line; a taper's ends come a little nearer.
      const corner = { worker: 1, builder: 1.25, soldier: Math.hypot(1, 1.1), nurse: Math.SQRT2, chandler: 1.4, melissa: 1.35, scout: Math.hypot(1.4, 1.15) }[caste];
      expect(1.42 - 0.11 - 0.1 - corner * figureSize(caste, 5), caste).toBeGreaterThan(0.25);
      expect(2.3 - 0.14 - 0.17 - corner * figureSize(caste, 50), caste).toBeGreaterThan(0.1);
    }
  });

  it('stands a cell’s bees beside the beeline’s pennant', () => {
    const s = initialState(3, 'lilith');
    const post = [...counts(s)].find(([k, c]) => k !== HEART && c.worker + c.builder + c.soldier > 0)![0];
    const plain = settle(null, s, 0).marks.filter((m) => m.post === post);
    expect(Math.min(...plain.map((m) => m.slot.x))).toBeLessThan(2.6);
    for (const m of settle(null, { ...s, orders: { ...s.orders, beeline: { cells: [post], was: 'wide' } } }, 0).marks.filter((m) => m.post === post)) expect(m.slot.x).toBeGreaterThan(2.6);
  });

  it('stacks three to a row, like dice pips, inside its cell', () => {
    const wants = stack('0,0', { ...NO_BEES, worker: 4 }, 'open');
    expect(wants).toHaveLength(4);
    const rows = new Set(wants.map((w) => w.slot.y.toFixed(2)));
    expect(rows.size).toBe(2);
    for (const w of stack('0,0', { ...NO_BEES, worker: 999, builder: 999, soldier: 999, nurse: 999 }, 'open')) expect(Math.hypot(w.slot.x, w.slot.y)).toBeLessThan(R * 0.8);
  });

  it('stands beside the mark in the middle of a cell that has one (the Heart, the pennant): to its right, two to a row, clear of the mark', () => {
    const beside = stack('0,0', { ...NO_BEES, soldier: 4, builder: 2 }, 'low');
    expect(beside).toHaveLength(6);
    for (const w of beside) expect(w.slot.x).toBeGreaterThan(2.6);
    // Two to a row, and one caste under another.
    expect(new Set(beside.map((w) => w.slot.y.toFixed(2))).size).toBe(3);
    for (const w of stack('0,0', { ...NO_BEES, worker: 999, soldier: 999 }, 'low')) expect(Math.hypot(w.slot.x, w.slot.y)).toBeLessThan(R * 0.8);
  });

  it('stands under a Work at the head of its cell, between it and the level at its foot (#597)', () => {
    for (const n of [3, 78, 999]) {
      const under = stack('1,0', { ...NO_BEES, worker: n, builder: 4 }, 'under');
      expect(under.length).toBeGreaterThan(0);
      for (const w of under) expect(Math.abs(w.slot.y - 1.75)).toBeLessThan(2.2);
    }
  });

  it('counts the builders where they build', () => {
    // 2 builders of 12 bees; they build up the cells beside the Heart.
    const s = trained(initialState(3, 'lilith'), { builders: 2 });
    const builders = [...counts(s).values()].reduce((n, c) => n + c.builder, 0);
    expect(builders).toBe(2);
    expect(settle(null, s, 0).marks.filter((m) => m.caste === 'builder')).toHaveLength(2);
  });
});

describe('soldiers stand at the edge they strike across (ADR 0025)', () => {
  const APOTHEM = (R * Math.sqrt(3)) / 2;
  // Propylaia with 60 bees: 24 soldiers, and 1,1 struck across both its edges, from 0,1 and 1,0 (#341).
  const striking = army(crafted({}, 60, 'propylaia'));

  it('lines each edge with the soldiers the strike plan gives it, on the hive’s side of it and facing in', () => {
    const aim = aims(striking);
    const sw = settle(null, striking, 0);
    const lined = [...aim.lines].flatMap(([post, lines]) => lines.map((line) => ({ post, line })));
    expect(lined.length).toBeGreaterThan(1);
    for (const { post, line } of lined) {
      const edge = strikePlanOf(striking)
        .front.find((c) => c.key === line.to)!
        .edges.find((e) => e.from === post)!;
      expect(line.soldiers).toBe(edge.soldiers);
      const marks = sw.marks.filter((m) => m.post === post && m.edge === line.to);
      expect(marks.reduce((n, m) => n + m.tier, 0)).toBe(edge.soldiers);
      for (const m of marks) {
        // Out by the edge and inside it: nearer the edge than the cell's middle, and its centre on the hive's side.
        const out = m.slot.x * line.dir.x + m.slot.y * line.dir.y;
        expect(out).toBeGreaterThan(APOTHEM - 4.4);
        expect(out).toBeLessThan(APOTHEM);
        // Along the edge, within its length.
        expect(Math.abs(-m.slot.x * line.dir.y + m.slot.y * line.dir.x)).toBeLessThan(R / 2);
        expect(m.turn).toBe(Math.round((Math.atan2(line.dir.y, line.dir.x) * 180) / Math.PI));
      }
    }
  });

  it('splits a cell striking two cells between its two edges, by the strike plan’s numbers', () => {
    // 120 bees on Lilith’s cold front can strike nothing; on Propylaia a cell beside two of its cells strikes both.
    const s = army(crafted({ '1,1': { side: 'hive' } }, 120, 'propylaia'));
    const two = [...aims(s).lines].find(([, lines]) => lines.length > 1);
    expect(two).toBeDefined();
    const [post, lines] = two!;
    const sw = settle(null, s, 0);
    for (const line of lines) expect(sw.marks.filter((m) => m.post === post && m.edge === line.to).reduce((n, m) => n + m.tier, 0)).toBe(line.soldiers);
    expect(new Set(sw.marks.filter((m) => m.post === post && m.edge !== null).map((m) => m.turn)).size).toBe(lines.length);
  });

  it('keeps soldiers with nothing to strike in the cell’s middle, and every other caste with them', () => {
    // No edge struck: all seven keep the middle.
    for (const w of stack('1,0', { ...NO_BEES, soldier: 7, worker: 5 }, 'open')) expect(w.edge).toBeNull();
    // Four of seven at an edge to the east: the other three keep the middle, level.
    const east = { lines: new Map([['1,0', [{ to: '2,0', dir: { x: 1, y: 0 }, soldiers: 4 }]]]) };
    const wants = stack('1,0', { ...NO_BEES, soldier: 7, worker: 5 }, 'open', east).filter((w) => w.caste === 'soldier');
    expect(wants.filter((w) => w.edge === '2,0')).toHaveLength(4);
    const waiting = wants.filter((w) => w.edge === null);
    expect(waiting).toHaveLength(3);
    for (const w of waiting) expect(w.slot.x).toBeLessThan(APOTHEM - 2);
    // And where soldiers do strike, the workers, builders and nurses stand behind every line.
    const busy = settle(null, trained(striking, { builders: 2 }), 0);
    const lines = aims(striking).lines;
    for (const m of busy.marks.filter((m) => m.caste !== 'soldier')) {
      expect(m.edge).toBeNull();
      for (const line of lines.get(m.post) ?? []) expect(m.slot.x * line.dir.x + m.slot.y * line.dir.y).toBeLessThan(APOTHEM - 2);
    }
  });

  it('never lays one mark of a cell over another, lines and middle together', () => {
    for (const s of [striking, army(crafted({ '1,1': { side: 'hive' } }, 400, 'propylaia')), army(crafted({}, 1000, 'propylaia'))]) {
      const sw = settle(null, s, 0);
      const by = new Map<string, typeof sw.marks>();
      for (const m of sw.marks) by.set(m.post, [...(by.get(m.post) ?? []), m]);
      for (const [post, marks] of by) {
        for (let i = 0; i < marks.length; i++)
          for (let j = i + 1; j < marks.length; j++) {
            const [a, b] = [marks[i]!, marks[j]!];
            // Each mark keeps its own square of half a pitch: a one's is 1 wide at full size.
            const gap = Math.max(Math.abs(a.slot.x - b.slot.x), Math.abs(a.slot.y - b.slot.y));
            expect(gap, `${post}: ${a.caste}${a.tier} over ${b.caste}${b.tier}`).toBeGreaterThan(0.99 * Math.min(a.size, b.size));
          }
      }
    }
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
    // 12 workers of 20 bees (8 soldiers) fill the Heart, 1,0 and 1,-1 before the deposit; after it, some go to 0,3 by
    // 1,1 and 1,2, a cell a second: the first frame one is stepping onto 1,2.
    const halfway = frames(start, after, 6).find((f) => f.marks.some((m) => m.path[0] === '1,2' && m.cell === '1,1'))!;
    const crossing = halfway.marks.filter((m) => m.path[0] === '1,2');
    expect(crossing.length).toBeGreaterThan(0);
    const lost = game(20, { '1,1': held(), '0,3': held(8) });
    const run = frames(halfway, lost, 6);
    for (const m of run.at(-1)!.marks) expect(lost.map.cells[m.cell]!.side).toBe('hive');
    const gone = centre(axialOf('1,2'));
    for (const { id } of crossing) {
      const mark = run[0]!.marks.find((m) => m.id === id);
      if (!mark) continue;
      const p = markPoint(mark);
      const q = markPoint(halfway.marks.find((m) => m.id === id)!);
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
        const [a, b] = [markPoint(was), markPoint(m)];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(R * 0.5);
      }
  });
});

describe('a mark stands still at its post (ADR 0024: nothing idles)', () => {
  it('is drawn in the same place frame after frame while nothing changes', () => {
    let sw = settle(null, game(20), 0);
    const first = sw.marks.map((m) => markPoint(m));
    for (let t = 0.1; t < 30; t += 0.1) sw = settle(sw, game(20), t);
    expect(sw.marks.map((m) => markPoint(m))).toEqual(first);
  });
});
