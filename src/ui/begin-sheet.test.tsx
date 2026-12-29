// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, levelThreshold, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { raised } from '../engine/ground.test-helper';
import { PLANETS } from '../engine/planets';
import { PLANET_LINES } from './planetLines';

/** The App drawn through a host, the Opening seen: these tests begin on the first screen. */
function play(initial: GameState = initialState()) {
  const host = createHost(apply(initial, { type: 'seeOpening', at: 0 }), 0);
  const root = document.createElement('div');
  document.body.append(root);
  render(<App state={host.state} dispatch={host.dispatch} now={() => 0} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  return { host, root };
}

/** A game with Writing (h1) and Dreams (h2) under ☽ and Reading (h3) under ☿, ☽ and Writing chosen, and no length yet. */
const habits = () =>
  acted(
    advanceTo(initialState(0), 0),
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
    { type: 'createHabit', name: 'Dreams', planet: 'Moon', at: 0 },
    { type: 'createHabit', name: 'Reading', planet: 'Mercury', at: 0 },
    { type: 'setPlan', planet: 'Moon', habit: 'h1', at: 0 },
  );

const named = (b: Element) => b.getAttribute('aria-label') ?? b.textContent?.trim();
const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => named(b) === name) ?? null;
/** Presses a control as a player does: focus goes to it, then the click. */
const click = async (el: HTMLElement | null) => {
  if (!el) throw new Error('no such control');
  el.focus();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
const input = async (el: Element | null, value: string) => {
  if (!el) throw new Error('no such field');
  (el as HTMLInputElement).value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await Promise.resolve();
};
const key = async (name: string, shiftKey = false) => {
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }));
  await Promise.resolve();
};
const sheet = (root: Element) => root.querySelector<HTMLElement>('[role="dialog"][aria-label="Begin focus"]');
/** The buttons of the group captioned `caption` (Planet, Habit, Length), by name, and those of them on. */
const group = (root: Element, caption: string) => {
  const label = [...sheet(root)!.querySelectorAll('.label')].find((l) => l.textContent?.trim() === caption)!;
  const buttons = [...sheet(root)!.querySelectorAll(`[aria-labelledby="${label.id}"] > button`)];
  return { all: buttons.map(named), on: buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map(named) };
};
/** The one line, as a reader has it. */
const will = (root: Element) => sheet(root)!.querySelector('.will')!.textContent;
/** The sheet open on `state`, from the control that opens it there, once focus has moved into it. */
async function opened(state?: GameState) {
  const app = play(state);
  const opener = buttonNamed(app.root, 'Change plan') ?? buttonNamed(app.root, 'Begin focus')!;
  await click(opener);
  await vi.waitFor(() => expect(sheet(app.root)!.contains(document.activeElement)).toBe(true));
  return { ...app, opener };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the sheet that begins a session is a real dialog (ADR 0025, Beginning a session; #387)', () => {
  it('is a modal over the whole screen, outside the session’s control, its focus on Begin', async () => {
    const { root } = await opened(habits());
    expect(sheet(root)!.getAttribute('aria-modal')).toBe('true');
    expect(sheet(root)!.parentElement?.matches('.screen > .begin-modal')).toBe(true);
    expect(root.querySelector('.session-bar [role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(buttonNamed(sheet(root)!, 'Begin'));
  });

  it('keeps Tab inside it, from its last control to its first and back', async () => {
    const { root } = await opened(habits());
    const first = buttonNamed(sheet(root)!, 'Saturn')!;
    await key('Tab');
    expect(document.activeElement).toBe(first);
    await key('Tab', true);
    expect(document.activeElement).toBe(buttonNamed(sheet(root)!, 'Begin'));
  });

  it.each(['Esc', 'Close', 'a press on the scrim'])('closes on %s, beginning nothing, and gives focus back to the control that opened it', async (how) => {
    const { root, host, opener } = await opened(habits());
    if (how === 'Esc') await key('Escape');
    else if (how === 'Close') await click(buttonNamed(sheet(root)!, 'Close'));
    else root.querySelector('.begin-modal')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.waitFor(() => expect(sheet(root)).toBeNull());
    expect(host.state.value.session.mode).toBe('tending');
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('stays open on a press inside it', async () => {
    const { root } = await opened(habits());
    sheet(root)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    expect(sheet(root)).not.toBeNull();
  });
});

describe('the seven planets (spec 10, part 1)', () => {
  it('opens on none chosen in a new game, saying what each means, and begins only once one is', async () => {
    const { root, host } = await opened();
    expect(group(root, 'Planet')).toEqual({ all: [...PLANETS], on: [] });
    expect([...sheet(root)!.querySelectorAll('.planet-choice .planet')].map((p) => p.textContent)).toEqual(['♄', '♃', '♂', '☉', '♀', '☿', '☽']);
    expect([...sheet(root)!.querySelectorAll('.planet-meanings li')].map((li) => li.lastElementChild?.textContent)).toEqual(PLANETS.map((p) => PLANET_LINES[p].suits));
    expect(will(root)).toBe('Choose a planet');
    expect(buttonNamed(sheet(root)!, 'Begin')!.disabled).toBe(true);
    expect(document.activeElement).toBe(buttonNamed(sheet(root)!, 'Saturn'));
    await click(buttonNamed(sheet(root)!, 'Mars'));
    expect(group(root, 'Planet').on).toEqual(['Mars']);
    expect(sheet(root)!.querySelector('.planet-meanings')).toBeNull();
    await click(buttonNamed(sheet(root)!, 'Begin'));
    expect(host.state.value.session).toMatchObject({ mode: 'focus', planet: 'Mars', habit: null });
  });

  it('has the planet last focused under chosen already, and choosing another takes the habit its last session had', async () => {
    const at = 15 * 60_000;
    const read = acted(advanceTo(acted(habits(), { type: 'beginFocus', planet: 'Mercury', habit: 'h3', minutes: null, at: 0 }), at), { type: 'endFocus', at }, { type: 'dismiss', at });
    const { root, host } = await opened(read);
    expect([group(root, 'Planet').on, group(root, 'Habit').on]).toEqual([['Mercury'], ['Reading']]);
    // ☽ has had no session yet, so none of its habits is chosen for it.
    await click(buttonNamed(sheet(root)!, 'Moon'));
    expect([group(root, 'Planet').on, group(root, 'Habit').on]).toEqual([['Moon'], ['No habit']]);
    await click(buttonNamed(sheet(root)!, 'Mercury'));
    expect(host.state.value.plan).toMatchObject({ planet: 'Mercury', habit: 'h3' });
  });
});

describe('the own line, edited where it is read (spec 10, part 1)', () => {
  const field = (root: Element) => sheet(root)!.querySelector<HTMLInputElement>('input[name="own"]');
  const means = (root: Element) => planet(root)[2];

  it('takes the place of what the planet suits, kept on Enter without beginning, and clearing it brings that back', async () => {
    const { root, host } = await opened(habits());
    expect(means(root)).toContain(`Suits · ${PLANET_LINES.Moon.suits}`);
    await click(buttonNamed(sheet(root)!, 'Write what Moon means to you'));
    await vi.waitFor(() => expect(document.activeElement).toBe(field(root)));
    await input(field(root), '  dreams, and the journal ');
    await key('Enter');
    expect(host.state.value.ownLines).toEqual({ Moon: 'dreams, and the journal' });
    expect(host.state.value.session.mode).toBe('tending');
    expect(means(root)).toContain('Means · dreams, and the journal');
    await click(buttonNamed(sheet(root)!, 'Edit what Moon means to you'));
    expect(field(root)!.value).toBe('dreams, and the journal');
    await input(field(root), '');
    await key('Enter');
    expect(host.state.value.ownLines).toEqual({});
    expect(means(root)).toContain(`Suits · ${PLANET_LINES.Moon.suits}`);
  });

  it('is let be on Esc, the sheet staying open', async () => {
    const { root, host } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'Write what Moon means to you'));
    await vi.waitFor(() => expect(document.activeElement).toBe(field(root)));
    await input(field(root), 'half a thought');
    await key('Escape');
    expect([sheet(root) !== null, field(root), host.state.value.ownLines]).toEqual([true, null, {}]);
  });
});

describe('habits as chips (#387)', () => {
  it('draws the chosen planet’s habits, No habit first and New habit last, the chosen one filled', async () => {
    const { root, host } = await opened(habits());
    expect(group(root, 'Habit')).toEqual({ all: ['No habit', 'Writing', 'Dreams', 'New habit'], on: ['Writing'] });
    await click(buttonNamed(sheet(root)!, 'Dreams'));
    expect(group(root, 'Habit').on).toEqual(['Dreams']);
    // The change is the plan's at once, and the control's label follows.
    expect(host.state.value.plan.habit).toBe('h2');
    await click(buttonNamed(sheet(root)!, 'Mars'));
    expect(group(root, 'Habit')).toEqual({ all: ['No habit', 'New habit'], on: ['No habit'] });
  });

  it('opens a new habit’s name in the chip’s place, the caret in it', async () => {
    const { root } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'New habit'));
    expect(buttonNamed(sheet(root)!, 'New habit')).toBeNull();
    const name = sheet(root)!.querySelector('.chips > input[name="name"]')!;
    expect(name.nextElementSibling).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(name));
  });

  it('refuses a name another habit has, saying why in the line’s place, and makes a new one on Begin under the planet chosen', async () => {
    const { root, host } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'New habit'));
    await input(sheet(root)!.querySelector('input[name="name"]'), ' writing ');
    expect(will(root)).toBe('A habit already has that name');
    expect(buttonNamed(sheet(root)!, 'Begin')!.disabled).toBe(true);
    await input(sheet(root)!.querySelector('input[name="name"]'), 'Drawing');
    await click(buttonNamed(sheet(root)!, 'Sun'));
    expect(will(root)).toBe('Banks · 5 min breather');
    expect(planet(root)[0]).toContain('Sun');
    await click(buttonNamed(sheet(root)!, 'Begin'));
    expect(host.state.value.habits.at(-1)).toMatchObject({ name: 'Drawing', planet: 'Sun' });
    expect(host.state.value.session).toMatchObject({ mode: 'focus', planet: 'Sun', habit: 'h4' });
  });

  it('wraps the chips, and never scrolls them sideways', () => {
    const css = readFileSync(join(import.meta.dirname, 'begin.css'), 'utf8');
    expect(css.slice(css.indexOf('.begin-focus .chips {')).match(/\{([^}]*)\}/)![1]).toContain('flex-wrap: wrap');
    expect(css).not.toMatch(/overflow-x|overflow:\s*(auto|scroll)/);
  });
});

