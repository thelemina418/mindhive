// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { figureOf, linePictures } from './GrimoireFigures';
import { Marks } from './GrimoireMarks';
import { wordsOf, type WordedPage } from './grimoireWords';
import { HOLLOW_WORDS } from './hollowWords';
import { HollowPage } from './HollowPage';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { raised } from '../engine/ground.test-helper';
import { advanceTo, CONCEPTS, grimoireEntries, initialState, type Action, type GameState, type NamedShellId } from '../engine/engine';

/** Draws the App for a live state and dispatch into a fresh container, on the Grimoire's view when asked. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now = () => 0, view = signal<View>('hive')) {
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(<App state={state} dispatch={dispatch} now={now} view={view} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  redraw();
  return { root, redraw, view };
}

/** `node` drawn by itself. */
const drawn = (node: preact.ComponentChildren) => {
  const el = document.createElement('div');
  render(<>{node}</>, el);
  return el;
};

const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name || b.getAttribute('aria-label') === name);
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
/** Whether the Grimoire's view button carries the unseen dot. */
const dotted = (root: Element) => buttonNamed(root, 'Grimoire')?.hasAttribute('data-unseen');
/** The pages listed in the index, those dotted, and the one open. */
const pages = (root: Element) => [...root.querySelectorAll('.grimoire-index button')].map((b) => b.textContent?.trim());
const unread = (root: Element) => [...root.querySelectorAll('.grimoire-index button[data-unseen]')].map((b) => b.textContent?.trim());
const title = (root: Element) => root.querySelector('.grimoire-page h3')?.textContent;

/** A new game (seed 5), the Opening seen, with its first session (a minute untimed, on no habit) ended and its report closed. */
const afterFirstSession = () => {
  const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
};
const FIRST = ['How it plays', 'The map', 'Bees and buildings', 'Orders', 'Ground and demons', 'Planets and habits'];

