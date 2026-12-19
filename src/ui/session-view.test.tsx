// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, initialState, type GameState } from '../engine/engine';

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

const seen = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
/** Tending after an untimed half hour, its report dismissed: a breather banked, the hive some way on. */
const tended = (): GameState => acted(advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 30 * MIN), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
/** A 25-minute session on Writing, `played` minutes in. */
const inFocus = (played: number): GameState => advanceTo(acted(seen(), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }), played * MIN);

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const view = (root: Element) => root.querySelector('.column .panel.session-view');
const rows = (root: Element, group: string) => [...root.querySelectorAll(`.column .panel [aria-label="${group}"] .order`)].map((p) => text(p));
const line = (root: Element) => root.querySelector<HTMLElement>('main.hive > .session-line')!;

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
    expect(tending.room).toEqual(['svg.map', 'div.map-tools', 'div.session-line']);
    // Each mode is entered with no time played, so any difference is the mode's own.
    app.redraw(acted(s, { type: 'beginFocus', habit: null, minutes: 25, at: 30 * MIN }));
    expect(view(app.root)?.getAttribute('data-mode')).toBe('focus');
    expect(mapPlaces(app.root)).toEqual(tending);
    app.redraw(acted(s, { type: 'takeBreather', at: 30 * MIN }));
    expect(view(app.root)?.getAttribute('data-mode')).toBe('breather');
    expect(mapPlaces(app.root)).toEqual(tending);
    app.redraw(s);
    expect(view(app.root)).toBeNull();
    expect(mapPlaces(app.root)).toEqual(tending);
  });

  it('keeps the line’s room in the bivouac, empty, so the map’s box is the same there', () => {
    const fell = acted(advanceTo(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    const app = draw(acted(fell, { type: 'dismiss', at: 10 * MIN }, { type: 'swarm', at: 10 * MIN }));
    expect(app.root.querySelector('.frame[data-bivouac]')).not.toBeNull();
    expect(mapPlaces(app.root).room).toEqual(['svg.map', 'div.map-tools', 'div.session-line']);
    expect(text(line(app.root))).toBe('');
  });
});

describe('the session view (#370)', () => {
  it('holds the clock, large, with what it counts, the habit and the plan, in the panel’s box', () => {
    const app = draw(inFocus(10));
    const session = app.root.querySelector('.column .panel [aria-label="Session"]')!;
    expect(text(session.querySelector('.section-head'))).toBe('Session · Time left');
    expect(text(session.querySelector('.big-clock'))).toBe('15:00');
    // The same reading as the session's control, which is the timer and the pause.
    expect(text(app.root.querySelector('.session-bar [role="timer"]'))).toBe('15:00');
    expect(app.root.querySelectorAll('[role="timer"]')).toHaveLength(1);
    expect(rows(app.root, 'Session')).toEqual(['Habit · Writing ☽', 'Plan · 25 min · banks a 5 min breather']);
  });

  it('reads what the session has gained, built and lost, each row there from its first second', () => {
    const app = draw(inFocus(0));
    expect(rows(app.root, 'Gained')).toEqual(['Cells · 0 · ground 4 → 4', 'Honey · 0 · made', 'Bees · 0 · hatched']);
    expect(rows(app.root, 'Built')).toEqual(['Cell levels · 0', 'Buildings · 0', 'Building levels · 0']);
    expect(rows(app.root, 'Lost')).toEqual(['Cells · 0', 'Buildings · 0']);
    const first = [...app.root.querySelectorAll('.column .panel .order .name')].map((n) => text(n));
    app.redraw(inFocus(20));
    expect([...app.root.querySelectorAll('.column .panel .order .name')].map((n) => text(n))).toEqual(first);
    expect(rows(app.root, 'Gained')[1]).toMatch(/^Honey · [1-9][\d  ]* · made$/);
  });

  it('says so in overrun, on the clock’s word and on the line, which stays full', () => {
    const app = draw(inFocus(24));
    expect(Number(line(app.root).getAttribute('aria-valuenow'))).toBe(96);
    expect(line(app.root).hasAttribute('data-overrun')).toBe(false);
    app.redraw(inFocus(28));
    expect(text(app.root.querySelector('.column .panel [aria-label="Session"] .section-head'))).toBe('Session · Overrun');
    expect(text(app.root.querySelector('.big-clock'))).toBe('+3:00');
    expect(line(app.root).getAttribute('data-overrun')).toBe('true');
    expect(line(app.root).getAttribute('aria-valuenow')).toBe('100');
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('1');
    expect(text(line(app.root).querySelector('.length'))).toBe('overrun');
    app.redraw(inFocus(40));
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('1');
  });

  it('says paused while the session is paused, and elapsed in an untimed one, whose line has no length to fill', () => {
    const app = draw(acted(inFocus(10), { type: 'pause', at: 10 * MIN }));
    expect(text(app.root.querySelector('.column .panel [aria-label="Session"] .section-head'))).toBe('Session · Paused');
    app.redraw(advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 10 * MIN));
    expect(text(app.root.querySelector('.column .panel [aria-label="Session"] .section-head'))).toBe('Session · Elapsed');
    expect(text(app.root.querySelector('.big-clock'))).toBe('10:00');
    expect(rows(app.root, 'Session')).toEqual(['Habit · none', 'Plan · untimed · banks a 5 min breather']);
    expect(text(line(app.root).querySelector('.length'))).toBe('untimed');
    expect(line(app.root).hasAttribute('aria-valuenow')).toBe(false);
    expect(line(app.root).querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--run')).toBe('0');
  });

  it('is the breather’s in a breather: its clock, its length, and the line filling over it', () => {
    const s = acted(tended(), { type: 'takeBreather', at: 30 * MIN });
    const app = draw(s);
    const length = s.breather!.length;
    expect(text(app.root.querySelector('.column .panel [aria-label="Breather"] .section-head'))).toBe('Breather · Time left');
    expect(rows(app.root, 'Breather')[0]).toMatch(new RegExp(`^Length · ${Math.round(length / 60)} min · the hive plays ×[\\d.]+$`));
    expect(line(app.root).getAttribute('aria-label')).toBe('Breather');
    expect(line(app.root).getAttribute('aria-valuenow')).toBe('0');
    app.redraw(advanceTo(s, 30 * MIN + (length / 2) * 1000));
    expect(line(app.root).getAttribute('aria-valuenow')).toBe('50');
  });
});

describe('the session’s line in tending (#370)', () => {
  it('is there, empty, ruled for the plan, in the map’s room and out of its foot', () => {
    const app = draw(acted(seen(), { type: 'setPlan', habit: 'h1', length: 50, at: 0 }));
    const l = line(app.root);
    expect(l.closest('.map-foot')).toBeNull();
    expect(l.getAttribute('role')).toBe('progressbar');
    expect([l.getAttribute('data-mode'), l.getAttribute('aria-valuenow'), text(l.querySelector('.name')), text(l.querySelector('.length'))]).toEqual(['tending', '0', 'Session', '50 min']);
    // A tick each five minutes of the fifty.
    expect(l.querySelector<HTMLElement>('.rule')?.style.getPropertyValue('--gaps')).toBe('10');
    expect(l.querySelectorAll('button, [tabindex]')).toHaveLength(0);
  });
});
