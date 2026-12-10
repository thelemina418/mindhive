// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { settle } from './marks';
import { advanceTo, apply, bees, HEART, initialState, type Action } from '../engine/engine';

const MIN = 60_000;

/**
 * The App drawn through a host on a fake clock, on the first screen with a
 * Study habit on ♃ (h1), on Lilith: Naamah falls in the first session's
 * first hour and a half (#308), and a fallen shell's hive hatches no more.
 */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(0, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Study', planet: 'Jupiter', at: 0 });
  const host = createHost(seen, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return {
    host,
    root,
    selected,
    at: () => t,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const orders = (root: Element) => root.querySelector('[aria-label="Orders"]')!;
const readouts = (root: Element) => [...orders(root).querySelectorAll('.order')].map((p) => text(p));
const control = (root: Element, name: string) => orders(root).querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the nurse in the app (spec 07, The kinds and the caste)', () => {
  it('shows the nurse dial once ♃ grants it, hatches nurses, draws them at the Heart and names them there', () => {
    const app = play();
    const send = (action: Action) => {
      app.host.dispatch(action);
      app.pass(16);
    };
    const session = (minutes: number) => {
      send({ type: 'beginFocus', habit: 'h1', minutes: 180, at: app.at() });
      app.pass(minutes * MIN);
      send({ type: 'endFocus', at: app.at() });
      send({ type: 'dismiss', at: app.at() });
    };
    // ♃ reaches level 3 at three hours.
    session(170);
    expect(control(app.root, 'More nurses')).toBeNull();
    expect(readouts(app.root).some((r) => r?.startsWith('Nurses'))).toBe(false);
    session(10);
    expect(readouts(app.root)).toContain('Nurses · 0% · hatching +0.0/min');
    // ♃'s Inspector names the grant.
    app.selected.value = 'Jupiter';
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Nurse · from level 3');
    for (let i = 0; i < 6; i++) {
      control(app.root, 'More nurses')!.click();
      app.pass(16);
    }
    expect(app.host.state.value.orders.nurses).toBe(30);
    session(60);
    const nurses = bees(app.host.state.value).nurses;
    expect(nurses).toBeGreaterThan(0);
    expect(readouts(app.root).find((r) => r?.startsWith('Nurses'))).toMatch(/^Nurses · 30% · hatching \+\d+\.\d\/min$/);
    expect(text(app.root.querySelector('.ledgers'))).toContain(`${nurses} nurses`);
    // The Heart's Inspector counts them.
    app.selected.value = HEART;
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p)).join(' | ')).toContain(`${nurses} nurses`);
    // Drawn at the Heart, as diamonds counted out in their own tiers.
    const s = app.host.state.value;
    const atHeart = settle(null, s, 0).marks.filter((m) => m.post === HEART && m.caste === 'nurse');
    expect(atHeart.reduce((n, m) => n + m.tier, 0)).toBe(nurses);
    expect(app.root.querySelectorAll(`.bee.nurse[data-post="${HEART}"]`).length).toBe(atHeart.length);
  });
});
