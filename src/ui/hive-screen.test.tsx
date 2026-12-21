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
  acted(advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const named = (el: Element) => el.getAttribute('aria-label') ?? text(el);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the top strip (#368)', () => {
  it('holds the honey with its rate, the bee count, the Goal, the screens and the session’s control, and nothing else', () => {
    const root = draw(after());
    expect([...root.querySelectorAll('.top > *, .top .standing > *')].map((e) => e.className)).toEqual(['standing', 'ledgers', 'goal', 'views', 'session-bar']);
    expect([...root.querySelectorAll('.top .ledger')].map((l) => l.getAttribute('data-slot'))).toEqual(['honey', 'bees']);
    // The bee count, and under it the caste mix as a small drawn bar with no words of its own (#386).
    expect(text(root.querySelector('.top [data-slot="bees"]'))).toMatch(/^Bees · \d+ · \+[\d.]+\/min$/);
    expect(root.querySelector('.top [data-slot="bees"] .mix-strip')?.getAttribute('aria-label')).toMatch(/^soldiers \d+, workers \d+/);
    expect(text(root.querySelector('.top [data-slot="honey"]'))).toMatch(/^Honey · [\d\s]+ · \+[\d.]+\/s$/);
    // The front's word, the Inspector and the planet row left it.
    expect(root.querySelector('.top [data-slot="front"], .top .inspector, .top .planet-row')).toBeNull();
    expect([...root.querySelectorAll('.top .views button')].map((b) => text(b))).toEqual(['Hive', 'Almanac', 'Grimoire']);
  });

  it('seats the screens after the fixed slots, so their arrival after the first session moves neither', () => {
    const order = (root: Element) => [...root.querySelectorAll('.top .standing > *')].map((e) => e.className);
    expect(order(draw(seen()))).toEqual(['ledgers', 'goal']);
    expect(order(draw(after()))).toEqual(['ledgers', 'goal', 'views']);
  });

  it('keeps the session’s control one block: Begin focus with the banked breather beside it in tending, the clock and End in a session', () => {
    const tending = draw(after());
    // The plan the session left (no habit, untimed) is written on Begin focus, with the mark that changes it.
    expect([...tending.querySelectorAll('.session-bar button')].map(named)).toEqual(['Take breather · 10 min', 'Begin focus', 'Change plan']);
    expect(text(tending.querySelector('.session-bar .begin .plan'))).toBe('No habit · untimed');
    const focus = draw(acted(after(), { type: 'beginFocus', habit: null, minutes: null, at: 50 * MIN }));
    expect([...focus.querySelectorAll('.session-bar button')].map(named)).toEqual(['Pause', 'End']);
    for (const root of [tending, focus]) expect(root.querySelector('.top > .session-bar > .bar-row')).not.toBeNull();
    // The banked breather is a cup and its minutes, in a place the row keeps while none is banked (ADR 0025, The breather; #386).
    const cup = tending.querySelector('.session-bar .bar-cup > .take-breather')!;
    expect([cup.querySelector('svg.cup')?.getAttribute('aria-hidden'), text(cup)]).toEqual(['true', '10 min']);
    expect(draw(seen()).querySelector('.session-bar .bar-cup')?.children).toHaveLength(0);
  });
});