/** `shell`'s attempt with every hollow before it freed, and all that the Grimoire's pages wait on met. */
const LADDER = ['propylaia', 'lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon'] as const;
const on = (shell: (typeof LADDER)[number]): GameState => {
  const s = raised(advanceTo(initialState(5, shell), 0), { armoury: 1 });
  const below = LADDER.slice(0, LADDER.indexOf(shell));
  return {
    ...s,
    openingSeen: true,
    heroes: { ...s.heroes, picked: ['warrior', 'architect', 'matriarch'] },
    told: [...below.flatMap((id) => [`${id}-before`, `${id}-after`]), 'crossroads', `${shell}-before`] as GameState['told'],
    ladder: { ...s.ladder, defeats: below.map((id) => ({ shell: id, vow: 0, credited: 0 })) },
    grimoire: { seen: [], flagged: ['Deposit', 'Beeline'] },
    history: afterFirstSession().history,
  };
};
const worded = (s: GameState) => grimoireEntries(s).map((e) => e.concept).filter((c): c is WordedPage => c !== 'The hollows');

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Grimoire (spec 03, Grimoire; #677)', () => {
  it('appears with the Almanac, after the first session', () => {
    const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
    expect(buttonNamed(draw(signal(begun), () => {}).root, 'Grimoire')).toBeUndefined();
    const { root } = draw(signal(afterFirstSession()), () => {});
    expect(buttonNamed(root, 'Almanac')).toBeDefined();
    expect(buttonNamed(root, 'Grimoire')).toBeDefined();
  });

  it('lists its pages in groups, only those with a page met, and shows one page at a time', async () => {
    const { root, redraw } = draw(signal(afterFirstSession()), () => {});
    await click(buttonNamed(root, 'Grimoire'));
    redraw();
    expect(pages(root)).toEqual(FIRST);
    expect([...root.querySelectorAll('.grimoire-index h3')].map((h) => h.textContent)).toEqual(['Playing', 'Hollows', 'Lasting']);
    expect(root.querySelector('.grimoire h2')?.textContent).toBe('Grimoire');
    expect(title(root)).toBe('How it plays');
    await click(buttonNamed(root, 'The map'));
    redraw();
    expect(title(root)).toBe('The map');
    expect(root.querySelectorAll('.grimoire-page article')).toHaveLength(1);
    expect(buttonNamed(root, 'The map')?.getAttribute('aria-current')).toBe('page');
    expect(buttonNamed(root, 'How it plays')?.hasAttribute('aria-current')).toBe(false);
    // Its exact figures are folded until asked for.
    expect(root.querySelector<HTMLDetailsElement>('.grimoire-fold')?.open).toBe(false);
  });

  it('lists every page there is, once all is met', () => {
    const { root } = draw(signal(on('choronzon')), () => {}, () => 0, signal<View>('grimoire'));
    expect(pages(root)).toEqual([...CONCEPTS]);
  });

  it('reads a page as it is opened, and the view’s dot goes with the last, across a reload (#412)', async () => {
    const b = browser(afterFirstSession());
    const tab = b.open();
    const first = draw(tab.state, tab.dispatch, b.now);
    expect(dotted(first.root)).toBe(true);
    await click(buttonNamed(first.root, 'Grimoire'));
    first.redraw();
    first.redraw();
    expect(unread(first.root)).toEqual(FIRST.slice(1));
    await click(buttonNamed(first.root, 'Orders'));
    first.redraw();
    first.redraw();
    expect(unread(first.root)).toEqual(FIRST.filter((p) => p !== 'How it plays' && p !== 'Orders'));
    expect(dotted(first.root)).toBe(true);
    // A reload keeps what was read.
    tab.page.pagehide();
    const again = b.open();
    const second = draw(again.state, again.dispatch, b.now, signal<View>('grimoire'));
    for (const name of FIRST) {
      await click(buttonNamed(second.root, name));
      second.redraw();
      second.redraw();
    }
    expect(unread(second.root)).toEqual([]);
    expect(dotted(second.root)).toBe(false);
  });

  it('is reached from what a page tells of, once the Grimoire is a screen', async () => {
    const { root, redraw, view } = draw(signal(on('samael')), () => {});
    await click(root.querySelector('[data-building="chandlery"] button.staff'));
    redraw();
    await click(buttonNamed(root, 'About wax and unrest'));
    redraw();
    expect(view.value).toBe('grimoire');
    expect(title(root)).toBe('Wax and unrest');
    // Before the first session's end there is no Grimoire to go to, so no way there.
    const fresh = draw(signal({ ...on('lilith'), history: [] }), () => {});
    await click(fresh.root.querySelector('[data-building="armoury"] button.staff'));
    fresh.redraw();
    expect(fresh.root.querySelector('.caste-set')).not.toBeNull();
    expect(fresh.root.querySelector('.about')).toBeNull();
  });
});

describe('the Grimoire’s words', () => {
  const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

  it('stay short: a sentence or two, a line to each thing drawn, and what to do; the figures are apart', () => {
    for (const shell of LADDER)
      for (const page of worded(on(shell))) {
        const { lede, key, todo, numbers } = wordsOf(page, on(shell));
        expect(words(lede), `${page}: ${lede}`).toBeLessThanOrEqual(20);
        for (const line of key) expect(words(line), `${page}: ${line}`).toBeLessThanOrEqual(27);
        expect(words(todo), `${page}: ${todo}`).toBeLessThanOrEqual(45);
        expect(numbers.length, page).toBeGreaterThan(0);
        // What can be read without opening a fold holds no multiplier and no percentage.
        expect([lede, ...key, todo].join(' '), page).not.toMatch(/×|%/);
      }
  });

  it('name nothing before it is met', () => {
    const fresh = afterFirstSession();
    const all = worded(fresh).map((page) => JSON.stringify(wordsOf(page, fresh))).join(' ');
    expect(all).not.toMatch(/Shrine|Chandlery|Dance floor|melissa|chandler|scout|husk|pollen/i);
  });

  it('gives each hollow its animal, its gate and, up to Mellivora, what it means here', () => {
    for (const [id, { animal, gate, means }] of Object.entries(HOLLOW_WORDS) as [NamedShellId, (typeof HOLLOW_WORDS)[NamedShellId]][]) {
      expect(gate, id).toMatch(/step|gates/);
      expect(animal === undefined, id).toBe(id === 'propylaia');
      expect(means === undefined, id).toBe(['choronzon', 'satariel', 'ghagiel', 'thaumiel'].includes(id));
      for (const part of [animal, gate, means]) if (part !== undefined) expect(words(part), id).toBeLessThanOrEqual(55);
    }
  });
});

