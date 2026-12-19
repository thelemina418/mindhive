// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { ENTRIES, MAP_PLATE, type Page } from './Grimoire';
import { Marks } from './GrimoireMarks';
import { OPENING } from './Opening';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, CONCEPTS, grimoireEntries, initialState, type Action, type GameState } from '../engine/engine';

/** Draws the App for a live state and dispatch into a fresh container, on the Grimoire's view when asked. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now = () => 0, view = signal<View>('hive')) {
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(
      <App
        state={state}
        dispatch={dispatch}
        now={now}
        view={view}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  redraw();
  return { root, redraw, view };
}

const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
/** Whether the Grimoire's view button carries the unseen dot. */
const dotted = (root: Element) => buttonNamed(root, 'Grimoire')?.hasAttribute('data-unseen');
/** The entries listed, by title. */
const titles = (root: Element) => [...root.querySelectorAll('.grimoire-list button')].map((b) => b.textContent?.trim());

/** The pages the Grimoire lists for `state`: the map's plate and each entry that has appeared. */
const listedPages = (state: GameState): Page[] => [MAP_PLATE, ...grimoireEntries(state).map((e) => e.concept)];

/** A new game (seed 5), the Opening seen, with its first session (a minute untimed, on no habit) ended and its report closed. */
const afterFirstSession = () => {
  const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Grimoire (spec 03, Grimoire)', () => {
  it('appears with the Almanac, after the first session', () => {
    const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
    expect(buttonNamed(draw(signal(begun), () => {}).root, 'Grimoire')).toBeUndefined();
    const { root } = draw(signal(afterFirstSession()), () => {});
    expect(buttonNamed(root, 'Almanac')).toBeDefined();
    expect(buttonNamed(root, 'Grimoire')).toBeDefined();
  });

  it('lists the Opening first, then the map’s plate, then each entry that has appeared, in order', async () => {
    const { root, redraw } = draw(signal(afterFirstSession()), () => {});
    await click(buttonNamed(root, 'Grimoire'));
    redraw();
    // The allowance's point is free from the start, and the 160 honey a new game starts with covers a strength level (88, #343), so the buildings' and strength's entries have appeared too.
    expect(titles(root)).toEqual(['The Opening', 'The map', 'Heart', 'Cell', 'Warmth', 'Bee', 'Caste', 'Order', 'Aim', 'Front', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Allowance', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Shell', 'Elite', 'Propylaia', 'Focus session']);
    // The index's groups, each under its caption: only those with an entry, so none leaves a gap.
    expect([...root.querySelectorAll('.grimoire-group')].map((g) => g.getAttribute('aria-label'))).toEqual([null, 'The hive', 'Buildings', 'Strength', 'Shells', 'Focus']);
    expect([...root.querySelectorAll('.grimoire-group h3')].map((h) => h.textContent)).toEqual(['The hive', 'Buildings', 'Strength', 'Shells', 'Focus']);
  });

  it('marks unread entries and the view with one quiet dot, cleared as each is read, across a reload', async () => {
    const b = browser(afterFirstSession());
    const tab = b.open();
    const first = draw(tab.state, tab.dispatch, b.now);
    expect(dotted(first.root)).toBe(true);
    await click(buttonNamed(first.root, 'Grimoire'));
    first.redraw();
    // The Opening was read before the first screen, and the map's plate is a key, never marked.
    expect(first.root.querySelectorAll('.grimoire-list button[data-unseen]').length).toBe(titles(first.root).length - 2);
    await click(buttonNamed(first.root, 'Heart'));
    first.redraw();
    expect(first.root.querySelector('.grimoire-entry h3')?.textContent).toBe('Heart');
    expect(buttonNamed(first.root, 'Heart')?.hasAttribute('data-unseen')).toBe(false);
    expect(dotted(first.root)).toBe(true);

    // A reload keeps what was read, and the dot for what was not.
    tab.page.pagehide();
    const again = b.open();
    const second = draw(again.state, again.dispatch, b.now, signal<View>('grimoire'));
    expect(dotted(second.root)).toBe(true);
    expect(buttonNamed(second.root, 'Heart')?.hasAttribute('data-unseen')).toBe(false);
    for (const title of ['Cell', 'Warmth', 'Bee', 'Caste', 'Order', 'Aim', 'Front', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Allowance', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Shell', 'Elite', 'Propylaia', 'Focus session']) {
      await click(buttonNamed(second.root, title));
      second.redraw();
    }
    expect(dotted(second.root)).toBe(false);
    again.page.pagehide();
    expect(dotted(draw(b.open().state, () => {}).root)).toBe(false);
  });
});

