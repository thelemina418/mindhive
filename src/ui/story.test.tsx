// @vitest-environment happy-dom
/** The story on screen (spec 10, The story, The cards; ADR 0042): the Opening, what is told at a hollow, both read again, and the tutorial's cards. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { options, render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, heartOf, initialState, shellOf, STORIES, type Action, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { OAK } from '../../scripts/story/oak';
import { PLATES } from '../../scripts/story/plates';
import { YOU } from '../../scripts/story/you';
import type { Saves } from './SaveControls';
import { OPENING, TELLINGS } from './storyWords';

const later = options.debounceRendering;
beforeEach(() => {
  options.debounceRendering = (draw) => draw();
});
afterEach(() => {
  if (later) options.debounceRendering = later;
  else delete options.debounceRendering;
  document.body.innerHTML = '';
});

function page(seed: GameState, on: View = 'hive', importText: Saves['importText'] = () => true) {
  const state = signal(advanceTo(seed, 0));
  const selected = signal<string | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  const dispatch = (a: Action) => (state.value = acted(state.value, a));
  render(<App state={state} dispatch={dispatch} now={() => 0} view={signal<View>(on)} selected={selected} saves={{ exportText: () => '', importText, clearSave: () => {} }} />, root);
  const button = (name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
  return { root, state, selected, button, press: (name: string) => button(name)!.click() };
}
const says = (root: Element) => [...root.querySelectorAll('.plate-says[data-shown] p')].map((p) => p.textContent).join('\n');
const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim();

function atTheGate(): GameState {
  const s = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
  const heart = heartOf(shellOf(s));
  return { ...s, map: { ...s.map, cells: { ...s.map.cells, [heart]: { ...s.map.cells[heart]!, side: 'hive' } } }, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } };
}

/** A new game past its title page. */
function opened() {
  const p = page(initialState(5));
  p.press('Begin');
  return p;
}

describe('the title page', () => {
  const restored = async (importText: Saves['importText']) => {
    const p = page(initialState(5), 'hive', importText);
    const picker = p.root.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(picker, 'files', { value: [new File(['a save'], 'a.json')], configurable: true });
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((done) => setTimeout(done, 5));
    return p;
  };

  it('is what a new game opens on, and gives way to the story', () => {
    const p = page(initialState(5));
    expect(p.root.querySelector('h1')?.textContent).toBe('Mindhive');
    expect(p.root.querySelector('.plate-says')).toBeNull();
    p.press('Begin');
    expect(p.root.querySelector('.title-page')).toBeNull();
    expect(says(p.root)).toBe(OPENING[0]!.says);
  });

  it('is not shown to a game already begun, nor before the story of a save with focus in it', () => {
    expect(says(page({ ...initialState(5), credited: 3600 }).root)).toBe(OPENING[0]!.says);
    expect(page(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 })).root.querySelector('.title-page')).toBeNull();
  });

  it('restores a save from a file, and says why one is refused', async () => {
    let read = '';
    await restored((t) => ((read = t), true));
    expect(read).toBe('a save');
    const p = await restored(() => 'unreadable');
    expect(p.root.querySelector('.title-refused')?.textContent).toBe('Not a save');
  });
});

describe('the Opening', () => {
  it('tells a plate at a time in place of the screen, goes back, and ends on the first screen with no session begun', () => {
    const p = opened();
    expect(p.root.querySelector('svg.map')).toBeNull();
    expect(p.button('Back')!.disabled).toBe(true);
    for (const plate of OPENING.slice(0, -1)) {
      expect(says(p.root)).toBe(plate.says);
      p.press('Next');
    }
    expect(says(p.root)).toBe(OPENING.at(-1)!.says);
    p.press('Back');
    expect(says(p.root)).toBe(OPENING.at(-2)!.says);
    p.press('Next');
    p.press('Begin');
    expect(p.root.querySelector('.story')).toBeNull();
    expect(p.root.querySelector('svg.map')).not.toBeNull();
    expect(p.state.value.session.mode).toBe('tending');
  });

  it('gives way to Hekate’s sigil, over the Gate, once it is read to its end (#668)', () => {
    const p = opened();
    for (let i = 1; i < OPENING.length; i++) p.press('Next');
    p.press('Begin');
    expect(text(p.root.querySelector('.passage'))).toContain('The Gate');
    expect(p.root.querySelector('svg.map')).not.toBeNull();
  });

  it('may be skipped from the first plate, the sigil with it', () => {
    const p = opened();
    p.press('Skip');
    expect(p.state.value.openingSeen).toBe(true);
    expect(p.root.querySelector('.story, .passage')).toBeNull();
  });

  it('hides the plates not shown from a screen reader, and says what each picture shows', () => {
    const p = opened();
    expect(p.root.querySelectorAll('.plate-says:not([aria-hidden])')).toHaveLength(1);
    expect(p.root.querySelector('.plate-art')?.getAttribute('alt')).toBe(OPENING[0]!.shows);
  });
});