describe('lengths as large choices (#387)', () => {
  it('offers 25, 50, 90, custom and untimed, the chosen one filled', async () => {
    const { root } = await opened(habits());
    expect(group(root, 'Length')).toEqual({ all: ['25 min', '50 min', '90 min', 'custom', 'untimed'], on: ['25 min'] });
    await click(buttonNamed(sheet(root)!, 'untimed'));
    expect(group(root, 'Length').on).toEqual(['untimed']);
  });

  it('takes a custom length in place, from 10 to 180 minutes and no other, saying so while it is none', async () => {
    const { root, host } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'custom'));
    const minutes = () => sheet(root)!.querySelector<HTMLInputElement>('.lengths input[name="minutes"]');
    // The number is written where the choice stood, fourth of the five.
    expect([...sheet(root)!.querySelector('.lengths')!.children].indexOf(minutes()!.parentElement!)).toBe(3);
    await vi.waitFor(() => expect(document.activeElement).toBe(minutes()));
    for (const [typed, ready] of [['', false], ['9', false], ['181', false], ['10', true], ['180', true]] as const) {
      await input(minutes(), typed);
      expect(buttonNamed(sheet(root)!, 'Begin')!.disabled, typed).toBe(!ready);
      expect(will(root) === 'A length is 10 to 180 minutes', typed).toBe(!ready);
    }
    await click(buttonNamed(sheet(root)!, 'Begin'));
    expect(host.state.value.session).toMatchObject({ mode: 'focus', minutes: 180 });
  });

  it('begins untimed, on no habit', async () => {
    const { root, host } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'No habit'));
    await click(buttonNamed(sheet(root)!, 'untimed'));
    await click(buttonNamed(sheet(root)!, 'Begin'));
    expect(host.state.value.session).toMatchObject({ mode: 'focus', planet: 'Moon', habit: null, minutes: null });
  });
});

