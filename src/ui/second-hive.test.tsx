// @vitest-environment happy-dom
/** The second hive on the screen (#602): its slot on the Queen's sheet and on the line over the map, Plan turned to it, the sheet of both, and the button and key that swap (#605); and that the hive has moved (#606). */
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

/** The cells on the line over the map, each by its name, the one marked starred. */
const slots = (app: Playing) => [...app.root.querySelectorAll('.hive-slots .slot')].map((b) => `${b.getAttribute('aria-label')}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`);
const foot = (app: Playing) => text(app.root.querySelector('.swarm-foot'));
const focus = (app: Playing) => app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });
const openQueen = async (app: Playing) => {
  await click(app, 'Plan');
  app.root.querySelector<HTMLButtonElement>('.queen-place .way-in')!.click();
  await settle();
  app.pass(16);
};

describe('the slot', () => {
  it('is bought on the Queen’s sheet, stands open on the line, and is filled from Plan', async () => {
    const app = playing(tended());
    expect(slots(app)).toEqual([]);
    await openQueen(app);
    await click(app, 'Second hive, 45 royal jelly');
    expect(state(app).jelly.toNumber()).toBe(15);
    expect(slots(app)).toEqual(['The hive at Braula, playing *', 'Plan a second hive']);
    await click(app, 'Plan it');
    expect(document.querySelector('.queen-sheet')).toBeNull();
    expect(slots(app)).toEqual(['The hive at Braula, playing', 'Plan a second hive *']);
    expect(text(app.root.querySelector('.tree-title'))).toBe('Plan your second hive');
    // Braula is the first hive's, so the shell below it is marked.
    expect(foot(app)).toContain('Galleria second hive');
    app.root.querySelector<SVGElement>('[data-tree-cell="gamaliel"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect((named('Mark Braula') as HTMLButtonElement).disabled).toBe(true);
    await click(app, 'Begin');
    expect(state(app).ladder.shell).toBe('lilith');
    expect(app.root.querySelector('svg.map')).not.toBeNull();
    expect(slots(app)).toEqual(['Swap to the hive at Braula', 'The hive at Galleria, playing *']);
  });

  it('turns Plan back to the next hive by the cell of the one that plays, and by leaving the page', async () => {
    const app = playing({ ...tended(), second: { hive: null, swapsAt: 'fall', slot: 0 } });
    const title = () => text(app.root.querySelector('.tree-title'));
    await click(app, 'Plan a second hive');
    expect(title()).toBe('Plan your second hive');
    await click(app, 'The hive at Braula, playing');
    expect(title()).toBe('Plan your next hive');
    expect(named('Begin')).toBeUndefined();
    await click(app, 'Plan a second hive');
    await click(app, 'Map');
    await click(app, 'Plan');
    expect(title()).toBe('Plan your next hive');
  });

  it('can’t be bought with too little jelly', async () => {
    const app = playing(tended(44));
    await openQueen(app);
    expect((named('Second hive, 45 royal jelly') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('the two side by side', () => {
  it('each is pressed to play it, with when they swap in a session, chosen in a session too', async () => {
    const app = playing(withSecond(tended(), 'lilith'));
    await click(app, 'The two hives');
    const hives = () => [...sheet()!.querySelectorAll<HTMLButtonElement>('.second-hive')];
    expect(hives().map((x) => `${text(x.querySelector('.second-word'))} ${text(x.querySelector('b'))}`)).toEqual(['Playing Braula', 'At rest Galleria']);
    hives()[1]!.click();
    await settle();
    app.pass(16);
    expect(sheet()).toBeNull();
    expect(state(app).ladder.shell).toBe('lilith');
    focus(app);
    app.pass(16);
    await click(app, 'The two hives');
    const pressed = () => text(sheet()!.querySelector('.second-when [aria-pressed="true"]'));
    expect(pressed()).toBe('when the heart falls');
    await click(app, 'once every cell is taken');
    expect(pressed()).toBe('once every cell is taken');
    expect(state(app).second!.swapsAt).toBe('last');
    // Each has kept its side (#611).
    expect(hives().map((x) => text(x.querySelector('.second-word')))).toEqual(['At rest', 'Playing']);
    expect(hives()[0]!.disabled).toBe(true);
  });
});

describe('swapping', () => {
  it('is one press on the map’s line, or the key s, in tending and not in a session', async () => {
    expect(slots(playing(tended()))).toEqual([]);
    const app = playing(withSecond(tended(), 'lilith'));
    expect(slots(app)).toEqual(['The hive at Braula, playing *', 'Swap to the hive at Galleria']);
    await click(app, 'Swap to the hive at Galleria');
    expect([state(app).ladder.shell, ...slots(app)]).toEqual(['lilith', 'Swap to the hive at Braula', 'The hive at Galleria, playing *']);
    // The player has just done it: nothing says the hive has moved.
    expect(app.root.querySelector('.moved')).toBeNull();
    const press = async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true }));
      await settle();
      app.pass(16);
    };
    await press();
    expect(state(app).ladder.shell).toBe('gamaliel');
    focus(app);
    app.pass(16);
    expect((named('Swap to the hive at Galleria') as HTMLButtonElement).disabled).toBe(true);
    await press();
    expect(state(app).ladder.shell).toBe('gamaliel');
  });

  it('by itself lets go of the cell selected and says so on the session’s line, the Goal having named where to', async () => {
    const app = playing(seen(withSecond(lastHeart(), 'gamaliel')));
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Galleria · then swap to Braula');
    app.selected.value = '8,0';
    focus(app);
    app.pass(2_000);
    expect(app.selected.value).toBeNull();
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Galleria is banished · now at Braula');
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Braula');
  });
});

describe('that the hive has moved', () => {
  /** Two minutes into a session in which Braula took over from Galleria, looked at from the Almanac. */
  const over = async () => {
    const app = playing({ ...seen(withSecond(lastHeart(), 'gamaliel')), history: tended().history });
    focus(app);
    app.pass(2_000);
    await click(app, 'Almanac');
    app.pass(125_000);
    await click(app, 'Hive');
    return app;
  };
  const moved = (app: Playing) => text(app.root.querySelector('.moved .moved-told'));

  it('is said under the map until it is closed, with why and how long ago', async () => {
    const app = await over();
    expect(moved(app)).toMatch(/^Now at Braula ?The heart of Galleria has fallen, so the other hive took over 2 min ago\. ?\d+ cells? there still to take, once swapped back\.$/);
    app.pass(60_000);
    expect(moved(app)).toContain('3 min ago');
    await click(app, 'Close');
    expect(moved(app)).toBeUndefined();
    app.pass(2_000);
    expect(moved(app)).toBeUndefined();
  });

  it('gives way to a cell pressed, and to the return report', async () => {
    const app = await over();
    app.root.querySelector<SVGElement>('[data-cell="0,0"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(moved(app)).toBeUndefined();
    const other = await over();
    other.host.dispatch({ type: 'endFocus', at: other.at() });
    other.pass(16);
    expect(moved(other)).toBeUndefined();
  });
});
