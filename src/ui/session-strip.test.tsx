// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { army, broodOf, lastCell, withSecond } from '../engine/ground.test-helper';
import { advanceTo, bees, initialState, sessionCells, type GameState } from '../engine/engine';

const MIN = 60_000;

/** The App drawn for `state`; `redraw` draws it again for a new state, in the same App, as a host's frame does. */
function draw(first: GameState) {
  const state = signal(first);
  const root = document.createElement('div');
  document.body.append(root);
  const app = <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />;
  render(app, root);
  return {
    root,
    redraw(next: GameState) {
      state.value = next;
      render(app, root);
    },
  };
}

/** A new game with 30 bees, 12 of them soldiers of its armoury. */
const seen = (): GameState => acted(advanceTo(army({ ...initialState(5), hive: { ...initialState(5).hive, ...broodOf(30) } }), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
/** Tending after an untimed half hour, its report dismissed: a breather banked, the hive some way on. */
const tended = (): GameState => acted(advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 30 * MIN), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
/** A 25-minute session on Writing, `played` minutes in. */
const inFocus = (played: number): GameState => advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }), played * MIN);

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
/** The mode the panel is drawn in. */
const panelMode = (root: Element) => root.querySelector('.column .panel')?.getAttribute('data-mode');
const bar = (root: Element) => root.querySelector('.top .session-bar')!;
/** What the session has gained and lost, as the strip reads it. */
/** The session's cells gained and lost, under the session's line. */
const cells = (root: Element) => [...line(root).querySelectorAll('.changes .change')].map((p) => text(p));
const line = (root: Element) => root.querySelector<HTMLElement>('main.hive > .session-line')!;
/** The progress bar the session's line is. */
const meter = (root: Element) => line(root).querySelector<HTMLElement>('.rule > [role="progressbar"]')!;

/**
 * Where everything on the map stands, as the page would lay it out: the
 * map's own frame, each cell's place and ground, each bee's place, every mark
 * drawn in a cell; and what stands round the map in its room, in order.
 */
function mapPlaces(root: Element) {
  const map = root.querySelector('svg.map')!;
  const attrs = (el: Element, ...names: string[]) => names.map((n) => el.getAttribute(n));
  return {
    room: [...root.querySelector('main.hive')!.children].map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class')?.split(' ')[0]}`),
    frame: attrs(map, 'viewBox', 'class', 'style', 'preserveAspectRatio'),
    cells: [...map.querySelectorAll('[data-cell]')].map((g) => [...attrs(g, 'data-cell', 'transform', 'class'), g.innerHTML]),
    grounds: [...map.querySelectorAll('.ground')].map((g) => attrs(g, 'points', 'transform', 'd')),
    bees: [...map.querySelectorAll('.bee')].map((g) => attrs(g, 'data-mark', 'transform', 'class')),
    front: map.querySelector('.front-marks')?.innerHTML ?? null,
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the map through tending, focus and a breather (#370)', () => {
  it('moves nothing on the map from tending to focus to a breather and back to tending', () => {
    const s = tended();
    const app = draw(s);
    const tending = mapPlaces(app.root);
    expect(tending.cells.length).toBeGreaterThan(10);
    expect(tending.bees.length).toBeGreaterThan(0);
    expect(tending.room).toEqual(['div.watch', 'div.map-row', 'div.map-tools', 'div.session-line']);
    // Each mode is entered with no time played, so any difference is the mode's own.
    app.redraw(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 30 * MIN }));
    expect(panelMode(app.root)).toBe('focus');
    expect(mapPlaces(app.root)).toEqual(tending);
    app.redraw(acted(s, { type: 'takeBreather', at: 30 * MIN }));
    expect(panelMode(app.root)).toBe('breather');
    // A falling cell's time is in real seconds, half as many as the hive plays twice as fast (#528): the one mark that differs.
    const untimed = (places: ReturnType<typeof mapPlaces>) => JSON.parse(JSON.stringify(places).replace(/>\d+[mh]?</g, '><')) as unknown;
    expect(untimed(mapPlaces(app.root))).toEqual(untimed(tending));
    app.redraw(s);
    expect(panelMode(app.root)).toBe('tending');
    expect(mapPlaces(app.root)).toEqual(tending);
  });
});

