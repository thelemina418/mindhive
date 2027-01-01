// @vitest-environment happy-dom
/**
 * The map shows what is happening (ADR 0025; #385): soldiers stand at the
 * edge, a mark moves as its bees' work lands, a level is seen building, a
 * cell that changes side turns to its new ground, and each drops a tick on
 * the session's line. Each cell's accessible name still says what its marks
 * show.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { advanceTo, cellWork, heartOf, shellOf, strikes, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { army, crafted, trained } from '../engine/ground.test-helper';
import { edgeTo, flourish } from './flourish';
import { NAMED_MS } from './happenings';
import { LevelMark } from './mapArt';
import { FlourishMark } from './MapFlourish';
import { Named, SessionLine } from './SessionLine';

// Propylaia with 60 bees: soldiers strike 1,1 across both its edges, from 0,1 and 1,0 (#341).
const striking = acted(army(crafted({}, 60, 'propylaia')), { type: 'seeOpening', at: 0 });
const focusing = advanceTo(acted(trained(striking, { builders: 2 }), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 }), 0);
const struck = Object.keys(strikes(striking))[0]!;

function draw(initial: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const state = signal(initial);
  const clock = { at: 0 };
  render(<App state={state} dispatch={() => {}} now={() => clock.at} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  return { root, state, clock };
}

/** Sets the hive screen's state at wall time `at` (ms), and waits for the frame. */
async function show({ state, clock }: { state: Signal<GameState>; clock: { at: number } }, next: GameState, at: number) {
  clock.at = at;
  state.value = next;
  await Promise.resolve();
}

/** `s` with the cells given set by hand: ground changing hands, which no test's time plays. */
function withCells(s: GameState, cells: Record<string, Partial<Cell>>): GameState {
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all } };
}

const label = (root: Element, key: string) => root.querySelector(`svg.map [data-cell="${key}"]`)!.getAttribute('aria-label')!;
const css = (name: string) => readFileSync(join(__dirname, name), 'utf8');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('soldiers at the edge, on the map', () => {
  it('draws each line’s marks with the cell they strike at, and says in the cell’s name how many strike across how many edges', () => {
    const { root } = draw(striking);
    const lined = [...root.querySelectorAll('svg.map .bee.soldier[data-strikes]')];
    expect(lined.length).toBeGreaterThan(0);
    expect(new Set(lined.map((b) => b.getAttribute('data-strikes')))).toContain(struck);
    expect(label(root, '1,0')).toMatch(/\d+ soldiers striking across \d edges?/);
    expect(label(root, struck)).toContain('soldiers striking');
  });
});

describe('the bees at work move in a slow wave (ADR 0026)', () => {
  it('is still in tending, and waves a line’s marks across their edge while the hive plays, each from its own place in the wave', async () => {
    const screen = draw(striking);
    expect(screen.root.querySelector('svg.map .bee[data-motion]')).toBeNull();
    // Tending: the hive is frozen, and nothing moves however long the screen is open.
    await show(screen, advanceTo(advanceTo(striking, 0), 5000), 5000);
    expect(screen.root.querySelector('svg.map .bee[data-motion]')).toBeNull();
    const playing = draw(focusing);
    await show(playing, advanceTo(focusing, 1000), 1000);
    const line = () => [...playing.root.querySelectorAll(`svg.map .bee.soldier[data-strikes="${struck}"]`)] as SVGElement[];
    await vi.waitFor(() => expect(line().length).toBeGreaterThan(0));
    for (const b of line()) {
      expect(b.getAttribute('data-motion')).toBe('lean');
      // The way it leans is the way it faces: across its edge.
      expect(b.style.getPropertyValue('--wx')).not.toBe('');
    }
    // A line ripples: its marks do not all stand at one place in the wave.
    if (line().length > 1) expect(new Set(line().map((b) => b.style.getPropertyValue('--ph'))).size).toBeGreaterThan(1);
    // And it stays the same wave from step to step: nothing restarts on the tick.
    const before = line().map((b) => b.style.getPropertyValue('--ph'));
    await show(playing, advanceTo(focusing, 2000), 2000);
    expect(line().map((b) => b.style.getPropertyValue('--ph'))).toEqual(before);
  });

  it('gives a bee a few pixels wide its wave in whole pixels', () => {
    const motion = css('map-motion.css');
    for (const name of ['lean', 'bob', 'lift']) expect(motion).toMatch(new RegExp(`@keyframes ${name}-dots \\{[^@]*var\\(--dot`));
  });

  it('keeps each mark’s place among the others in the page, and in its wave, as bees set off and arrive', async () => {
    const screen = draw(focusing);
    const ids = () => [...screen.root.querySelectorAll('svg.map .bee')].map((b) => Number(b.getAttribute('data-mark')));
    for (let t = 1000; t <= 6000; t += 1000) {
      const waves = new Map([...screen.root.querySelectorAll<SVGElement>('svg.map .bee[data-motion]')].map((b) => [`${b.dataset.mark}|${b.dataset.post}|${b.dataset.motion}|${b.dataset.strikes}`, b.style.getPropertyValue('--ph')]));
      await show(screen, advanceTo(focusing, t), t);
      expect(ids()).toEqual([...ids()].sort((a, b) => a - b));
      for (const b of screen.root.querySelectorAll<SVGElement>('svg.map .bee[data-motion]')) {
        const was = waves.get(`${b.dataset.mark}|${b.dataset.post}|${b.dataset.motion}|${b.dataset.strikes}`);
        if (was !== undefined) expect(b.style.getPropertyValue('--ph')).toBe(was);
      }
    }
  });

  it('plays each wave continuously and eased both ways, only on a mark at work, holds it in a pause, and none under reduced motion', () => {
    const motion = css('map-motion.css');
    const welcome = motion.slice(motion.indexOf('@media (prefers-reduced-motion: no-preference) {'), motion.indexOf('@keyframes lean'));
    for (const name of ['lean', 'bob', 'swell']) expect(welcome).toMatch(new RegExp(`\\[data-motion='${name}'\\][^{]*\\{\\s*animation: ${name} [^;]*infinite alternate`));
    expect(welcome).toContain('animation-play-state: paused');
    // Every loop on the map is a bee at work, given only where motion is welcome.
    expect(motion.replace(welcome, '').replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/data-motion|infinite/);
    // And a cell's change of side is an instant swap under reduced motion.
    expect(motion.slice(motion.indexOf('@media (prefers-reduced-motion: reduce)'))).toContain('.map .fl');
  });
});