describe('the Grimoire’s words', () => {
  const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));

  it('gives every concept an entry of at most 80 words', () => {
    for (const concept of CONCEPTS) {
      const { title, body } = ENTRIES[concept];
      expect(title.length, concept).toBeGreaterThan(0);
      expect(words(body.join(' ')).length, concept).toBeLessThanOrEqual(80);
    }
  });

  it('gives the Opening its own words, and Propylaia and Lilith one line each', () => {
    expect(ENTRIES.Opening.body).toEqual(OPENING.map((lines) => lines.join(' ')));
    expect(ENTRIES.Propylaia.body).toEqual(['Averse to no sphere']);
    expect(ENTRIES.Lilith.body).toEqual(['Averse to Malkuth']);
  });

  it('gives strength one price curve and each kind the 5% a level adds to its rate (TUNING.strength, #343)', () => {
    expect(ENTRIES.Strength.body.join(' ')).toContain('Each level of a kind adds 5% of its base effect, and each costs more than the last: 50 honey for a kind’s first on Propylaia, 88 on Lilith, each next ×1.5 the one before.');
    expect(ENTRIES.Foragers.body.join(' ')).toContain('Each level adds 5% to the honey every worker makes');
    expect(ENTRIES.Craft.body.join(' ')).toContain('Each level adds 5% to every builder’s work');
    expect(ENTRIES.Brood.body.join(' ')).toContain('Each level adds 5% to the hatching');
    expect(ENTRIES.Stingers.body.join(' ')).toContain('Each level adds 5% to every soldier’s strike');
  });
});

