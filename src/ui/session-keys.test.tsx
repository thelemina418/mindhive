// @vitest-environment happy-dom
/** The keys of the session, the orders and the crossroads' sheets (spec 02, Keys), drawn through the App. The rest are `hive-keys.test.tsx`'s. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { STORIES, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { allWon } from '../engine/heroes.test-helper';
import { untimedSession } from '../engine/climb.test-helper';
import { D } from '../engine/num';
import { opened, playing as drawn, type Playing } from './panel-play.test-helper';
import { busy } from './pointing.test-helper';

/** The App drawn, and taken down after the test: its keys are the document's. */
const up: Playing[] = [];
const playing = (state: GameState): Playing => {
  const app = drawn(state);
  up.push(app);
  return app;
};
const settle = () => new Promise((r) => setTimeout(r, 0));
/** A key pressed where focus is, as a browser sends it, and whether it was used. */
async function press(app: Playing, key: string, more: KeyboardEventInit = {}): Promise<boolean> {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
  (document.activeElement ?? document.body).dispatchEvent(e);
  await settle();
  app.pass(16);
  return e.defaultPrevented;
}
/** Lilith's ground with honey for whatever is asked of it, no arms at work. */
const rich = (): GameState => ({ ...busy(), honey: D(1e9) });
const focusing = (): Playing => {
  const app = playing({ ...rich(), habits: opened().habits });
  app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: app.at() });
  app.pass(16);
  return app;
};

afterEach(async () => {
  for (const app of up.splice(0)) render(null, app.root);
  document.body.innerHTML = '';
  // An app's last effects, and the focus a dialog gives back, run after its frame: before the next test's.
  await new Promise((r) => setTimeout(r, 60));
});

describe('the keys of the session', () => {
  const mode = (app: Playing) => app.host.state.value.session;
  const planned = (): GameState => ({ ...rich(), habits: opened().habits, history: untimedSession(rich(), 0, 10 * 60_000).history });

  it('g opens the plan where there is none, and begins on one; then pauses and goes on; Shift g ends', async () => {
    const app = playing({ ...rich(), habits: opened().habits });
    await press(app, 'g');
    expect(app.root.querySelector('.begin-focus')).not.toBeNull();
    await press(app, 'Escape');
    app.host.dispatch({ type: 'setPlan', planet: 'Moon', habit: 'h1', length: 25, at: app.at() });
    app.pass(16);
    await press(app, 'g');
    expect([mode(app).mode, mode(app).paused]).toEqual(['focus', false]);
    await press(app, 'g');
    expect(mode(app).paused).toBe(true);
    await press(app, 'g');
    expect(mode(app).paused).toBe(false);
    expect(await press(app, 'g', { repeat: true })).toBe(false);
    await press(app, 'G', { shiftKey: true });
    expect(mode(app).mode).toBe('tending');
    expect(app.root.querySelector('.report')).not.toBeNull();
  });

  it('n changes the plan in tending, on any screen, and does nothing in a session', async () => {
    const app = playing(planned());
    await press(app, 'e');
    await press(app, 'n');
    expect(app.root.querySelector('.begin-focus')).not.toBeNull();
    const busyOne = focusing();
    expect(await press(busyOne, 'n')).toBe(false);
  });

  it('z takes the breather once one is banked, and Shift g returns from it', async () => {
    const app = playing(planned());
    expect(await press(app, 'z')).toBe(false);
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: app.at() });
    app.pass(25 * 60_000);
    app.host.dispatch({ type: 'endFocus', at: app.at() });
    app.host.dispatch({ type: 'dismiss', at: app.at() });
    app.pass(16);
    await press(app, 'z');
    expect(mode(app).mode).toBe('breather');
    await press(app, 'G', { shiftKey: true });
    expect(mode(app).mode).toBe('tending');
  });
});

describe('the keys of the orders and the crossroads’ sheets', () => {
  /** Led by the Warrior, the Gate passed. */
  const led = (): GameState => {
    const s = rich();
    const won = { ...allWon(s), history: untimedSession(s, 0, 10 * 60_000).history, told: STORIES, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia' as const, vow: 0, credited: 0 }] } };
    const slots = [{ ability: 'warCry' as const, form: 'plain' as const }, { ability: 'quarry' as const, form: 'plain' as const }];
    return acted(won, { type: 'lead', hero: 'warrior', slots, at: 0 });
  };

  it('a goes round the aims that may be set, and Shift the other way', async () => {
    const app = playing(rich());
    const aim = () => app.host.state.value.orders.aim;
    const was = aim();
    await press(app, 'a');
    const next = aim();
    expect(next).not.toBe(was);
    await press(app, 'A', { shiftKey: true });
    expect(aim()).toBe(was);
  });

  it('t stops at the thorns, and goes past them', async () => {
    const app = playing(rich());
    await press(app, 't');
    expect(app.host.state.value.orders.limit).toBe('thorns');
    await press(app, 't');
    expect(app.host.state.value.orders.limit).toBeNull();
  });

  it('j sets off the first ability, and one that asks for a cell takes the Inspector’s', async () => {
    const app = playing(led());
    await press(app, 'j');
    expect(Object.keys(app.host.state.value.hero!.uses)).toEqual(['warCry']);
    await press(app, 'f');
    await press(app, 'k');
    expect(Object.keys(app.host.state.value.hero!.uses).sort()).toEqual(['quarry', 'warCry']);
    expect(await press(app, 'l')).toBe(false);
  });

  it('i opens the Hero, and u and o the crossroads’ sheets from the map', async () => {
    const app = playing(led());
    await press(app, 'i');
    expect(app.root.querySelector('.hero-sheet')).not.toBeNull();
    await press(app, 'Escape');
    await press(app, 'u');
    expect([app.view.value, app.root.querySelector('.queen-sheet') !== null]).toEqual(['crossroads', true]);
    await press(app, 'Escape');
    await press(app, 'm');
    await press(app, 'o');
    expect([app.view.value, app.root.querySelector('.the-tree') !== null]).toEqual(['crossroads', true]);
  });

  it('none of them acts in a session, nor before what it is for', async () => {
    const app = focusing();
    const was = app.host.state.value.orders;
    for (const k of ['a', 't', 'j']) await press(app, k);
    expect(app.host.state.value.orders).toBe(was);
    for (const k of ['i', 'u', 'o', 'j']) expect(await press(app, k), k).toBe(false);
  });
});