describe('the time played in this attempt (#471)', () => {
  const played = (root: Element) => text(root.querySelector('.map-tools > .played'));

  it('stands before Fit on the map’s line from its first minute, in tending and as a session runs, and is the other hive’s own once it takes over', () => {
    const app = draw(seen());
    expect(played(app.root)).toBeUndefined();
    app.redraw(inFocus(12));
    expect(played(app.root)).toBe('12 min in the Gate');
    expect(app.root.querySelector('.played')?.nextElementSibling?.classList.contains('fit')).toBe(true);
    const s = tended();
    app.redraw({ ...s, hive: { ...s.hive, played: 13_140 } });
    expect(played(app.root)).toBe('3h 39m in the Gate');
    // Lilith falls in the session's first second, and the other hive plays the rest of it on Gamaliel.
    const over = acted(advanceTo(withSecond(lastCell(), 'gamaliel'), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    app.redraw(advanceTo(over, 10 * MIN));
    expect(played(app.root)).toBe('10 min in Braula');
  });
});

describe('a session on the strip (ADR 0025, Focus keeps the panel; #386)', () => {
  it('has the screen’s one clock, with the habit, its planet and the plan once, in the session’s control', () => {
    const app = draw(inFocus(10));
    expect(app.root.querySelectorAll('[role="timer"]')).toHaveLength(1);
    expect(text(bar(app.root).querySelector('[role="timer"]'))).toBe('15:00');
    // No second clock, in the panel or on the session's line, and the plan written nowhere else. The next bee's time in the Bees group's head (spec #400) is a time to a bee, not a clock.
    const panel = app.root.querySelector('.column .panel')!.cloneNode(true) as Element;
    expect(panel.querySelector('.next-bee')?.textContent).toMatch(/^next in \d+:\d\d$/);
    panel.querySelector('.next-bee')!.remove();
    expect(panel.textContent).not.toMatch(/\d:\d\d/);
    expect(line(app.root).textContent).not.toMatch(/\d:\d\d/);
    expect([...app.root.querySelectorAll('.plan')].map((p) => text(p))).toEqual(['☽ Writing · 25 min']);
    expect(app.root.querySelector('.frame')?.textContent).not.toContain('Writing');
    // A long name is the part that clips: the planet's symbol stands before it and the length after it, apart.
    expect([...bar(app.root).querySelectorAll('.plan > *')].map((p) => [p.className, p.textContent])).toEqual([['rest', '☽ '], ['what', 'Writing'], ['rest', ' · 25 min']]);
  });

  it('reads the cells gained and lost on the session’s line, there from the first second, and leaves the strip to the clock and the plan', () => {
    const app = draw(inFocus(0));
    expect(cells(app.root)).toEqual(['0 gained', '0 lost']);
    // The full tally is the report's; the strip keeps the clock, the plan and End.
    expect([...bar(app.root).querySelectorAll('.bar-row > *')].map((el) => el.className)).toEqual(['bar-side', 'bar-main']);
    app.redraw(advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 30 * MIN));
    expect(cells(app.root)[0]).toMatch(/^([2-9]|\d\d) gained$/);
    expect(cells(app.root)[1]).toBe('0 lost');
  });

  it('counts one cell', () => {
    const one = Array.from({ length: 40 }, (_, m) => advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), m * MIN)).find((s) => sessionCells(s).gained === 1);
    expect(one).toBeDefined();
    expect(cells(draw(one!).root)[0]).toBe('1 gained');
  });

  it('says so in overrun, on the clock and on the line, which stays full', () => {
    const app = draw(inFocus(24));
    expect(Number(meter(app.root).getAttribute('aria-valuenow'))).toBe(96);
    expect(line(app.root).hasAttribute('data-overrun')).toBe(false);
    app.redraw(inFocus(28));
    expect(text(bar(app.root).querySelector('[role="timer"]'))).toBe('+3:00');
    expect(line(app.root).getAttribute('data-overrun')).toBe('true');
    expect(meter(app.root).getAttribute('aria-valuenow')).toBe('100');
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('1');
    expect(text(line(app.root).querySelector('.length'))).toBe('overrun');
    app.redraw(inFocus(40));
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('1');
  });

  it('holds the clock while paused, its button then `Resume`, and counts an untimed session up, whose line has no length to fill', () => {
    const app = draw(acted(inFocus(10), { type: 'pause', at: 10 * MIN }));
    expect(bar(app.root).getAttribute('data-mode')).toBe('paused');
    expect(bar(app.root).querySelector('button.clock')?.getAttribute('aria-label')).toBe('Resume');
    expect(text(bar(app.root).querySelector('[role="timer"]'))).toBe('15:00');
    app.redraw(advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 10 * MIN));
    expect(text(bar(app.root).querySelector('[role="timer"]'))).toBe('10:00');
    expect(text(bar(app.root).querySelector('.plan'))).toBe('☉ Sun · untimed');
    expect(text(line(app.root).querySelector('.length'))).toBe('untimed');
    expect(meter(app.root).hasAttribute('aria-valuenow')).toBe(false);
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('0');
  });

  it('is the breather’s in a breather: the mode named, its clock, the cells since it was taken, `Return early`, and the line filling over it', () => {
    const s = acted(tended(), { type: 'takeBreather', at: 30 * MIN });
    const app = draw(s);
    const length = s.breather!.length;
    expect(bar(app.root).getAttribute('data-mode')).toBe('breather');
    expect(text(bar(app.root).querySelector('.mode'))).toBe('Breather · hive ×2');
    expect(app.root.querySelectorAll('[role="timer"]')).toHaveLength(1);
    expect(text(bar(app.root).querySelector('[role="timer"]'))).toBe(`${Math.round(length / 60)}:00`);
    expect(cells(app.root)).toEqual(['0 gained', '0 lost']);
    expect([...bar(app.root).querySelectorAll('button')].map((b) => text(b))).toEqual(['Return early']);
    expect(meter(app.root).getAttribute('aria-label')).toBe('Breather');
    expect(text(line(app.root).querySelector('.length'))).toBe(`${Math.round(length / 60)} min`);
    expect(meter(app.root).getAttribute('aria-valuenow')).toBe('0');
    app.redraw(advanceTo(s, 30 * MIN + (length / 2) * 1000));
    expect(meter(app.root).getAttribute('aria-valuenow')).toBe('50');
  });
});