describe('what is told at a hollow', () => {
  it('comes once the Gate is passed, and gives the screen back', () => {
    const p = page(atTheGate());
    expect(says(p.root)).toBe(TELLINGS['propylaia-after'][0]!.says);
    p.press('Continue');
    // The Hero found there, then the card on what it does.
    expect(text(p.root.querySelector('.plate-says[data-shown] b'))).toBe('Warrior');
    p.press('Skip');
    expect(p.root.querySelector('.joined')).not.toBeNull();
    p.press('Continue');
    expect(p.root.querySelector('.story')).toBeNull();
    expect(p.root.querySelector('svg.map')).not.toBeNull();
  });

  it('may be read again from the Oak, after the Opening', () => {
    const s = acted(atTheGate(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }, { type: 'endFocus', at: 0 });
    const p = page({ ...s, report: null, told: ['propylaia-after', 'crossroads'], heroes: { ...s.heroes, picked: ['warrior'] }, history: [{ kind: 'breather', at: 0, seconds: 60 }] }, 'crossroads');
    p.root.querySelector<HTMLButtonElement>('.tree-open')!.click();
    p.press('Read the story again');
    expect(says(p.root)).toBe(OPENING[0]!.says);
    expect(text(p.root.querySelector('.plate-count'))).toBe(`1 of ${OPENING.length + 4}`);
    p.press('Skip');
    expect(p.root.querySelector('.plates')).toBeNull();
    expect(p.root.querySelector('.shell-tree')).not.toBeNull();
  });

  it('has a telling for each story there is', () => {
    expect(Object.keys(TELLINGS)).toEqual([...STORIES]);
  });
});

