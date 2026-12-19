// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { Grimoire, type Page } from './Grimoire';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HEART, HEKATE_LINES, initialState, type Action, type GameState, type HekateTable, type ShellId } from '../engine/engine';

/**
 * The App drawn once for `seed`, the Opening seen, and kept on the page: each
 * `act` applies actions through `acted` and draws the same App again, as a
 * tab does, so what the page has disclosed is kept between draws. `opening`
 * draws the Opening first and leaves it on the page, as a new game does;
 * `hekate` names Hekate's lines.
 */
function page(seed: GameState, { opening = false, hekate }: { opening?: boolean; hekate?: HekateTable } = {}) {
  const begun = advanceTo(seed, 0);
  const state = signal(opening ? begun : acted(begun, { type: 'seeOpening', at: 0 }));
  const selected = signal<string | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} hekate={hekate} />,
      root,
    );
  draw();
  return {
    root,
    selected,
    draw,
    state,
    act(...actions: Action[]) {
      state.value = acted(state.value, ...actions);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const nurseRows = (root: Element) => rowReads(root.querySelector('[aria-label="Bees"]')).filter((t) => /nurse/i.test(t ?? ''));
/** The `1st` and `2nd` tags, which rank the kept castes once there are two. */
const ranks = (root: Element) => [...root.querySelectorAll('[aria-label="Bees"] .tag')].map(text).filter((t) => /^\d/.test(t));
const champions = (root: Element) => root.querySelector('.mark-row.champions');
const buildUp = (root: Element) => root.querySelector('[aria-label="Build-up order"]');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a control appears when the thing it acts on exists, and stays (philosophy, Disclosure; #346)', () => {
  it('shows the nurses’ row and the kept castes’ ranks when a nursery stands, and keeps them where they are once it is taken down', () => {
    const p = page(initialState(5));
    expect(nurseRows(p.root)).toEqual([]);
    expect(ranks(p.root)).toEqual([]);
    p.act({ type: 'place', kind: 'nursery', cell: '0,1', at: 0 });
    expect(nurseRows(p.root)).toEqual(['Nurses · 0 · room 3 · hatched to all its room · offered a new bee first']);
    expect(ranks(p.root)).toEqual(['1st', '2nd']);
    p.act({ type: 'takeDown', cell: '0,1', at: 0 });
    expect(nurseRows(p.root)).toHaveLength(1);
    expect(ranks(p.root)).toEqual(['1st', '2nd']);
  });

  it('shows the champions’ line and the build-up order when an armoury stands, and keeps the champions’ line once it is taken down', () => {
    const p = page(initialState(5));
    expect(champions(p.root)).toBeNull();
    expect(buildUp(p.root)).toBeNull();
    p.act({ type: 'place', kind: 'armoury', cell: '0,1', at: 0 });
    expect(champions(p.root)?.getAttribute('aria-label')).toContain('Champions · 0 of 1');
    expect(buildUp(p.root)?.querySelector('.building-level')?.getAttribute('aria-label')).toContain('armoury · level 1 of 3');
    p.act({ type: 'takeDown', cell: '0,1', at: 0 });
    expect(champions(p.root)?.getAttribute('aria-label')).toContain('Champions · 0 of 0');
  });
});

/** Every word of wax the screen holds, the Inspector's on each cell included. */
function waxOnScreen(p: ReturnType<typeof page>, cells: readonly string[]): string[] {
  const found: string[] = [];
  // Tags read as spaces, so `point` and `chandlery` in neighbouring elements stay two words.
  const look = () => found.push(...(p.root.innerHTML.replace(/<[^>]+>/g, ' ').match(/\b(wax|husks?|alarm|walls?|chandlery)\b/gi) ?? []));
  look();
  for (const cell of cells) {
    p.selected.value = cell;
    p.draw();
    look();
  }
  return found;
}

describe('nothing of wax on Propylaia (philosophy, Disclosure; #346)', () => {
  const onShell = (shell: ShellId) => page(lastCell(shell));

  it('shows no wax section, alarm, walls, wax processing or chandlery on a grown hive on Propylaia', () => {
    const p = onShell('propylaia');
    expect(p.root.querySelector('[aria-label="Strength"]')).not.toBeNull();
    expect(waxOnScreen(p, [HEART, '1,0', '2,0'])).toEqual([]);
  });

  it('shows them on Lilith, the first shell whose heart sends husks', () => {
    const p = onShell('lilith');
    const words = waxOnScreen(p, []).map((w) => w.toLowerCase());
    expect(p.root.querySelector('[aria-label="Front"] .mark-row.walls')).not.toBeNull();
    expect(words).toEqual(expect.arrayContaining(['wax', 'alarm', 'chandlery']));
    expect(text(p.root.querySelector('[aria-label="Strength"]'))).toContain('Wax processing');
  });
});

const inspector = (root: Element) => root.querySelector('[aria-label="Inspector"]');

describe('nothing of ♄’s wax on Propylaia (philosophy, Disclosure; #346; review of #338)', () => {
  /** A grown hive on `shell` with ♄ at level 5, eight hours credited: hours play could reach, spread to keep the test fast. */
  const saturn = (shell: ShellId): GameState => {
    const s = lastCell(shell);
    return { ...s, planetTime: { ...s.planetTime, Saturn: 8 * 3600 } };
  };
  const grimoireBlessing = (state: GameState): string => {
    const root = document.createElement('div');
    document.body.append(root);
    render(<Grimoire state={state} section={signal<string | null>(null)} entry={signal<Page | null>('Blessing')} dispatch={() => {}} now={() => 0} />, root);
    return text(root.querySelector('[aria-label="Blessing"]'));
  };

  it('shows ♄’s Inspector and the Grimoire’s Blessing without wax on Propylaia', () => {
    const p = page(saturn('propylaia'));
    expect(p.root.querySelector('[aria-label="Planets"]')).not.toBeNull();
    expect(waxOnScreen(p, ['Saturn'])).toEqual([]);
    expect(text(inspector(p.root))).toMatch(/Saturn\s*level 5/);
    expect(grimoireBlessing(saturn('propylaia'))).not.toMatch(/wax/i);
  });

  it('shows ♄’s blessing as wax on Lilith, whose heart sends husks', () => {
    const p = page(saturn('lilith'));
    p.selected.value = 'Saturn';
    p.draw();
    expect(text(inspector(p.root))).toMatch(/Blessing\s*wax ×/);
    expect(grimoireBlessing(saturn('lilith'))).toContain('Wax (♄): each worker’s laying.');
  });
});

const hekate = (root: Element) => [...root.querySelectorAll('[aria-label="Hekate"] p')].map(text);
const LINES = { threshold: 'The gate is open.', buildings: 'Raise a building on a point.', nurses: 'A nursery keeps nurses.' };

describe('Hekate’s lines (ADR 0020; spec 06, Propylaia and Hekate; #346)', () => {
  it('ships with the table empty, so a new game shows none', () => {
    expect(HEKATE_LINES).toEqual({});
    const p = page(initialState(5), { opening: true });
    p.act({ type: 'seeOpening', at: 0 });
    expect(p.root.querySelector('[aria-label="Hekate"]')).toBeNull();
    expect(inspector(p.root)?.getAttribute('data-empty')).toBe('true');
  });

  it('shows each line once, in the Inspector’s blank strip, from when its thing is met until the next focus session begins', () => {
    const p = page(initialState(5), { opening: true, hekate: LINES });
    p.act({ type: 'seeOpening', at: 0 });
    // A new game's first screen: the threshold and the buildings section are met; strength has no line.
    expect(hekate(p.root)).toEqual(['The gate is open.', 'Raise a building on a point.']);
    expect(inspector(p.root)).toBeNull();
    // A cell selected takes the strip; the lines wait under it.
    p.selected.value = HEART;
    p.draw();
    expect(hekate(p.root)).toEqual([]);
    expect(inspector(p.root)).not.toBeNull();
    p.selected.value = null;
    p.draw();
    expect(hekate(p.root)).toHaveLength(2);
    // A focus session begins: they are heard, and never shown again.
    p.act({ type: 'beginFocus', habit: null, minutes: null, at: 0 });
    expect(hekate(p.root)).toEqual([]);
    p.act({ type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    expect(hekate(p.root)).toEqual([]);
    // A nursery stands: the nurses are met.
    p.act({ type: 'place', kind: 'nursery', cell: '0,1', at: 60_000 });
    expect(hekate(p.root)).toEqual(['A nursery keeps nurses.']);
  });

  it('shows no line for what was already there when the page opened on a save', () => {
    const p = page(acted(initialState(5), { type: 'place', kind: 'nursery', cell: '0,1', at: 0 }), { hekate: LINES });
    expect(hekate(p.root)).toEqual([]);
  });
});