describe('the mix of castes on the strip (ADR 0025, Focus keeps the panel; #386)', () => {
  const strip = (root: Element) => root.querySelector('.top .ledger[data-slot="bees"] .mix-strip');
  const segments = (root: Element) => [...strip(root)!.querySelectorAll<HTMLElement>('.mix-seg')].map((el) => [el.getAttribute('data-caste'), Number(el.style.flexGrow)]);

  it('is a small bar under the bee count, a segment a caste as wide as its share, read out in words', () => {
    const s = tended();
    const b = bees(s);
    const app = draw(s);
    expect(strip(app.root)?.getAttribute('role')).toBe('img');
    expect(strip(app.root)?.getAttribute('aria-label')).toBe(`soldiers ${b.soldiers}, workers ${b.workers}`);
    expect(segments(app.root)).toEqual([['soldiers', b.soldiers], ['workers', b.workers]]);
    // The count is still the slot's figure, read first.
    expect(text(app.root.querySelector('.top .ledger[data-slot="bees"] .figure'))).toBe(String(b.total));
  });

  it('is there in tending, in focus and in a breather alike, and on the first tending after a swarm', () => {
    const s = tended();
    const app = draw(s);
    app.redraw(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 30 * MIN }));
    expect(strip(app.root)).not.toBeNull();
    app.redraw(acted(s, { type: 'takeBreather', at: 30 * MIN }));
    expect(strip(app.root)).not.toBeNull();
    const fell = acted(advanceTo(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    expect(strip(draw(acted(fell, { type: 'dismiss', at: 10 * MIN })).root)).not.toBeNull();
  });
});

describe('the session’s line in tending (#370)', () => {
  it('is there, empty, ruled for the plan, in the map’s room and out of its foot', () => {
    const app = draw(acted(seen(), { type: 'setPlan', planet: 'Moon', habit: 'h1', length: 50, at: 0 }));
    const l = line(app.root);
    expect(l.closest('.map-foot')).toBeNull();
    expect([l.getAttribute('data-mode'), meter(app.root).getAttribute('aria-valuenow'), text(l.querySelector('.name')), text(l.querySelector('.length'))]).toEqual(['tending', '0', 'Session', '50 min']);
    // A tick each five minutes of the fifty.
    expect(l.querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--gaps')).toBe('10');
    expect(l.querySelectorAll('button, [tabindex]')).toHaveLength(0);
  });
});