describe('a level is seen building (ADR 0025)', () => {
  it('draws the level being built as a ring after those built, filled as far as its work has landed', () => {
    const root = document.createElement('div');
    render(
      <svg>
        <LevelMark level={2} next={0.25} />
      </svg>,
      root,
    );
    expect(root.querySelectorAll('circle.pip')).toHaveLength(2);
    const next = root.querySelector('.pip-next')!;
    expect(next.getAttribute('data-next')).toBe('0.25');
    expect(next.querySelector('circle')).not.toBeNull();
    // A quarter filled: the wedge ends a quarter of the way round, at the ring's right.
    expect(next.querySelector('path')!.getAttribute('d')).toMatch(/A0\.56 0\.56 0 0 1 0\.56 -?0\.00Z$/);
    render(
      <svg>
        <LevelMark level={1} next={0} />
      </svg>,
      root,
    );
    expect(root.querySelector('.pip-next path')).toBeNull();
  });

  it('shows it on a cell with work done toward its next level, and says so in the cell’s name', () => {
    const need = cellWork(1);
    const s: GameState = { ...striking, levels: { '1,0': { level: 1, work: need * 0.4 } } };
    const { root } = draw(s);
    const cell = root.querySelector('svg.map [data-cell="1,0"]')!;
    expect(cell.querySelectorAll('circle.pip')).toHaveLength(1);
    expect(Number(cell.querySelector('circle.pip')!.getAttribute('r'))).toBeGreaterThan(0.45);
    expect(cell.querySelector('.pip-next')!.getAttribute('data-next')).toBe('0.40');
    expect(label(root, '1,0')).toContain('level 1 · next level 40% built');
    // A cell no one builds draws none.
    expect(root.querySelector('svg.map [data-cell="0,1"] .pip-next')).toBeNull();
  });
});