describe('the cards', () => {
  it('says what the first honey is for under the Buildings, and a cell read leaves it there', () => {
    const p = page(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }));
    expect(text(p.root.querySelector('.panel > [data-card="raise"]'))).toBe('Raise your first buildingsYour hive has some honey to begin with. Raise the Heart for more honey, the Nursery for more bees, and then whatever you like the look of.');
    p.selected.value = '0,0';
    expect(p.root.querySelector('.map-foot [aria-label="Inspector"]')).not.toBeNull();
    expect(p.root.querySelector('.panel > [data-card="raise"]')).not.toBeNull();
  });

  it('are there as a session’s report closes, whatever cell was read in it or the mouse lies over, until a cell is pressed', () => {
    const p = page(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }));
    const foot = () => p.root.querySelector('.map-foot > .card')?.getAttribute('data-card');
    const cell = p.root.querySelector<SVGElement>('svg.map .cell')!;
    p.selected.value = '0,0';
    p.state.value = acted(p.state.value, { type: 'endFocus', at: 0 });
    expect([p.selected.value, foot()]).toEqual([null, 'tend']);
    cell.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', clientX: 9 }));
    expect(foot()).toBe('tend');
    p.selected.value = '0,0';
    expect(foot()).toBeUndefined();
  });

  it('wait for the honesty report’s answer, and are there once it is given, whatever cell was read', () => {
    const p = page(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }));
    const cards = () => p.root.querySelectorAll('[data-card]').length;
    p.selected.value = '0,0';
    const ended = acted(p.state.value, { type: 'endFocus', at: 0 });
    // As `endFocus` leaves it with away time held: out of the history until it is answered.
    p.state.value = { ...ended, history: [], honesty: { seconds: 3600, planets: { Sun: 3600 } } };
    expect(cards()).toBe(0);
    p.state.value = acted(p.state.value, { type: 'answerHonesty', working: false, at: 0 });
    expect([p.selected.value, p.root.querySelector('.panel > .card')?.getAttribute('data-card')]).toEqual([null, 'tend']);
  });

  it('come after Hekate’s plate on the crossroads, told as they are first opened and not over the map', () => {
    const s: GameState = { ...atTheGate(), told: ['propylaia-after'], heroes: { ...atTheGate().heroes, picked: ['warrior'] }, history: [{ kind: 'breather', at: 0, seconds: 60 }] };
    expect(page(s).root.querySelector('.story')).toBeNull();
    const p = page(s, 'crossroads');
    expect(says(p.root)).toBe(TELLINGS.crossroads[0]!.says);
    p.press('Continue');
    expect(p.root.querySelector('.story')).toBeNull();
    expect(p.root.querySelector('[data-card="crossroads"]')).not.toBeNull();
  });

  it('says what the crossroads are for, at the head of the page, until the first swarm', () => {
    const s = { ...atTheGate(), told: ['propylaia-after', 'crossroads'] as const, heroes: { ...atTheGate().heroes, picked: ['warrior'] as const }, history: [{ kind: 'breather' as const, at: 0, seconds: 60 }] };
    const card = (seed: GameState) => text(page(seed, 'crossroads').root.querySelector('[data-card="crossroads"]'));
    expect(card(s)).toContain('Every new hive is planned here.');
    expect(card(acted(s, { type: 'swarm', at: 0 }, { type: 'hearStory', at: 0 }))).toBeUndefined();
  });

  it('leads to the Queen first, the one thing in honey, until a power is had, and stops no swarm (#688)', () => {
    const s: GameState = { ...atTheGate(), jelly: D(15), told: ['propylaia-after', 'crossroads'], heroes: { ...atTheGate().heroes, picked: ['warrior'] }, history: [{ kind: 'breather', at: 0, seconds: 60 }] };
    const p = page(s, 'crossroads');
    const card = () => text(p.root.querySelector('.crossroads-card'));
    const swarm = () => p.root.querySelector<HTMLButtonElement>('.swarm-foot .swarm')!;
    expect(card()).toContain('The Gate left you 15 royal jelly, enough for three powers.');
    expect([swarm().disabled, swarm().dataset.fell]).toEqual([false, undefined]);
    swarm().click();
    expect(text(p.root.querySelector('.swarm-ungiven'))).toContain('Your royal jelly isn’t given yet.');
    p.press('Stay');
    p.press('Choose a power');
    expect(text(p.root.querySelector('.queen-head p'))).toContain('You have enough for three, and the Armoury’s takes ground the soonest.');
    p.root.querySelector<HTMLButtonElement>('[aria-label="Armoury, next level, 5 royal jelly"]')!.click();
    p.press('Close');
    expect(card()).toContain('Every new hive is planned here.');
    expect(swarm().dataset.fell).toBe('true');
  });

  it('points out a Hero just met, until one is chosen', () => {
    const at = advanceTo(initialState(5, 'lilith'), 0);
    const heart = heartOf(shellOf(at));
    const defeats = [{ shell: 'propylaia' as const, vow: 0, credited: 0 }, { shell: 'lilith' as const, vow: 0, credited: 0, hero: 'warrior' as const }];
    const s: GameState = { ...at, openingSeen: true, told: STORIES.filter((id) => !id.endsWith('-met')), heroes: { ...at.heroes, picked: ['warrior', 'architect'] }, hero: { id: 'warrior', slots: [], uses: {} }, map: { ...at.map, cells: { ...at.map.cells, [heart]: { ...at.map.cells[heart]!, side: 'hive' } } }, ladder: { ...at.ladder, defeats }, history: [{ kind: 'breather', at: 0, seconds: 60 }] };
    const p = page(s, 'crossroads');
    expect(text(p.root.querySelector('.crossroads-card'))).toBe('Choose who leads your next hiveThe Architect can lead one now. Pick it under Hero, or keep the Warrior, before you swarm.');
    p.root.querySelector<HTMLButtonElement>('.hero-cells [aria-label="Architect"]')!.click();
    expect(p.root.querySelector('.crossroads-card')).toBeNull();
  });

  it('says where the hollows end for now, once Mellivora has fallen, and the Oak that Nosema is closed (#630)', () => {
    const at = advanceTo(initialState(5, 'ghagsheblah'), 0);
    const heart = heartOf(shellOf(at));
    const defeats = (['propylaia', 'lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah'] as const).map((shell) => ({ shell, vow: 0, credited: 0 }));
    const s: GameState = { ...at, openingSeen: true, told: STORIES.filter((id) => !id.endsWith('-met')), heroes: { ...at.heroes, picked: ['warrior', 'architect', 'matriarch'] }, map: { ...at.map, cells: { ...at.map.cells, [heart]: { ...at.map.cells[heart]!, side: 'hive' } } }, ladder: { ...at.ladder, defeats }, history: [{ kind: 'breather', at: 0, seconds: 60 }] };
    const p = page(s, 'crossroads');
    expect(text(p.root.querySelector('.crossroads-card'))).toContain('Nosema waits across the gap, and is still being made.');
    p.root.querySelector<HTMLButtonElement>('.tree-open')!.click();
    p.root.querySelector<SVGElement>('[data-tree-cell="choronzon"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(p.root.querySelector('[data-tree-cell="choronzon"]')!.getAttribute('aria-label')).toBe('Nosema, closed');
    expect(text(p.root.querySelector('.tree-defeats'))).toBe('opens in a later update');
    expect(p.root.querySelector<HTMLButtonElement>('.tree-readout .choose')!.disabled).toBe(true);
  });

  it('names the next hollow and what comes along, once the first is freed', () => {
    const p = page({ ...atTheGate(), told: ['propylaia-after'], heroes: { ...atTheGate().heroes, picked: ['warrior'] } });
    expect(text(p.root.querySelector('[data-card="swarm"]'))).toContain('begin a new one in Galleria. Your royal jelly, Heroes and planet levels come with you.');
  });
});

describe('the woodcuts', () => {
  it('are each as `npm run story` cuts them', () => {
    for (const [name, draw] of Object.entries({ ...PLATES, ...OAK, ...YOU })) expect(readFileSync(join(import.meta.dirname, 'story', `${name}.svg`), 'utf8') === draw(), name).toBe(true);
  });
});