describe('the hollows’ page (#677)', () => {
  const row = (el: Element) => [...el.querySelectorAll('.hollow-cell')].map((b) => b.getAttribute('aria-label'));
  const heads = (el: Element) => [...el.querySelectorAll('.hollow-told h5')].map((h) => h.textContent);

  it('has those come to, open on the one attempted, whose meaning waits until it is freed', async () => {
    const el = drawn(<HollowPage state={on('gamaliel')} />);
    expect(row(el)).toEqual(['The Gate', 'Galleria', 'Braula']);
    expect(el.querySelector('h4')?.textContent).toBe('Braula');
    expect(el.querySelector('.hollow-gate')?.textContent).toBe('The Third Gate: Separation');
    expect(heads(el)).toEqual(['The animal', 'The gate']);
    const before = el.querySelector('img')!.src;
    await click(buttonNamed(el, 'Galleria'));
    expect(el.querySelector('h4')?.textContent).toBe('Galleria');
    expect(heads(el)).toEqual(['The animal', 'The gate', 'What it means here']);
    expect(el.querySelector('img')!.src).not.toBe(before);
    await click(buttonNamed(el, 'The Gate'));
    expect(heads(el)).toEqual(['The gate', 'What it means here']);
    expect(el.querySelector('img')).not.toBeNull();
  });
});