describe('won and lost (ADR 0025)', () => {
  it('turns a taken cell honey from the striking edge across with one ring out, and drains a lost cell from the side the shell’s husk came with none', () => {
    const first = flourish(null, focusing, 0);
    const took = flourish(first, withCells(focusing, { [struck]: { side: 'hive', hold: D(100) } }), 10);
    const taken = took.running[0]!;
    expect(taken.kind).toBe('taken');
    // 0,1 and 1,0 are at the same level: the strike fills 0,1's edge first, by key.
    expect(taken.edge).toBe(edgeTo(struck, '0,1'));
    const lost = flourish(took, focusing, 20).running.find((f) => f.kind === 'retaken')!;
    const heart = heartOf(shellOf(focusing));
    expect(lost.edge).toBeGreaterThanOrEqual(0);
    expect(heart).not.toBe(struck);
    const root = document.createElement('div');
    render(
      <svg>
        <FlourishMark f={taken} at="translate(0 0)" sigil={[]} was="rgb(1, 2, 3)" />
        <FlourishMark f={lost} at="translate(0 0)" sigil={[]} was="rgb(4, 5, 6)" />
      </svg>,
      root,
    );
    const [won, drained] = [root.querySelector('[data-flourish="taken"]')!, root.querySelector('[data-flourish="retaken"]')!];
    expect(won.querySelector('.fl-wipe')).not.toBeNull();
    expect(won.querySelectorAll('.fl-out')).toHaveLength(1);
    expect(won.querySelector('.fl-wipe')!.parentElement!.getAttribute('transform')).toBe(`rotate(${taken.edge * 60})`);
    expect(drained.querySelector('.fl-wipe')).not.toBeNull();
    expect(drained.querySelector('.fl-out')).toBeNull();
  });

  it('drops a tick on the session’s line for each, above it for won and below for lost, a different shape each, and counts them aloud', () => {
    const root = document.createElement('div');
    // A session 750 s in, from a start kept at the step it began: two cells won at 300 s and 600 s, one lost at 750 s, as the save keeps them.
    const from = focusing.session.from!;
    const p = from.played;
    const hive = { ...focusing.hive, played: p + 750, cellsTaken: from.cellsTaken + 2, cellsLost: from.cellsLost + 1, changes: [{ step: p + 300, won: true }, { step: p + 600, won: true }, { step: p + 750, won: false }] };
    render(<SessionLine state={{ ...focusing, hive, session: { ...focusing.session, trusted: 750 } }} />, root);
    const ticks = [...root.querySelectorAll<HTMLElement>('.session-line .rule .tick')];
    expect(ticks.map((t) => [t.getAttribute('data-tick'), t.style.getPropertyValue('--at')])).toEqual([
      ['won', '0.2000'],
      ['won', '0.4000'],
      ['lost', '0.5000'],
    ]);
    expect(ticks[0]!.querySelector('rect')).not.toBeNull();
    expect(ticks[2]!.querySelector('path')).not.toBeNull();
    expect(root.querySelector('.session-line [role="progressbar"]')!.getAttribute('aria-valuetext')).toBe('50% · 25 min · 2 cells won · 1 cell lost');
    // Under the line, the counts stand beside the marks the ticks are drawn with: the ticks' legend.
    const changes = [...root.querySelectorAll('.session-line .changes .change')];
    expect(changes.map((c) => [c.getAttribute('data-change'), c.textContent])).toEqual([
      ['won', '2 gained'],
      ['lost', '1 lost'],
    ]);
    const sheet = css('session-view.css');
    expect(sheet).toMatch(/\.tick\[data-tick='won'\] \.change-mark \{\s*bottom: 50%/);
    expect(sheet).toMatch(/\.tick\[data-tick='lost'\] \.change-mark \{\s*top: 50%/);
  });

  it('ticks the line on the hive screen as a cell changes hands, and names a deposit taken beside the Inspector for about four seconds, politely', async () => {
    const screen = draw(focusing);
    const named = () => screen.root.querySelector('.map-foot .named')!;
    expect(named().getAttribute('role')).toBe('status');
    expect(named().getAttribute('aria-live')).toBe('polite');
    expect(named().textContent).toBe('');
    expect(screen.root.querySelector('.session-line .tick')).toBeNull();
    // 1,1 made a deposit by hand, then taken.
    const played = advanceTo(focusing, 1000);
    // As play would record it: the cell won at the step just played.
    const taken = withCells({ ...played, hive: { ...played.hive, changes: [...played.hive.changes, { step: played.hive.played, won: true }] } }, { [struck]: { side: 'hive', hold: D(100), yield: 8 } });
    await show(screen, taken, 1000);
    await vi.waitFor(() => expect(named().textContent).toBe('Took a deposit ×8'));
    expect(screen.root.querySelectorAll('.session-line .tick[data-tick="won"]')).toHaveLength(1);
    // Never in the Inspector, nor a dialog.
    expect(named().closest('.inspector')).toBeNull();
    expect(screen.root.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]')).toBeNull();
    await show(screen, { ...taken, clock: taken.clock! + 1 }, 1000 + NAMED_MS);
    await vi.waitFor(() => expect(named().textContent).toBe(''));
    expect(screen.root.querySelectorAll('.session-line .tick[data-tick="won"]')).toHaveLength(1);
  });

  it('names a change with its side’s mark, and nothing when there is none', () => {
    const root = document.createElement('div');
    render(<Named state={focusing} named={{ id: 1, won: false, text: 'Lost a Malphas', since: 0 }} />, root);
    expect(root.querySelector('.named')!.getAttribute('data-named')).toBe('lost');
    expect(root.querySelector('.named .change-mark')!.getAttribute('data-change')).toBe('lost');
    expect(root.querySelector('.named')!.textContent).toBe('Lost a Malphas');
    render(<Named state={focusing} named={null} />, root);
    expect(root.querySelector('.named')!.childNodes).toHaveLength(0);
  });
});
