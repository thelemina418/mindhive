// @vitest-environment happy-dom
/** The Settings' sheet, opened from the top strip on every screen, from the first on (spec 03, Settings and saves; #543), drawn through the App. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { COPY_AFTER, copiedAt } from './copies';
import { meetNotes, notesSeen } from './notesSeen';
import { RELEASES } from './patchNotes';

const MIN = 60_000;

/** A new game on its first screen: the Opening seen, nothing begun, the Almanac not there yet. */
const first = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });

/** The App on the hive screen over a live state, every action applied to it. */
async function playing(start: GameState = first()) {
  const state: Signal<GameState> = signal(start);
  const clearSave = vi.fn((_: boolean) => {});
  const dispatch = (a: Action) => void (state.value = apply(state.value, a));
  const root = document.createElement('div');
  document.body.append(root);
  const settle = () => new Promise((done) => setTimeout(done, 0));
  render(
    <App state={state} dispatch={dispatch} now={() => state.value.clock ?? 0} view={signal<View>('hive')} selected={signal(null)} saves={{ exportText: () => '', importText: () => true, clearSave }} />,
    root,
  );
  const click = async (el: Element | null | undefined) => {
    if (!el) throw new Error('no such control');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await settle();
  };
  const sheet = () => document.querySelector('[role="dialog"][aria-label="Settings"]');
  /** A setting's ways, each with whether it is the one chosen. */
  const ways = (name: string) => {
    const group = [...sheet()!.querySelectorAll('[role="group"]')].find((g) => document.getElementById(g.getAttribute('aria-labelledby')!)?.textContent === name)!;
    return [...group.querySelectorAll('button')];
  };
  const app = {
    root,
    state,
    clearSave,
    press: (name: string) => click([...sheet()!.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)),
    sheet,
    open: () => click(root.querySelector('.top [aria-label="Settings"]')),
    close: () => click(sheet()?.querySelector('.settings-close')),
    chosen: (name: string) => ways(name).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent),
    pick: (name: string, way: string) => click(ways(name).find((b) => b.textContent === way)),
    ways: (name: string) => ways(name).map((b) => b.textContent),
  };
  await settle();
  return app;
}

// The notes read, but where a test says otherwise.
beforeEach(() => meetNotes(0));

afterEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.sheet;
});