describe('the map’s marks in the Grimoire (ADR 0024; #371, #677)', () => {
  /** Everything drawn on each page listed, folded or not. */
  const all = (s: GameState) => worded(s).map((page) => ({ page, figure: drawn(figureOf(page, s)), lines: drawn(linePictures(page, s)), folded: drawn(<Marks page={page} state={s} />) }));

  it('gives every page a drawing: one with a number for each line, or one beside each', () => {
    for (const shell of LADDER)
      for (const { page, figure, lines } of all(on(shell))) {
        const { key } = wordsOf(page, on(shell));
        if (page === 'Planets and habits') expect(figure.querySelectorAll('.planet-table li')).toHaveLength(7);
        else if (figure.childElementCount > 0) expect([...figure.querySelectorAll('.badge text')].map((t) => t.textContent).sort(), page).toEqual(key.map((_, i) => String(i + 1)));
        else expect(lines.childElementCount, page).toBe(key.length);
      }
  });

  /** Each mark of `DESIGN.md`'s table, by what the map's function draws for it, and the page that explains it. */
  const MARKS: readonly (readonly [string, string, WordedPage])[] = [
    ['the Heart', '.heart', 'The map'],
    ['a cell’s level', '.pip', 'The map'],
    ['a level being built', '.pip-next', 'The map'],
    ['a struck cell', '.rings', 'The map'],
    ['the time left', '.number.falls', 'The map'],
    ['a deposit', '.corners:not([data-comb])', 'The map'],
    ['pointed at', '.pencil', 'The map'],
    ['selected', '.picked', 'The map'],
    ['the hollow’s heart taken', '.shell-heart.fallen', 'The map'],
    ['a worker', '.bee.worker', 'Bees and buildings'],
    ['a nurse', '.bee.nurse', 'Bees and buildings'],
    ['a builder', '.bee.builder', 'Bees and buildings'],
    ['soldiers in a line at an edge', '.line > .bee.soldier', 'Bees and buildings'],
    ['a chandler', '.bee.chandler', 'Bees and buildings'],
    ['a melissa', '.bee.melissa', 'Bees and buildings'],
    ['a scout', '.bee.scout', 'Bees and buildings'],
    ['a bee hatching', '.hatching .grown', 'Bees and buildings'],
    ['a building raised', '.building .sign', 'Bees and buildings'],
    ['soldiers striking against how many may', '.edge .number', 'Bees and buildings'],
    ['the strike of the cell pointed at', '.arrows .arrow', 'Bees and buildings'],
    ['one hundred', '.bee.t100', 'Bees and buildings'],
    ['the beeline', '.beeline-end', 'Orders'],
    ['a wall the cell could hold', '.walls .room', 'Wax and unrest'],
    ['a wall being laid', '.walls .laying', 'Wax and unrest'],
    ['a cell the next surge strikes', '.bite:not(.falls)', 'Wax and unrest'],
    ['a cell that falls to the next surge', '.bite.falls', 'Wax and unrest'],
    ['a husk', '.husk .dart', 'Wax and unrest'],
    ['the thorns', '.thorns', 'Wax and unrest'],
    ['malphas', '.demon.malphas', 'Ground and demons'],
    ['bael', '.demon.bael', 'Ground and demons'],
    ['buer', '.demon.buer', 'Ground and demons'],
    ['a cell worn open', '.opened', 'Ground and demons'],
    ['pollen', '.flower', 'Pollen and abilities'],
    ['a deposit’s comb', '.held .corners[data-comb]', 'Combs and Works'],
    ['a comb on the hollow’s ground', '.shell .corners[data-comb]', 'Combs and Works'],
    ['a cell a Hero acts on', '.acted', 'Heroes'],
    ['a reliquary', '.reliquary', 'The crossroads'],
  ];

  it('explains each of the map’s marks, drawn through the map’s own functions', () => {
    const drawings = all(on('samael'));
    const has = (page: WordedPage, selector: string) => drawings.some((p) => p.page === page && [p.figure, p.lines, p.folded].some((el) => el.querySelector(selector)));
    for (const [mark, selector, page] of MARKS) expect(has(page, selector), `${mark} on ${page}`).toBe(true);
    const folded = (page: WordedPage) => drawings.find((p) => p.page === page)!.folded;
    expect([...folded('Bees and buildings').querySelectorAll('.bee.worker')].map((b) => b.getAttribute('class')).slice(0, 9)).toEqual(['bee worker t1', 'bee worker t5', 'bee worker t10', 'bee worker t50', 'bee worker t100', 'bee worker t500', 'bee worker t1000', 'bee worker t10000', 'bee worker t1000000']);
    expect([...folded('Combs and Works').querySelectorAll('.corners[data-comb]')].map((c) => c.getAttribute('data-comb')).slice(0, 4)).toEqual(['1', '3', '5', '1']);
    // Every mark has its line, in the readout's form.
    for (const { page, folded: el } of drawings) for (const li of el.querySelectorAll('.entry-mark')) expect(li.querySelector('.readout')?.textContent, page).toMatch(/^.+ · .+$/);
    // A drawing names nothing for the map's tests or the measure script.
    for (const { page, figure, lines, folded: el } of drawings) for (const d of [figure, lines, el]) expect(d.querySelectorAll('[data-building], [data-demon], [data-beeline-end], [data-beeline], [data-husk], [data-edge]'), page).toHaveLength(0);
  });

  it('draws no mark before its thing is met, and draws in the hue of the hollow attempted', () => {
    const drawings = all(afterFirstSession());
    for (const selector of ['.walls', '.bite', '.husk', '.bee.chandler', '.bee.melissa', '.bee.scout', '.flower', '.opened', '[data-grain]', '.shell-heart.fallen', '.reliquary', '.acted'])
      expect(drawings.filter((p) => p.page !== 'How it plays' && [p.figure, p.lines, p.folded].some((el) => el.querySelector(selector))).map((p) => p.page), selector).toEqual([]);
    expect(drawings.find((p) => p.page === 'The map')!.figure.innerHTML).toContain('--shell: #5063ca');
  });
});
