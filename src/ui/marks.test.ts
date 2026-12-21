/**
 * The bees on the map (spec 02, Drawing it, Bees): each post's bees counted
 * out in tiered marks per caste, each mark keeping its identity and travelling
 * over held ground when its post changes.
 */
import { describe, expect, it } from 'vitest';
import { axialOf, championPostNow, HEART, initialState, neighbours, strikePlanOf, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { broodOf, crafted, LILITH } from '../engine/ground.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { aims, counts, FLOOR, markPoint, NO_BEES, settle, stack, type Caste, type Swarm } from './marks';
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
    const wants = stack('1,0', { ...NO_BEES, worker: 67 }, false);
    expect(wants.map((w) => w.tier)).toEqual([50, 10, 5, 1, 1]);
    expect(wants[0]!.size).toBeGreaterThanOrEqual(FLOOR);
  });

  it('leaves out the small change before drawing a line’s soldiers small: they keep about one size however many share the edge (#418)', () => {
    for (const n of [9, 28, 75, 140, 190]) {
      const line = { to: '2,0', dir: { x: 1, y: 0 }, soldiers: n, champions: 0 };
      const wants = stack('1,0', { ...NO_BEES, soldier: n }, false, { lines: new Map([['1,0', [line]]]), harry: new Map() });
      for (const w of wants) expect(w.size, `${n} soldiers`).toBeGreaterThanOrEqual(FLOOR);
    }
  });

  it('leaves the small change out of a stack its cell cannot draw at half size: beside the Heart, 248 waiting workers are two hundreds', () => {
    // 400 bees at a 35% share, pastUse: round(0.35 × 400) = 140 soldiers, 260 workers. Four held cells of room 4
    // post 16 of them, so 244 wait at the Heart, beside the Heart's own posted 4.
    const s = acted(game(400), { type: 'setCastes', soldiers: 35, at: 0 }, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const sw = settle(null, s, 0);
    const workers = sw.marks.filter((m) => m.post === HEART && m.caste === 'worker');
    expect(workers.map((m) => m.tier)).toEqual([100, 100]);
  });

  it('draws a crowded stack smaller, every mark by the same amount, and none over another', () => {
    // A front cell late in an attempt: soldiers, champions and workers share it.
    const wants = stack('1,0', { ...NO_BEES, soldier: 28, champion: 5, worker: 9 }, false);
    const size = wants[0]!.size;
    expect(size).toBeLessThan(1);
    expect(size).toBeGreaterThanOrEqual(FLOOR);
    expect(new Set(wants.map((w) => w.size)).size).toBe(1);
    // Each mark's reach at full size: a one's, a ten's or a star's, a hundred's ring.
    const reach = (w: (typeof wants)[number]) => (w.tier === 100 ? 2.3 : w.tier === 10 || w.caste === 'champion' ? 1.5 : 0.9) * w.size;
    for (const a of wants) for (const b of wants) if (a !== b) expect(Math.hypot(a.slot.x - b.slot.x, a.slot.y - b.slot.y)).toBeGreaterThanOrEqual(reach(a) + reach(b) - 0.25 * size);
    // The castes that fight stand above the rest when two bands fit larger than one row.
    expect(stack('1,0', { ...NO_BEES, worker: 3 }, false)[0]!.size).toBe(1);
  });

  it('stands a cell’s bees beside a site or the beeline’s pennant as beside a building', () => {
    const s = initialState(3, 'lilith');
    const post = [...counts(s)].find(([k, c]) => k !== HEART && c.worker + c.builder + c.soldier > 0)![0];
    const plain = settle(null, s, 0).marks.filter((m) => m.post === post);
    const sited = settle(null, { ...s, sites: { [post]: 'armoury' } }, 0).marks.filter((m) => m.post === post);
    expect(Math.min(...plain.map((m) => m.slot.x))).toBeLessThan(2.6);
    for (const m of sited) expect(m.slot.x).toBeGreaterThan(2.6);
    for (const m of settle(null, { ...s, orders: { ...s.orders, beeline: { cells: [post], was: 'wide' } } }, 0).marks.filter((m) => m.post === post)) expect(m.slot.x).toBeGreaterThan(2.6);
  });

  it('stacks three to a row, like dice pips, inside its cell', () => {
    const wants = stack('0,0', { ...NO_BEES, worker: 4 }, false);
    expect(wants).toHaveLength(4);
    const rows = new Set(wants.map((w) => w.slot.y.toFixed(2)));
    expect(rows.size).toBe(2);
    for (const w of stack('0,0', { ...NO_BEES, worker: 999, builder: 999, soldier: 999, nurse: 999 }, false)) expect(Math.hypot(w.slot.x, w.slot.y)).toBeLessThan(R * 0.8);
  });

  it('stands beside the mark in the middle of a cell that has one (a building, the Heart): to its right, two to a row, clear of the mark', () => {
    const beside = stack('0,0', { ...NO_BEES, soldier: 4, builder: 2 }, true);
    expect(beside).toHaveLength(6);
    for (const w of beside) expect(w.slot.x).toBeGreaterThan(2.6);
    // Two to a row, and one caste under another.
    expect(new Set(beside.map((w) => w.slot.y.toFixed(2))).size).toBe(3);
    for (const w of stack('0,0', { ...NO_BEES, worker: 999, soldier: 999 }, true)) expect(Math.hypot(w.slot.x, w.slot.y)).toBeLessThan(R * 0.8);
  });

  it('counts the builders where they build, and the champions as one star where the aim points', () => {
    // A new game keeps 2 builders of its 12 bees; they build up the cells beside the Heart.
    const s = initialState(3, 'lilith');
    const builders = [...counts(s).values()].reduce((n, c) => n + c.builder, 0);
    expect(builders).toBe(2);
    expect(settle(null, s, 0).marks.filter((m) => m.caste === 'builder')).toHaveLength(2);
    // Twelve champions by hand (no play trains so many): one star with 12 beside it, never a ten (#418).
    const led = { ...s, hive: { ...s.hive, champions: 12, ...{ brood: 40 } } };
    const stars = settle(null, led, 0).marks.filter((m) => m.caste === 'champion');
    expect(stars.map((m) => [m.tier, m.count])).toEqual([[1, 12]]);
  });
});

