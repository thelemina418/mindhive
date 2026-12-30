// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, HEART, initialState, shellById, type GameState } from '../engine/engine';
import { lookOf } from './sigils';

/**
 * The hive screen's arrangement (ADR 0024; DESIGN.md, the hive screen;
 * #368): what the top strip holds, where the Inspector sits, and the order a
 * keyboard walks the tending panel in.
 */

const MIN = 60_000;

/** The App drawn for `state`, with `cell` selected into the Inspector. */
function draw(state: GameState, cell: string | null = null) {
  const root = document.createElement('div');
  document.body.append(root);
  render(<App state={signal(state)} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={signal<string | null>(cell)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  return root;
}

const seen = (shell: 'propylaia' | 'lilith' = 'propylaia'): GameState => acted(advanceTo(initialState(5, shell), 0), { type: 'seeOpening', at: 0 });
/** `seen()` after a focus session of 50 minutes, ended and its report closed: the Almanac disclosed and a breather banked. */
const after = (): GameState =>
  acted(advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const named = (el: Element) => el.getAttribute('aria-label') ?? text(el);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the top strip (#368)', () => {
  it('holds the honey with its rate, the bee count, the Goal, the screens, the profile, the gear and the session’s control, and nothing else', () => {
    const root = draw(after());
    expect([...root.querySelectorAll('.top > *, .top .standing > *')].map((e) => e.className)).toEqual(['visually-hidden', 'standing', 'ledgers', 'goal', 'views', 'profile-open', 'settings-open', 'session-bar']);
    expect([...root.querySelectorAll('.top .ledger')].map((l) => l.getAttribute('data-slot'))).toEqual(['honey', 'bees']);
    // The bee count, and under it the mix of castes as a small drawn bar with no words of its own (#386).
    expect(text(root.querySelector('.top [data-slot="bees"]'))).toMatch(/^Bees · \d+ · \+[\d.]+\/min$/);
    expect(root.querySelector('.top [data-slot="bees"] .mix-strip')?.getAttribute('aria-label')).toMatch(/^workers \d+/);
    expect(text(root.querySelector('.top [data-slot="honey"]'))).toMatch(/^Honey · [\d\s]+ · \+[\d.]+\/s$/);
    // The front's word and the Inspector left it.
    expect(root.querySelector('.top [data-slot="front"], .top .inspector')).toBeNull();
    expect([...root.querySelectorAll('.top .views button')].map((b) => text(b))).toEqual(['Hive', 'Almanac', 'Grimoire']);
  });

  it('seats the screens after the fixed slots, so their arrival after the first session moves neither', () => {
    const order = (root: Element) => [...root.querySelectorAll('.top .standing > *')].map((e) => e.className);
    expect(order(draw(seen()))).toEqual(['ledgers', 'goal', 'settings-open']);
    expect(order(draw(after()))).toEqual(['ledgers', 'goal', 'views', 'profile-open', 'settings-open']);
  });

  it('keeps the session’s control one block: Begin focus with the banked breather beside it in tending, the clock and End in a session', () => {
    const tending = draw(after());
    // The plan the session left (☉, untimed) is written on Begin focus, with the mark that changes it.
    expect([...tending.querySelectorAll('.session-bar button')].map(named)).toEqual(['Take breather · 10 min', 'Begin focus', 'Change plan']);
    expect(text(tending.querySelector('.session-bar .begin .plan'))).toBe('☉ Sun · untimed');
    const focus = draw(acted(after(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 50 * MIN }));
    expect([...focus.querySelectorAll('.session-bar button')].map(named)).toEqual(['Pause', 'End']);
    for (const root of [tending, focus]) expect(root.querySelector('.top > .session-bar > .bar-row')).not.toBeNull();
    // The banked breather is a cup and its minutes, in a place the row keeps while none is banked (ADR 0025, The breather; #386).
    const cup = tending.querySelector('.session-bar .bar-cup > .take-breather')!;
    expect([cup.querySelector('svg.cup')?.getAttribute('aria-hidden'), text(cup)]).toEqual(['true', '10 min']);
    expect(draw(seen()).querySelector('.session-bar .bar-cup')?.children).toHaveLength(0);
  });
});

describe('the Inspector with the map (#368)', () => {
  it('is one block in the map’s foot, a cell’s card or with none inspected the Heart’s (#573), with the side’s emblem in a cell at its left (#571)', () => {
    // Past the first sessions, so none of the tutorial's cards stands in its place (#507).
    const session = acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    const rest = draw({ ...session, history: [...session.history, ...session.history] });
    expect(rest.querySelector('.frame > main.hive + .map-foot > .inspector')?.getAttribute('data-rest')).toBe('true');
    expect(text(rest.querySelector('.inspector-head'))).toBe('Heart');
    // No cell of the map is marked for it, and it offers no beeline to the Heart.
    expect(rest.querySelector('svg.map .pointed, svg.map [aria-pressed="true"], .inspector button')).toBeNull();
    // It is outside the map's own box, so no cell is ever under it.
    expect(rest.querySelector('main.hive .inspector, svg.map .inspector')).toBeNull();
    const heart = draw(seen(), HEART);
    const block = heart.querySelector('.frame > main.hive + .map-foot > .inspector')!;
    expect(block.getAttribute('data-side')).toBe('heart');
    expect(text(block.querySelector('.inspector-head'))).toBe('Heart');
    expect(text(block.querySelector('.inspector-under'))).toBe('the hive’s · depth 0');
    const held = draw(seen(), '1,0').querySelector('.inspector')!;
    expect(held.getAttribute('data-side')).toBe('hive');
    // The emblem is drawing only: the line under the heading says the side.
    for (const card of [block, held]) {
      expect(card.querySelector('.cell-emblem[aria-hidden="true"] circle')).not.toBeNull();
    }
    // A Hero that leads the hive stands on its cells, and not on the Heart.
    const led: GameState = { ...seen(), hero: { id: 'warrior', slots: [], uses: {} } };
    expect(draw(led, '1,0').querySelector('.inspector .cell-emblem .hero-emblem')).not.toBeNull();
    expect(draw(led, HEART).querySelector('.inspector .cell-emblem .hero-emblem')).toBeNull();
    // The shell's cell: its sigil's strokes in it, and its hue handed to the card.
    const card = draw(seen(), '3,0').querySelector<HTMLElement>('.inspector')!;
    expect(card.getAttribute('data-side')).toBe('shell');
    expect(card.querySelectorAll('.cell-emblem .line path')).toHaveLength(lookOf(shellById('propylaia')).sigil.length);
    expect(card.style.getPropertyValue('--shell')).toBe(lookOf(shellById('propylaia')).hue);
  });

  it('writes what may be done on the cell beside its heading, in tending', () => {
    const root = draw(seen(), '1,0');
    expect([...root.querySelectorAll('.inspector .inspector-top .inspector-actions button')].map((b) => text(b))).toEqual(['Beeline']);
  });
});

describe('the tending panel by keyboard (#368)', () => {
  /** The group each control a keyboard reaches in the panel is in, in the order it reaches them. */
  const walk = (root: Element) => [...root.querySelectorAll<HTMLElement>('.column .panel :is(button, input, select)')].filter((c) => !(c as HTMLButtonElement).disabled).map((c) => c.closest('.group')?.getAttribute('aria-label') ?? 'foot');

  it('walks its groups in order, every control in its place in the document', () => {
    const s = seen('lilith');
    const root = draw({ ...s, buildings: { ...s.buildings, lodge: { level: 3 } } });
    const groups = walk(root);
    expect([...new Set(groups)]).toEqual(['Bees', 'Buildings']);
    // In one run each: the walk never leaves a group and comes back to it.
    expect(groups.filter((g, i) => g !== groups[i - 1])).toEqual(['Bees', 'Buildings']);
    // No control is taken out of the order, or put ahead of it.
    expect(root.querySelector('.column .panel [tabindex]')).toBeNull();
  });

  it('names every control a keyboard reaches', () => {
    const root = draw(seen('lilith'));
    for (const c of root.querySelectorAll('.column .panel :is(button, input)')) expect(c.getAttribute('aria-label') ?? text(c.closest('label') ?? c), c.outerHTML).toBeTruthy();
  });
});