describe('the Inspector with the map (#368)', () => {
  it('is one block in the map’s foot, blank or a cell’s card, with the side’s symbol on a plate at its left', () => {
    const blank = draw(seen());
    expect(blank.querySelector('.frame > main.hive + .map-foot > .inspector')?.getAttribute('data-empty')).toBe('true');
    // It is outside the map's own box, so no cell is ever under it.
    expect(blank.querySelector('main.hive .inspector, svg.map .inspector')).toBeNull();
    const heart = draw(seen(), HEART);
    const block = heart.querySelector('.frame > main.hive + .map-foot > .inspector')!;
    expect(block.getAttribute('data-side')).toBe('heart');
    expect(text(block.querySelector('.inspector-head'))).toBe('Heart');
    expect(text(block.querySelector('.inspector-under'))).toBe('the hive’s · depth 0');
    const held = draw(seen(), '1,0').querySelector('.inspector')!;
    expect(held.getAttribute('data-side')).toBe('hive');
    // The plate and the symbol behind the card are drawing only: the line under the heading says the side.
    for (const card of [block, held]) {
      expect(card.querySelector('.plate[aria-hidden="true"] svg circle')).not.toBeNull();
      expect(card.querySelector('.ghost[aria-hidden="true"] svg circle')).not.toBeNull();
    }
    // Her cell: her sigil's strokes on the plate, and her hue handed to the card.
    const hers = draw(seen(), '3,0').querySelector<HTMLElement>('.inspector')!;
    expect(hers.getAttribute('data-side')).toBe('shell');
    expect(hers.querySelectorAll('.plate svg path')).toHaveLength(lookOf(shellById('propylaia')).sigil.length);
    expect(hers.style.getPropertyValue('--her')).toBe(lookOf(shellById('propylaia')).hue);
  });

  it('writes what may be done on the cell beside its heading, in tending', () => {
    const root = draw(seen(), '1,0');
    expect([...root.querySelectorAll('.inspector .inspector-top .inspector-actions button')].map((b) => text(b))).toEqual(['Beeline']);
  });

  it('seats the planet row beside it once a planet grants an option', () => {
    expect(draw(seen()).querySelector('.planet-row')).toBeNull();
    // ♀ credited an hour and a half by hand: her level 2 grants the nectary. No play reaches it in a test's time.
    const s = seen();
    const root = draw({ ...s, planetTime: { ...s.planetTime, Venus: 5400 } });
    expect(root.querySelector('.map-foot > .inspector + .planet-row')).not.toBeNull();
  });
});

describe('the tending panel by keyboard (#368)', () => {
  /** The group each control a keyboard reaches in the panel is in, in the order it reaches them. */
  const walk = (root: Element) => [...root.querySelectorAll<HTMLElement>('.column .panel :is(button, input, select)')].filter((c) => !(c as HTMLButtonElement).disabled).map((c) => c.closest('.group')?.getAttribute('aria-label') ?? 'foot');

  it('walks Bees, then Front, then Build, then Strength, every control in its place in the document', () => {
    const root = draw(seen('lilith'));
    const groups = walk(root);
    expect([...new Set(groups)]).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    // In one run each: the walk never leaves a group and comes back to it.
    expect(groups.filter((g, i) => g !== groups[i - 1])).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    // No control is taken out of the order, or put ahead of it.
    expect(root.querySelector('.column .panel [tabindex]')).toBeNull();
  });

  it('names every control a keyboard reaches', () => {
    const root = draw(seen('lilith'));
    for (const c of root.querySelectorAll('.column .panel :is(button, input)')) expect(c.getAttribute('aria-label') ?? text(c.closest('label') ?? c), c.outerHTML).toBeTruthy();
  });
});

describe('the Build group’s build-up order (#368)', () => {
  it('keeps a building at its top level its row, read as at its top, and its cell’s reading in the Inspector (#407)', () => {
    // Two nurseries set by hand, one built to its top: play takes a session's building to reach it.
    const s = seen();
    const built: GameState = { ...s, buildings: { '1,0': 'nursery', '0,1': 'nursery' }, buildingLevels: { '1,0': { level: 5, work: 0 } }, strength: { ...s.strength, propolis: 1 } };
    const root = draw(built, '1,0');
    expect([...root.querySelectorAll('.building-levels .building-level')].map((p) => p.getAttribute('aria-label'))).toEqual(['nursery · level 5 of 5 · top', 'nursery · level 1 of 5 · work 0/300 · 600 honey']);
    expect(root.querySelector('[aria-label="Order a level for the nursery at 1,0"]')).toBeNull();
    expect(text(root.querySelector('.inspector .inspector-head'))).toBe('Nurserylevel 5 of 5');
    expect(text(root.querySelector('.inspector .inspector-more'))).toBe('Givesroom for 15 nurses');
  });
});
