// @vitest-environment happy-dom
/** The second hive on the screen (#602): its slot at the foot of Plan, its sheet, and the button and key that swap. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { acted } from '../engine/cadence.test-helper';
import { fallAndSwarm } from '../engine/climb.test-helper';
import { lastCell, lastHeart, withSecond } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import type { GameState } from '../engine/engine';
import { opened, playing as drawn, type Playing } from './panel-play.test-helper';

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const up: Playing[] = [];
const playing = (state: GameState): Playing => {
  const app = drawn(state);
  up.push(app);
  return app;
};
const settle = () => new Promise((r) => setTimeout(r, 0));
const named = (name: string) => [...document.querySelectorAll('button')].find((b) => text(b) === name || b.getAttribute('aria-label') === name);
const click = async (app: Playing, name: string) => {
  const button = named(name);
  if (!button) throw new Error(`no button ${name}`);
  button.click();
  await settle();
  app.pass(16);
};
const place = (app: Playing) => app.root.querySelector<HTMLButtonElement>('.second-place');
const openPlace = async (app: Playing) => {
  place(app)!.click();
  await settle();
  app.pass(16);
};
const sheet = () => document.querySelector('.second-sheet');
const state = (app: Playing) => app.host.state.value;

/** `state` in tending at 0, its Opening seen, with the habits of a game under way. */
const seen = (s: GameState): GameState => acted({ ...s, habits: opened().habits, clock: 0 }, { type: 'seeOpening', at: 0 });
/** In tending on Gamaliel after Lilith's fall, with `jelly` royal jelly. */
const tended = (jelly = 60): GameState => ({ ...seen(fallAndSwarm(lastCell())), jelly: D(jelly) });

afterEach(async () => {
  for (const app of up.splice(0)) render(null, app.root);
  document.body.innerHTML = '';
  await new Promise((r) => setTimeout(r, 60));
});

describe('the slot at the foot of Plan', () => {
  it('says its price, is bought on its sheet, begins a hive as planned, and then says which is at rest', async () => {
    const app = playing(tended());
    await click(app, 'Plan');
    expect(text(place(app))).toBe('Second hive 45 royal jelly');
    await openPlace(app);
    expect(text(sheet()!.querySelector('h2'))).toBe('A second hive');
    await click(app, 'Buy the slot · 45 royal jelly');
    // The sheet stays, on what is about to begin.
    expect(text(sheet()!.querySelector('h2'))).toBe('Begin a hive at Galleria');
    expect(text(place(app))).toBe('Second hive begin one');
    expect(state(app).jelly.toNumber()).toBe(15);
    await click(app, 'Begin');
    expect(sheet()).toBeNull();
    expect(state(app).ladder.shell).toBe('lilith');
    await click(app, 'Plan');
    expect(text(place(app))).toBe('Braula at rest');
  });

  it('can’t be bought with too little jelly, and is not there before a shell has fallen', async () => {
    const app = playing(tended(44));
    await click(app, 'Plan');
    await openPlace(app);
    expect((named('Buy the slot · 45 royal jelly') as HTMLButtonElement).disabled).toBe(true);
    expect(place(playing(opened()))).toBeNull();
  });

  it('sets the two side by side, with when they swap in a session, chosen in a session too', async () => {
    const app = playing(withSecond(tended(), 'lilith'));
    await click(app, 'Plan');
    await openPlace(app);
    expect([...sheet()!.querySelectorAll('.second-pair section')].map((x) => x.getAttribute('aria-label'))).toEqual(['Playing: Braula', 'At rest: Galleria']);
    const pressed = () => text(sheet()!.querySelector('.second-when [aria-pressed="true"]'));
    expect(pressed()).toBe('when the heart falls');
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });
    app.pass(16);
    await click(app, 'once every cell is taken');
    expect(pressed()).toBe('once every cell is taken');
    expect(state(app).second!.swapsAt).toBe('last');
    expect((named('Swap') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('swapping', () => {
  it('is one press on the map’s line, or the key s, in tending and not in a session', async () => {
    expect(playing(tended()).root.querySelector('.swap')).toBeNull();
    const app = playing(withSecond(tended(), 'lilith'));
    const swap = () => app.root.querySelector<HTMLButtonElement>('.swap')!;
    expect(swap().getAttribute('aria-label')).toBe('Swap to the hive at Galleria');
    await click(app, 'Swap to the hive at Galleria');
    expect([state(app).ladder.shell, swap().getAttribute('aria-label')]).toEqual(['lilith', 'Swap to the hive at Braula']);
    const press = async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true }));
      await settle();
      app.pass(16);
    };
    await press();
    expect(state(app).ladder.shell).toBe('gamaliel');
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });
    app.pass(16);
    expect(swap().disabled).toBe(true);
    await press();
    expect(state(app).ladder.shell).toBe('gamaliel');
  });

  it('by itself lets go of the cell selected and says so on the session’s line, the Goal having named where to', async () => {
    const app = playing(seen(withSecond(lastHeart(), 'gamaliel')));
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Galleria · then swap to Braula');
    app.selected.value = '8,0';
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });
    app.pass(2_000);
    expect(app.selected.value).toBeNull();
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Galleria is banished · now at Braula');
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Braula');
  });
});