describe('soldiers stand at the edge they strike across (ADR 0025)', () => {
  const APOTHEM = (R * Math.sqrt(3)) / 2;
  // Propylaia with 60 bees: 24 soldiers, and 1,1 struck across both its edges, from 0,1 and 1,0 (#341).
  const striking = crafted({}, 60, 'propylaia');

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
    // 120 bees on Lilith’s cold front can strike nothing; on Propylaia a cell beside two of her cells strikes both.
    const s = crafted({ '1,1': { side: 'hive' } }, 120, 'propylaia');
    const two = [...aims(s).lines].find(([, lines]) => lines.length > 1);
    expect(two).toBeDefined();
    const [post, lines] = two!;
    const sw = settle(null, s, 0);
    for (const line of lines) expect(sw.marks.filter((m) => m.post === post && m.edge === line.to).reduce((n, m) => n + m.tier, 0)).toBe(line.soldiers);
    expect(new Set(sw.marks.filter((m) => m.post === post && m.edge !== null).map((m) => m.turn)).size).toBe(lines.length);
  });

  it('keeps soldiers with nothing to strike in the cell’s middle, and every other caste with them', () => {
    // No edge struck: all seven keep the middle.
    for (const w of stack('1,0', { ...NO_BEES, soldier: 7, worker: 5 }, false)) expect(w.edge).toBeNull();
    // Four of seven at an edge to the east: the other three keep the middle, level.
    const east = { lines: new Map([['1,0', [{ to: '2,0', dir: { x: 1, y: 0 }, soldiers: 4, champions: 0 }]]]), harry: new Map() };
    const wants = stack('1,0', { ...NO_BEES, soldier: 7, worker: 5 }, false, east).filter((w) => w.caste === 'soldier');
    expect(wants.filter((w) => w.edge === '2,0')).toHaveLength(4);
    const waiting = wants.filter((w) => w.edge === null);
    expect(waiting).toHaveLength(3);
    for (const w of waiting) expect(w.slot.x).toBeLessThan(APOTHEM - 2);
    // And where soldiers do strike, the workers, builders and nurses stand behind every line.
    const busy = settle(null, { ...striking, hive: { ...striking.hive, builders: 2 } }, 0);
    const lines = aims(striking).lines;
    for (const m of busy.marks.filter((m) => m.caste !== 'soldier' && m.caste !== 'champion')) {
      expect(m.edge).toBeNull();
      for (const line of lines.get(m.post) ?? []) expect(m.slot.x * line.dir.x + m.slot.y * line.dir.y).toBeLessThan(APOTHEM - 2);
    }
  });

  it('stands the champions in the line of the edge they add to, toward the cell the aim points at', () => {
    const s: GameState = { ...striking, hive: { ...striking.hive, champions: 2 }, buildings: { '0,1': 'armoury' } };
    const post = championPostNow(s)!;
    const lead = strikePlanOf(s).lead!;
    const stars = settle(null, s, 0).marks.filter((m) => m.caste === 'champion');
    expect(stars.map((m) => m.count)).toEqual([2]);
    for (const m of stars) {
      expect(m.post).toBe(post);
      expect(m.edge).toBe(lead);
    }
  });

  it('never lays one mark of a cell over another, lines and middle together', () => {
    for (const s of [striking, crafted({ '1,1': { side: 'hive' } }, 400, 'propylaia'), crafted({}, 1000, 'propylaia')]) {
      const sw = settle(null, s, 0);
      const by = new Map<string, typeof sw.marks>();
      for (const m of sw.marks) by.set(m.post, [...(by.get(m.post) ?? []), m]);
      for (const [post, marks] of by) {
        for (let i = 0; i < marks.length; i++)
          for (let j = i + 1; j < marks.length; j++) {
            const [a, b] = [marks[i]!, marks[j]!];
            if (a.caste === 'harrier' || b.caste === 'harrier') continue;
            // Each mark keeps its own square of half a pitch: a one's is 1 wide at full size.
            const gap = Math.max(Math.abs(a.slot.x - b.slot.x), Math.abs(a.slot.y - b.slot.y));
            expect(gap, `${post}: ${a.caste}${a.tier} over ${b.caste}${b.tier}`).toBeGreaterThan(0.99 * Math.min(a.size, b.size));
          }
      }
    }
  });
});

describe('soldiers that harry (DESIGN.md, the map)', () => {
  it('stands the soldiers that harry across the edge they harry over, on her side of it, apart from the post’s stack', () => {
    // 100 bees with soldiers past what the front can use: those past its room harry the cell the aim points at.
    const s = acted(game(100), { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const sw = settle(null, s, 0);
    const harriers = sw.marks.filter((m) => m.caste === 'harrier');
    expect(harriers.length).toBeGreaterThan(0);
    const aim = aims(s).harry.get(harriers[0]!.post)!;
    for (const m of harriers) {
      // Past the edge: farther from the post's centre than the edge is.
      expect(m.slot.x * aim.x + m.slot.y * aim.y).toBeGreaterThan((R * Math.sqrt(3)) / 2);
      expect(m.turn).toBe(Math.round((Math.atan2(aim.y, aim.x) * 180) / Math.PI));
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