describe('the map’s marks in the Grimoire (ADR 0024; #371)', () => {
  /** Lilith's attempt after Propylaia's fall, with nurses, a champion, a held deposit, the rally marker set and soldiers that have harried: every page the first two shells can list. */
  const everything = (): GameState => {
    const s = advanceTo(initialState(5, 'lilith'), 0);
    const met: GameState = {
      ...s,
      ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: [], credited: 0 }] },
      planetTime: { Venus: 5400 },
      buildings: { ...s.buildings, '0,1': 'nursery', '1,0': 'armoury' },
      grimoire: { seen: [], flagged: ['Deposit', 'Rally marker', 'Harry'] },
    };
    return met;
  };

  /** Each listed page's marks, drawn as the page draws them. */
  const drawn = (state: GameState) =>
    listedPages(state).map((page) => {
      const el = document.createElement('div');
      render(<Marks page={page} state={state} />, el);
      return { page, el };
    });

  /** Each mark of `DESIGN.md`'s table, by what the map's function draws for it, and the one page it is explained on. The two grounds are every figure's backdrop: they are named on the map's plate (below). */
  const MARKS: readonly (readonly [string, string, string])[] = [
    ['the Heart', '.heart', 'Heart'],
    ['a bee hatching', '.hatching .grown', 'Heart'],
    ['a cell’s level', '.pip', 'Cell'],
    ['warmth', '.number.warmth', 'Warmth'],
    ['a wall, one it could hold and a scaffold', '.walls .room', 'Wax'],
    ['a scaffold being filled', '.walls .scaffold', 'Wax'],
    ['her bite', '.bite', 'Husk'],
    ['a husk', '.husk .dart', 'Husk'],
    ['her alarm', '.alarm', 'Husk'],
    ['the time to her next husk', '.number.due', 'Husk'],
    ['a deposit', '.drop', 'Deposit'],
    ['stout', '.elite.stout', 'Elite'],
    ['close', '.elite.close', 'Elite'],
    ['mending', '.elite.mending', 'Elite'],
    ['a site', '.building.site', 'Site'],
    ['a struck cell', '.traces .trace.strike', 'Front'],
    ['the time left', '.number.falls', 'Front'],
    ['soldiers striking against how many may', '.edge .number', 'Front'],
    ['a builder', '.bee.builder', 'Caste'],
    ['a soldier', ':not(.line) > .bee.soldier', 'Caste'],
    ['soldiers in a line at an edge', '.line > .bee.soldier', 'Front'],
    ['the strike of the cell pointed at', '.arrows .arrow', 'Front'],
    ['a level being built', '.pip-next', 'Cell'],
    ['a nurse', '.bee.nurse', 'Nurse'],
    ['one, ten, a hundred', '.bee.t100', 'Bee'],
    ['a champion', '.bee.champion', 'Champion'],
    ['soldiers that harry', '.bee.harrier', 'Harry'],
    ['the rally marker', '.rally', 'Rally marker'],
    ['pointed at', '.pencil', 'The map'],
    ['selected', '.picked', 'The map'],
    ['her heart taken', '.shell-heart.fallen', 'Shell'],
    ...(['nursery', 'lodge', 'armoury', 'comb', 'chandlery', 'nectary'] as const).map((kind) => [`the ${kind}`, `.building.${kind}:not(.site)`, kind[0]!.toUpperCase() + kind.slice(1)] as const),
  ];

  it('explains each of the map’s marks once, on the page of the thing it marks, drawn through the map’s own functions', () => {
    const pages = drawn(everything());
    for (const [mark, selector, page] of MARKS) expect(pages.filter((p) => p.el.querySelector(selector)).map((p) => p.page), mark).toEqual([page]);
    const on = (page: string) => pages.find((p) => p.page === page)!.el;
    // The castes by shape on Caste's page; the Bee page counts in the worker's dot.
    expect([...on('Caste').querySelectorAll('.entry-mark .name')].map((n) => n.textContent)).toEqual(['Worker', 'Builder', 'Soldier']);
    expect([...on('Bee').querySelectorAll('.bee')].map((b) => b.getAttribute('class'))).toEqual(['bee worker t1', 'bee worker t10', 'bee worker t100']);
    // A building's level is bars: each kind at every level it has.
    expect([...on('Lodge').querySelectorAll('.bars')].map((b) => b.getAttribute('data-bars'))).toEqual(['1', '2', '3']);
    expect([...on('Comb').querySelectorAll('.bars')].map((b) => b.getAttribute('data-bars'))).toEqual(['1', '1', '1']);
    // A comb on a deposit: its cells filled, two on ×4 and three on ×8, and no drops of the deposit's own.
    expect([...on('Comb').querySelectorAll('.building[data-full]')].map((b) => b.querySelectorAll('.full').length)).toEqual([2, 3]);
    expect(on('Cell').querySelectorAll('.pip')).toHaveLength(1 + 2 + 3 + 1);
    expect(on('Deposit').querySelectorAll('.drop')).toHaveLength(2 + 3);
    expect(on('Husk').querySelectorAll('.alarm .tick.reached').length).toBeGreaterThan(0);
    // Her ground by depth, and each named shell's own sigil in her own hue, on her page.
    expect(on('Shell').querySelectorAll('.ground.mass')).toHaveLength(3);
    expect(on('Lilith').querySelector<HTMLElement>('[style*="--shell"] .shell-heart')).not.toBeNull();
    expect(on('Lilith').innerHTML).toContain('#a74696');
    expect(on('Propylaia').innerHTML).toContain('#5063ca');
    // Every mark has its line, in the readout's form.
    for (const { page, el } of pages) for (const li of el.querySelectorAll('.entry-mark')) expect(li.querySelector('.readout')?.textContent, page).toMatch(/^.+ · .+$/);
    // A figure names nothing for the map's tests or the measure script, and the only words drawn in one are the map's four numbers.
    for (const { el } of pages) expect(el.querySelectorAll('[data-building], [data-site], [data-elite], [data-rally], [data-husk], [data-edge], [data-due]')).toHaveLength(0);
    expect(pages.flatMap((p) => [...p.el.querySelectorAll('svg text')].map((t) => t.textContent?.trim())).sort()).toEqual(['0.35', '0.90', '0:42', '2/4', '2:40']);
  });

  it('explains a mark only once its thing is disclosed', () => {
    // A new game on Propylaia: no wax, no husks, no nurse, champion, deposit, rally marker or harrying yet.
    const fresh = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
    const pages = drawn(fresh);
    for (const selector of ['.walls', '.bite', '.husk', '.alarm', '.number.due', '.bee.nurse', '.bee.champion', '.bee.harrier', '.drop', '.rally', '.shell-heart.fallen', '.building.chandlery', '.building.nectary'])
      expect(pages.filter((p) => p.el.querySelector(selector)).map((p) => p.page), selector).toEqual([]);
    // What the first screen shows is explained from the start.
    for (const [selector, page] of [['.heart', 'Heart'], ['.pip', 'Cell'], ['.number.warmth', 'Warmth'], ['.elite.stout', 'Elite'], ['.traces', 'Front'], ['.building.site', 'Site']] as const)
      expect(pages.filter((p) => p.el.querySelector(selector)).map((p) => p.page), selector).toEqual([page]);
    // A page of something the map does not draw has no marks, and no caption for them.
    expect(pages.find((p) => p.page === 'Honey')!.el.innerHTML).toBe('');
  });

  it('draws an opened page’s marks beside its words, in the hue of the shell attempted', async () => {
    const { root, redraw } = draw(signal(afterFirstSession()), () => {}, () => 0, signal<View>('grimoire'));
    await click(buttonNamed(root, 'Elite'));
    redraw();
    expect(root.querySelector('.grimoire-entry h3')?.textContent).toBe('Elite');
    const marks = root.querySelector<HTMLElement>('.grimoire-entry .entry-marks')!;
    expect(marks.getAttribute('aria-label')).toBe('On the map');
    expect(marks.getAttribute('style')).toContain('--shell: #5063ca');
    expect([...marks.querySelectorAll('.entry-mark .name')].map((n) => n.textContent)).toEqual(['Stout', 'Close', 'Mending']);
    // The map's plate says how the map is read: three numbers on a shell that sends no husks.
    await click(buttonNamed(root, 'The map'));
    redraw();
    expect(root.querySelector('.entry-words')?.textContent).toContain('only three are');
    expect(root.querySelector('.entry-words')?.textContent).not.toContain('husk');
    expect([...root.querySelectorAll('.entry-mark .name')].map((n) => n.textContent)).toEqual(['The hive’s ground', 'Propylaia’s ground', 'Pointed at', 'Selected', 'Its tick pointed at']);
  });
});
