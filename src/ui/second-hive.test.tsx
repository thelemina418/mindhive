// @vitest-environment happy-dom
/** The second hive on the screen (#602): the old comb that is its slot, and on the line over the map, the crossroads turned to it (#648), and the button and key that swap (#605); and that the hive has moved (#606). */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { acted } from '../engine/cadence.test-helper';
import { fallAndSwarm } from '../engine/climb.test-helper';
import { lastCell, lastHeart, withSecond } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { STORIES, type GameState } from '../engine/engine';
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
/** The Queen's sheet opened from the crossroads, whatever it says is within reach. */
const toQueen = async (app: Playing) => {
  app.root.querySelector<HTMLButtonElement>('.queen-place .way-in')!.click();
  await settle();
  app.pass(16);
};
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

/** The places on the line over the map, each by its name, the one marked starred. */
const slots = (app: Playing) => [...app.root.querySelectorAll('.hive-slots .slot')].map((b) => `${b.getAttribute('aria-label')}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`);
/** The hives at the crossroads' head, each by its shell, the one planned starred. */
const planned = (app: Playing) => [...app.root.querySelectorAll('.planned')].map((b) => `${text(b.querySelector('b'))}${b.getAttribute('aria-pressed') === 'true' ? ' *' : ''}`);
const foot = (app: Playing) => text(app.root.querySelector('.swarm-foot'));
const focus = (app: Playing) => app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });

describe('the slot', () => {
  it('is the old comb restored on the Queen’s sheet (#693), stands empty on the line, and is filled from the crossroads', async () => {
    const app = playing(tended());
    // One hive has its cell on the row too (#648).
    expect(slots(app)).toEqual(['Crossroads', 'The hive at Braula, playing *']);
    await click(app, 'Crossroads');
    await toQueen(app);
    await click(app, 'Restore the old comb, 45 royal jelly');
    expect(state(app).jelly.toNumber()).toBe(15);
    expect(slots(app)).toEqual(['Crossroads *', 'The hive at Braula, playing', 'Second hive, not begun']);
    // The sheet has closed, and the crossroads are turned to the hive to begin.
    expect(app.root.querySelector('.queen-sheet')).toBeNull();
    expect(planned(app)).toEqual(['Braula', 'Second hive *']);
    expect(text(app.root.querySelector('.crossroads-shell'))).toMatch(/^Begins at ?Galleria/);
    // Braula is the first hive's, so the shell below it is marked.
    expect(foot(app)).toContain('Galleria second hive');
    await click(app, 'The Oak choose where it begins');
    app.root.querySelector<SVGElement>('[data-tree-cell="gamaliel"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect((named('Mark Braula') as HTMLButtonElement).disabled).toBe(true);
    await click(app, 'Begin');
    expect(state(app).ladder.shell).toBe('lilith');
    expect(app.root.querySelector('svg.map')).not.toBeNull();
    expect(slots(app)).toEqual(['Crossroads', 'Swap to the hive at Braula', 'The hive at Galleria, playing *']);
  });

  it('opens the crossroads on the hive to begin, which turn back to the one that plays there, and by leaving them', async () => {
    const app = playing({ ...tended(), second: { hive: null, swapsAt: 'fall', slot: 0 } });
    await click(app, 'Second hive, not begun');
    expect(planned(app)).toEqual(['Braula', 'Second hive *']);
    app.root.querySelector<HTMLButtonElement>('.planned')!.click();
    await settle();
    app.pass(16);
    expect(planned(app)).toEqual(['Braula *', 'Second hive']);
    expect(named('Begin')).toBeUndefined();
    await click(app, 'Second hive, not begun');
    await click(app, 'The hive at Braula, playing');
    expect(app.root.querySelector('svg.map')).not.toBeNull();
    await click(app, 'Crossroads');
    expect(planned(app)).toEqual(['Braula *', 'Second hive']);
  });

  it('is told of once restored, and said plainly before', async () => {
    const app = playing({ ...tended(), told: STORIES.filter((id) => id !== 'comb') });
    await click(app, 'Crossroads');
    await toQueen(app);
    expect(text(app.root.querySelector('.queen-sheet .old-comb'))).toMatch(/^The old comb“I hung this one.*Keeps a second hive/);
    await click(app, 'Restore the old comb, 45 royal jelly');
    expect(text(app.root.querySelector('.story .plate-says'))).toContain('Two homes, little one');
    await click(app, 'Continue');
    expect(app.root.querySelector('.story')).toBeNull();
    expect(planned(app)).toEqual(['Braula', 'Second hive *']);
  });

  it('can’t be bought with too little jelly', async () => {
    const s = tended(44);
    const app = playing({ ...s, ladder: { ...s.ladder, defeats: [{ ...s.ladder.defeats[0]!, shell: 'propylaia' }, ...s.ladder.defeats] } });
    await click(app, 'Crossroads');
    await toQueen(app);
    expect((named('Restore the old comb, 45 royal jelly') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('the two at the crossroads (#648)', () => {
  it('each is pressed to plan it, which stays there, with when they swap in a session, chosen in a session too', async () => {
    const app = playing(withSecond(tended(), 'lilith'));
    await click(app, 'Crossroads');
    expect(planned(app)).toEqual(['Braula *', 'Galleria']);
    const pick = () => [...app.root.querySelectorAll<HTMLButtonElement>('.planned')];
    pick()[1]!.click();
    await settle();
    app.pass(16);
    // Each has kept its side (#611), and only the shell of the one planned is shown.
    expect(planned(app)).toEqual(['Braula', 'Galleria *']);
    expect(text(app.root.querySelector('.road-name'))).toBe('Galleria');
    expect(state(app).ladder.shell).toBe('lilith');
    focus(app);
    app.pass(16);
    expect(pick()[0]!.disabled).toBe(true);
    const when = app.root.querySelector<HTMLSelectElement>('.hives-when select')!;
    expect(when.value).toBe('fall');
    when.value = 'last';
    when.dispatchEvent(new Event('change', { bubbles: true }));
    expect(state(app).second!.swapsAt).toBe('last');
  });

  it('are not there with one hive and no slot: there is nothing to choose', async () => {
    const app = playing(tended());
    await click(app, 'Crossroads');
    expect(app.root.querySelector('.hives')).toBeNull();
  });

  it('are left for the map by a hive’s cell on the row, the one at rest swapped in', async () => {
    const app = playing(withSecond(tended(), 'lilith'));
    await click(app, 'Crossroads');
    await click(app, 'Swap to the hive at Galleria');
    expect(state(app).ladder.shell).toBe('lilith');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('lilith');
  });
});

describe('round the places by q (#650)', () => {
  const press = async (app: Playing, key = 'q', shiftKey = false) => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }));
    await settle();
    app.pass(16);
    return [app.view.value, state(app).ladder.shell].join(' ');
  };

  it('goes the way the row is drawn, swapping as it comes to the hive at rest', async () => {
    const app = playing(withSecond(tended(), 'lilith'));
    expect([await press(app), await press(app), await press(app), await press(app)]).toEqual(['hive lilith', 'crossroads lilith', 'hive gamaliel', 'hive lilith']);
    expect(await press(app, 'Q', true)).toBe('hive gamaliel');
    // In a session the two may not swap, so the one at rest is passed over.
    focus(app);
    app.pass(16);
    expect([await press(app), await press(app)]).toEqual(['crossroads gamaliel', 'hive gamaliel']);
  });

  it('stops at an empty slot, which is the crossroads for the hive to begin, and goes on from there', async () => {
    const app = playing(tended());
    await click(app, 'Crossroads');
    await toQueen(app);
    await click(app, 'Restore the old comb, 45 royal jelly');
    expect(planned(app)).toEqual(['Braula', 'Second hive *']);
    expect(await press(app)).toBe('crossroads gamaliel');
    expect(planned(app)).toEqual(['Braula *', 'Second hive']);
  });
});

describe('swapping', () => {
  it('is one press on the map’s line, or the key s, in tending and not in a session', async () => {
        const app = playing(withSecond(tended(), 'lilith'));
    expect(slots(app)).toEqual(['Crossroads', 'The hive at Braula, playing *', 'Swap to the hive at Galleria']);
    await click(app, 'Swap to the hive at Galleria');
    expect([state(app).ladder.shell, ...slots(app)]).toEqual(['lilith', 'Crossroads', 'Swap to the hive at Braula', 'The hive at Galleria, playing *']);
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
