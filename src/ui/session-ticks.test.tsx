// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { army, broodOf } from '../engine/ground.test-helper';
import { advanceTo, initialState, sessionTicks, type GameState } from '../engine/engine';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIN = 60_000;
const css = (name: string) => readFileSync(join(import.meta.dirname, name), 'utf8');

/** The App drawn for `state`, on the hive screen. */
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

const settle = () => new Promise((r) => setTimeout(r, 0));
/** A new game with 30 bees, 12 of them soldiers of its armoury. */
const seen = (): GameState => acted(advanceTo(army({ ...initialState(5), hive: { ...initialState(5).hive, ...broodOf(30) } }), 0), { type: 'seeOpening', at: 0 });
/** An untimed session half an hour in, the hive having taken some cells; one older change, from before version 25, kept with no cell. */
function playing(): GameState {
  const s = advanceTo(advanceTo(acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 0), 30 * MIN);
  const first = s.hive.changes.find((c) => c.step > s.session.from!.played)!;
  return { ...s, hive: { ...s.hive, changes: [{ step: first.step, won: false }, ...s.hive.changes] } };
}

const buttons = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('.session-line button.tick')];
const ring = (root: Element) => [...root.querySelectorAll('svg.map .tick-ring')].map((g) => g.getAttribute('data-tick-ring'));
const caption = (root: Element) => root.querySelector('.session-line .tick-caption')?.textContent ?? null;
async function fire(el: EventTarget, event: Event) {
  el.dispatchEvent(event);
  await settle();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a tick on the session’s line points to its cell (#400)', () => {
  it('rings its cell on the map and reads its side and time while pointed at, pins on a click until a click elsewhere or Escape, and is one stop the arrows walk', async () => {
    const s = playing();
    const ticks = sessionTicks(s);
    const kept = ticks.filter((t) => t.cell !== undefined);
    expect(kept.length).toBeGreaterThan(1);
    expect(kept.every((t) => t.won && s.map.cells[t.cell!]?.side === 'hive')).toBe(true);
    const app = draw(s);
    const root = app.root;
    // Every tick is drawn; the one kept with no cell takes no pointer.
    expect(root.querySelectorAll('.session-line .tick')).toHaveLength(ticks.length);
    expect(buttons(root)).toHaveLength(kept.length);
    expect(root.querySelector('.session-line span.tick[data-tick="lost"][aria-hidden="true"]')).not.toBeNull();
    expect(ring(root)).toEqual([]);

    // Pointed at with a mouse: its cell ringed, and what it reads over it, from the session's start.
    const [a, b] = buttons(root);
    const at = (i: number) => `${Math.floor(kept[i]!.at / 60)}:${String(Math.floor(kept[i]!.at) % 60).padStart(2, '0')}`;
    await fire(a!, new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(ring(root)).toEqual([kept[0]!.cell]);
    expect(caption(root)).toBe(`Gained · ${at(0)}`);
    expect(a!.getAttribute('aria-label')).toBe(`Gained · ${at(0)}`);
    await fire(a!, new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    expect([ring(root), caption(root)]).toEqual([[], null]);
    // A touch never points.
    await fire(a!, new PointerEvent('pointerenter', { pointerType: 'touch' }));
    expect(ring(root)).toEqual([]);

    // A click pins it: it stays when the pointer leaves, and through the next frame, paused too.
    await fire(b!, new MouseEvent('click', { bubbles: true }));
    expect(b!.getAttribute('aria-pressed')).toBe('true');
    expect(ring(root)).toEqual([kept[1]!.cell]);
    app.redraw(acted(s, { type: 'pause', at: 30 * MIN }));
    await settle();
    expect([ring(root), caption(root)]).toEqual([[kept[1]!.cell], `Gained · ${at(1)}`]);
    // Pointing at another shows that one over the pin, and leaving it goes back to the pin.
    await fire(a!, new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(ring(root)).toEqual([kept[0]!.cell]);
    await fire(a!, new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    expect(ring(root)).toEqual([kept[1]!.cell]);
    // A click elsewhere lets it go.
    await fire(root.querySelector('.map-tools')!, new PointerEvent('pointerdown', { bubbles: true }));
    expect([ring(root), b!.getAttribute('aria-pressed')]).toEqual([[], 'false']);
    // So does Escape.
    await fire(b!, new MouseEvent('click', { bubbles: true }));
    expect(ring(root)).toEqual([kept[1]!.cell]);
    await fire(document, new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ring(root)).toEqual([]);

    // By keyboard: one stop in the tab order, the arrows walk the ticks, Home and End go to the ends.
    expect(buttons(root).filter((t) => t.tabIndex === 0)).toHaveLength(1);
    const last = buttons(root).at(-1)!;
    expect(last.tabIndex).toBe(0);
    last.focus();
    await settle();
    await fire(last, new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(buttons(root)[0]);
    await fire(buttons(root)[0]!, new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(buttons(root)[1]);
    expect(buttons(root).map((t) => t.tabIndex).filter((i) => i === 0)).toHaveLength(1);
    expect(buttons(root)[1]!.tabIndex).toBe(0);
    // Focus by keyboard points, as a mouse does.
    expect(ring(root)).toEqual([kept[1]!.cell]);

    // The session over, no tick is left to point to, and nothing is ringed.
    app.redraw(acted(s, { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN }));
    await settle();
    expect([buttons(root), ring(root)]).toEqual([[], []]);
  });

  it('gives each tick a hit area wider and taller than its mark, and draws the ring in ink, drawn on and still under reduced motion', () => {
    const sheet = css('session-view.css');
    expect(sheet).toMatch(/\.session-line \.tick \{[^}]*width: 1\.25rem;[^}]*height: 1\.375rem;/);
    expect(sheet).toMatch(/\.map-key\) \.change-ring \.line \{\s*stroke: var\(--ink\);/);
    expect(css('map-motion.css')).toMatch(/prefers-reduced-motion: reduce\) \{[\s\S]*\.map \.tick-ring circle \{\s*animation: none;/);
  });
});