describe('the Settings (spec 03, Settings and saves; #543)', () => {
  it('open from the first screen, before any session, and close again', async () => {
    const app = await playing();
    expect(app.root.querySelector('nav.views')).toBeNull();
    expect(app.sheet()).toBeNull();
    await app.open();
    expect([...app.sheet()!.querySelectorAll('.setting > span:first-child')].map((e) => e.textContent)).toEqual(['Sheet', 'Numbers', 'Chime', 'Overrun', 'Single keys', 'Feedback', 'Offline play', 'Version']);
    await app.close();
    expect(app.sheet()).toBeNull();
  });

  it('begin a new game on the light sheet, and draw the page on the one picked', async () => {
    const page = document.documentElement;
    const app = await playing();
    await app.open();
    expect(app.ways('Sheet')).toEqual(['light', 'dark', 'system']);
    expect(app.chosen('Sheet')).toEqual(['light']);
    expect(page.dataset.sheet).toBe('light');
    await app.pick('Sheet', 'dark');
    expect(app.chosen('Sheet')).toEqual(['dark']);
    await vi.waitFor(() => expect(page.dataset.sheet).toBe('dark'));
    // The system's setting decides once no sheet is marked.
    await app.pick('Sheet', 'system');
    expect(app.state.value.sheet).toBe('system');
    await vi.waitFor(() => expect(page.dataset.sheet).toBeUndefined());
  });

  it('draw a loaded game on the sheet its save holds', async () => {
    await playing({ ...first(), sheet: 'dark' });
    await vi.waitFor(() => expect(document.documentElement.dataset.sheet).toBe('dark'));
  });

  it.each([
    ['Chime', (s: GameState) => !s.mute],
    ['Overrun', (s: GameState) => s.overrun],
    ['Single keys', (s: GameState) => s.keys],
  ])('turn %s, on in a new game, off and on', async (name, read) => {
    const app = await playing();
    await app.open();
    expect(app.chosen(name)).toEqual(['on']);
    await app.pick(name, 'off');
    expect([app.chosen(name), read(app.state.value)]).toEqual([['off'], false]);
    // Picking the way it stands at changes nothing.
    await app.pick(name, 'off');
    expect(read(app.state.value)).toBe(false);
    await app.pick(name, 'on');
    expect(read(app.state.value)).toBe(true);
  });

  it('hold the way numbers are written, in letters by default, and the strip follows the one picked (#613)', async () => {
    const poor = first();
    const app = await playing({ ...poor, honey: poor.honey.mul(0).add(12.5e6), hive: { ...poor.hive, brood: 2_500_000 } });
    const figures = () => [...app.root.querySelectorAll('.top .ledger .figure')].slice(0, 2).map((f) => f.textContent);
    await app.open();
    expect(app.chosen('Numbers')).toEqual(['12.12M']);
    expect(figures()).toEqual(['12.50M', '2.50M']);
    expect(app.root.querySelector('.top [data-slot="bees"]')?.hasAttribute('data-long')).toBe(true);
    await app.pick('Numbers', '1.21e7');
    expect(app.state.value.numbers).toBe('scientific');
    expect(figures()).toEqual(['1.25e7', '2.50e6']);
  });

  it('end a planned session at its length with Overrun off, and run it on with Overrun on', async () => {
    for (const [way, mode] of [['off', 'tending'], ['on', 'focus']] as const) {
      const app = await playing();
      await app.open();
      await app.pick('Overrun', way);
      const begun = acted(app.state.value, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
      expect(advanceTo(begun, 26 * MIN).session.mode).toBe(mode);
      document.body.innerHTML = '';
    }
  });

  it('link the feedback form in a tab of its own, with the version filled in and nothing else, and show it (#631, #632)', async () => {
    const app = await playing();
    await app.open();
    const link = app.sheet()!.querySelector<HTMLAnchorElement>('a')!;
    expect([link.target, link.rel]).toEqual(['_blank', 'noopener noreferrer']);
    const version = app.sheet()!.querySelector('.version')!.textContent!;
    // The form's own mark that it is filled in, and its Game Version.
    expect([...new URL(link.href).searchParams]).toEqual([['usp', 'pp_url'], ['entry.1379307026', version]]);
    expect(version).toMatch(/^\d+\.\d+\.\d+( · [0-9a-f]{7})?$/);
  });

  it('give way to the patch notes, opened beside the version, which close to the game (#697)', async () => {
    const app = await playing();
    const notes = () => document.querySelector('[role="dialog"][aria-label="Patch notes"]');
    await app.open();
    await app.press('Patch notes');
    expect(app.sheet()).toBeNull();
    const [release] = RELEASES;
    expect(notes()!.querySelector('h3')!.textContent).toBe(`${release!.version} · ${release!.name}${release!.when}`);
    expect(notes()!.textContent).not.toContain('**');
    await vi.waitFor(() => expect(document.activeElement).toBe(notes()!.querySelector('.settings-close')));
    notes()!.querySelector('.settings-close')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.waitFor(() => expect(notes()).toBeNull());
  });

  it('hold the save from the first screen, folded, and close as another game takes its place (#657)', async () => {
    const app = await playing();
    await app.open();
    expect(app.sheet()!.querySelector<HTMLDetailsElement>('details.save')!.open).toBe(false);
    await app.press('Import');
    await vi.waitFor(() => expect(app.sheet()).toBeNull());
    for (const [name, keepsFocus] of [['Start the game over', true], ['Clear save', false]] as const) {
      await app.open();
      await app.press(name);
      expect(app.clearSave).not.toHaveBeenCalledWith(keepsFocus);
      // The question's own button is the only one of that name while it is asked.
      await app.press(name);
      expect(app.clearSave).toHaveBeenLastCalledWith(keepsFocus);
      expect(app.sheet()).toBeNull();
    }
  });

  it('mark the gear once a copy of the save is worth taking, in tending alone (#629, #657)', async () => {
    const dotted = (app: { root: Element }) => app.root.querySelector('.settings-open')!.hasAttribute('data-unseen');
    copiedAt.value = null;
    expect(dotted(await playing())).toBe(false);
    const due = { ...first(), credited: COPY_AFTER };
    expect(dotted(await playing(due))).toBe(true);
    expect(dotted(await playing(acted(due, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 })))).toBe(false);
  });

  it('mark the gear and the patch notes after an update until they are opened, in tending alone, and never for someone new (#699)', async () => {
    const dotted = (app: { root: Element }) => app.root.querySelector('.settings-open')!.hasAttribute('data-unseen');
    notesSeen.value = null;
    meetNotes(0);
    expect(notesSeen.value).toBe(RELEASES[0]!.version);
    // Someone who has focused, on a browser that noted none or an older one.
    for (const seen of [null, '0.0.1']) {
      notesSeen.value = seen;
      meetNotes(600);
      expect(dotted(await playing(acted(first(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 })))).toBe(false);
      document.body.innerHTML = '';
      const app = await playing();
      expect(dotted(app)).toBe(true);
      await app.open();
      expect([...app.sheet()!.querySelectorAll('button[data-unseen]')].map((b) => b.textContent)).toEqual(['Patch notes']);
      await app.press('Patch notes');
      expect(dotted(app)).toBe(false);
      document.body.innerHTML = '';
    }
  });

  it('change nothing of the hive', async () => {
    const app = await playing();
    const hive = () => ({ map: app.state.value.map, life: app.state.value.hive, honey: app.state.value.honey, clock: app.state.value.clock, session: app.state.value.session });
    const before = hive();
    await app.open();
    await app.pick('Sheet', 'dark');
    await app.pick('Numbers', '1.21e7');
    for (const name of ['Chime', 'Overrun', 'Single keys']) await app.pick(name, 'off');
    expect(hive()).toEqual(before);
  });

  it('says whether the game opens here without a connection (#679)', async () => {
    const kept = vi.fn(async () => new Response('the page'));
    vi.stubGlobal('caches', { match: kept });
    Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true });
    const app = await playing();
    await app.open();
    await vi.waitFor(() => expect(app.sheet()!.textContent).toContain('Offline playReady'));
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });
});
