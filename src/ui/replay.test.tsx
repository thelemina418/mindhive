// @vitest-environment happy-dom
/** The session, and a whole hive, played back on the return report and on the swarm's sheet (#594). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { Reports } from './ReturnReport';
import { crowdedTicks, tickReads } from './SessionTicks';
import { CrossroadsPage } from './Crossroads';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, withSecond } from '../engine/ground.test-helper';
import { advanceTo, shellById, mapCells, type GameState } from '../engine/engine';

const MIN = 60_000;
/** Lets Preact run its effects, which wait for a frame or 35 ms. */
const settle = () => new Promise((r) => setTimeout(r, 60));

/** Lilith's last cell taken in a ten-minute session, its report owed. */
const ended = (s: GameState): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 10 * MIN), { type: 'endFocus', at: 10 * MIN });
};

let frames = new Map<number, (now: number) => void>();
let [clock, asked] = [0, 0];
/** Draws `ms` of frames, 50 ms apart. */
async function draw(ms: number) {
  for (let n = 0; n < ms; n += 50) {
    clock += 50;
    const due = [...frames.values()];
    frames.clear();
    for (const f of due) f(clock);
    // Preact's own effects wait a turn after a frame.
    await new Promise((r) => setTimeout(r));
  }
  await settle();
}

beforeEach(() => {
  frames = new Map();
  clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => (frames.set(++asked, f), asked));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
});
afterEach(async () => {
  // Taken down, and Preact's last turns let pass, before the frames are given back: both cancel frames they asked for (#673).
  for (const root of document.body.children) render(null, root);
  await settle();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function report(s: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  render(<Reports state={s} dispatch={() => {}} now={() => 10 * MIN} />, root);
  await settle();
  return root;
}
const map = (root: Element) => root.querySelector<HTMLElement>('.replay')!;
const held = (root: Element) => map(root).querySelectorAll('path[data-held]').length;
const press = async (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await settle();
};

describe('the session played back on the return report', () => {
  it('draws the shell’s cells, plays to its end, and plays again when pressed', async () => {
    const root = await report(ended(lastCell()));
    expect(map(root).querySelectorAll('path[transform]')).toHaveLength(mapCells(shellById('lilith')).length);
    const start = held(root);
    expect(map(root).hasAttribute('data-ended')).toBe(false);
    await draw(2300);
    expect(held(root)).toBeGreaterThan(start);
    expect(map(root).hasAttribute('data-ended')).toBe(true);
    expect(root.querySelector<HTMLElement>('.report-run')!.style.getPropertyValue('--share')).toBe('1.0000');
    await press(map(root));
    // The effect that sets it back runs when Preact has a turn for it, late on a busy machine (#673).
    await vi.waitFor(() => expect(held(root)).toBe(start));
    expect(map(root).hasAttribute('data-ended')).toBe(false);
  });

  it('goes on to the other hive’s shell where it took over (#602)', async () => {
    const root = await report(ended(withSecond(lastCell(), 'gamaliel')));
    expect(map(root).dataset.shell).toBe('lilith');
    await draw(2300);
    expect(map(root).dataset.shell).toBe('gamaliel');
  });

  it('shows the ground as it was at the mark pointed at, its cell ringed', async () => {
    const root = await report(ended(lastCell()));
    await draw(2300);
    await press(root.querySelector('.tick')!);
    await draw(100);
    expect(map(root).querySelectorAll('path[data-ringed]')).toHaveLength(1);
  });

  it('stands at its end with reduced motion, until pressed', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const root = await report(ended(lastCell()));
    expect(map(root).hasAttribute('data-ended')).toBe(true);
    await press(map(root));
    await draw(100);
    expect(map(root).hasAttribute('data-ended')).toBe(false);
  });
});

describe('a whole hive played back', () => {
  it('has one mark for all that went one way in a place on the line, saying how many and when the last did', () => {
    const won = (at: number, cell: string) => ({ at, won: true, cell });
    const ticks = crowdedTicks([won(1, 'a'), { at: 2, won: false, cell: 'a' }, won(3, 'b'), won(6400, 'c')], 6400);
    expect(ticks.map((t) => [t.won, t.cell, t.n])).toEqual([[true, 'b', 2], [false, 'a', 1], [true, 'c', 1]]);
    expect(ticks.map(tickReads)).toEqual(['Gained 2 · 0:03', 'Lost 1 · 0:02', 'Gained 1 · 1h 47m']);
    // However many change hands, no more marks than the line has places for.
    expect(crowdedTicks(Array.from({ length: 900 }, (_, i) => won(i, `${i}`)), 900)).toHaveLength(32);
  });

  it('is a choice on the report of a session in which the shell fell', async () => {
    const root = await report(ended(lastCell()));
    const [session, whole] = root.querySelectorAll('.replay-choice button');
    expect([session!.textContent, whole!.textContent]).toEqual(['This session', 'Whole hive']);
    await press(whole!);
    expect(map(root).getAttribute('aria-label')).toBe('Play the hive again');
    expect(root.querySelectorAll('.report-run .fall')).toHaveLength(1);
    expect(root.querySelectorAll('.report-run .tick[data-tick=won]').length).toBeGreaterThan(0);
  });

  it('is on the sheet that confirms a swarm', async () => {
    let s = acted(ended(lastCell()), { type: 'dismiss', at: 10 * MIN });
    const root = document.createElement('div');
    document.body.append(root);
    render(<CrossroadsPage state={s} dispatch={(a) => (s = acted(s, a))} now={() => 10 * MIN} onHero={() => {}} />, root);
    await press(root.querySelector('.foot-row .swarm')!);
    expect(map(root.querySelector('.swarm-sheet')!).dataset.shell).toBe('lilith');
  });
});