/** The planet block's lines, each as it reads. */
const planet = (root: Element) => [...sheet(root)!.querySelectorAll('.planned-planet p')].map((p) => p.textContent);

describe('the planet the session is given to (spec 09, The panel; #477)', () => {
  it('shows the planet chosen: its building, one line of its myth, what it suits, what the session strengthens, and the way to its next free level', async () => {
    const { root } = await opened(habits());
    // ☽'s building is met on a later shell.
    expect(planet(root)).toEqual([
      '☽Moon · no free level yet',
      PLANET_LINES.Moon.myth,
      `Suits · ${PLANET_LINES.Moon.suits}Write your own`,
      'Strengthens · nothing yet: its building comes in a later hollow',
      expect.stringMatching(/^Free level 1 · 0 \/ [\d.]+ h/),
    ]);
    await click(buttonNamed(sheet(root)!, 'Sun'));
    expect(planet(root)[0]).toBe('☉Sun · Heart 0');
    expect(planet(root)[3]).toBe('Strengthens · honey, once it gives a free level');
  });

  it('says what the building works at in a session given to its planet, and whether the session reaches the next free level', async () => {
    const base = acted(advanceTo(initialState(), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Garden', planet: 'Venus', at: 0 }, { type: 'setPlan', planet: 'Venus', habit: 'h1', length: 25, at: 0 });
    const next = levelThreshold(4, 'Venus') * 3600;
    const { root } = await opened({ ...raised(base, { nursery: 2 }), planetTime: { Venus: next - 20 * 60 } });
    expect(planet(root)[0]).toBe('♀Venus · Nursery 2 + 3');
    expect(planet(root)[3]).toBe('Strengthens · hatching: the Nursery works at 2 + 4.5');
    expect(planet(root)[4]).toMatch(/^Free level 4 · .+ h · in this session$/);
    // Every planet has its line, and the same number of lines, so no choice moves what is under it.
    for (const p of PLANETS) expect([PLANET_LINES[p].myth, PLANET_LINES[p].suits].every((l) => l.length > 0 && l.length < 72), p).toBe(true);
  });
});

describe('the one line for what the session banks (#387)', () => {
  it('says the breather it banks, as the choices change, and the planet block follows the planet', async () => {
    const { root } = await opened(habits());
    expect(will(root)).toBe('Banks · 5 min breather');
    await click(buttonNamed(sheet(root)!, '50 min'));
    expect(will(root)).toBe('Banks · 10 min breather');
    await click(buttonNamed(sheet(root)!, '90 min'));
    await click(buttonNamed(sheet(root)!, 'Mercury'));
    expect(will(root)).toBe('Banks · 15 min breather');
    expect(planet(root)[0]).toContain('Mercury');
    // An untimed session banks once it has run long enough; one given to ☉ the same.
    await click(buttonNamed(sheet(root)!, 'untimed'));
    await click(buttonNamed(sheet(root)!, 'Sun'));
    expect(will(root)).toBe('Banks · a breather after 10 min');
    expect(planet(root)[0]).toContain('Sun');
  });
});

describe('beginning (#387)', () => {
  it('begins a first session from a fresh save in four presses', async () => {
    const { root, host } = play();
    await click(buttonNamed(root, 'Begin focus'));
    await click(buttonNamed(sheet(root)!, 'Mercury'));
    await click(buttonNamed(sheet(root)!, '50 min'));
    await click(buttonNamed(sheet(root)!, 'Begin'));
    expect(host.state.value.session).toMatchObject({ mode: 'focus', planet: 'Mercury', habit: null, minutes: 50 });
    expect(sheet(root)).toBeNull();
  });

  it('changes the planet in two presses, the plan label following', async () => {
    const { root, host } = play(apply(habits(), { type: 'setPlan', planet: 'Moon', habit: 'h1', length: 50, at: 0 }));
    expect(root.querySelector('.session-bar .plan')?.textContent).toBe('☽ Writing · 50 min');
    await click(buttonNamed(root, 'Change plan'));
    await click(buttonNamed(sheet(root)!, 'Mercury'));
    expect(host.state.value.plan).toEqual({ planet: 'Mercury', habit: null, length: 50 });
    expect(root.querySelector('.session-bar .plan')?.textContent).toBe('☿ Mercury · 50 min');
  });

  it('begins on Enter from a complete plan: on Begin as the sheet opens, and in a field', async () => {
    const first = await opened(habits());
    // Focus is on Begin, which Enter presses as any button.
    expect(document.activeElement).toBe(buttonNamed(sheet(first.root)!, 'Begin'));
    document.body.innerHTML = '';
    const { root, host } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'custom'));
    await input(sheet(root)!.querySelector('input[name="minutes"]'), '5');
    sheet(root)!.querySelector<HTMLElement>('input[name="minutes"]')!.focus();
    await key('Enter');
    // A plan that is not complete begins nothing.
    expect(host.state.value.session.mode).toBe('tending');
    await input(sheet(root)!.querySelector('input[name="minutes"]'), '45');
    await key('Enter');
    expect(host.state.value.session).toMatchObject({ mode: 'focus', habit: 'h1', minutes: 45 });
  });

  it('keeps what was chosen for its next opening', async () => {
    const { root } = await opened(habits());
    await click(buttonNamed(sheet(root)!, 'New habit'));
    await input(sheet(root)!.querySelector('input[name="name"]'), 'Draw');
    await key('Escape');
    await vi.waitFor(() => expect(sheet(root)).toBeNull());
    // The length it opened on is the plan's by now, so Begin focus would begin: the plan's change control opens the sheet.
    await click(buttonNamed(root, 'Change plan'));
    expect(sheet(root)!.querySelector<HTMLInputElement>('input[name="name"]')!.value).toBe('Draw');
  });
});
