// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState, type ShellId } from '../engine/engine';
import { createSaveStore } from '../save/store';
import { fakeStorage } from '../save/store.test-helper';

const MIN = 60_000;

/** The App drawn through a host on a fake clock: `pass` moves the clock on and renders a frame. */
function play(initial: GameState = initialState()) {
  let t = 0;
  // The Opening seen: these tests begin on the first screen.
  const host = createHost(apply(initial, { type: 'seeOpening', at: t }), t);
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={view}
        selected={selected}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  draw();
  return {
    host,
    root,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
    redraw: draw,
  };
}

/** A game with a Writing · ☽ habit (h1), on `shell` (Propylaia, where a new game begins, unless named). */
const writing = (shell: ShellId = 'propylaia') => apply(advanceTo(initialState(0, shell), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });

const buttonNamed = (root: Element, name: string) =>
  [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null;
const click = async (el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
const input = async (el: Element | null, value: string) => {
  if (!el) throw new Error('no such field');
  (el as HTMLInputElement).value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await Promise.resolve();
};
const sheet = (root: Element) => root.querySelector('[role="dialog"][aria-label="Begin focus"]');
const clock = (root: Element) => root.querySelector('[role="timer"]')?.textContent ?? null;
/** Every form control drawn enabled, by its label or text. */
const enabled = (root: Element) =>
  [...root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input, select, textarea')]
    .filter((c) => !c.disabled)
    .map((c) => c.getAttribute('aria-label') ?? c.textContent?.trim());

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Begin focus (spec 03, Focus session)', () => {
  it('opens the Begin focus sheet when there is no plan yet', async () => {
    const { root, host } = play(writing());
    await click(buttonNamed(root, 'Begin focus'));
    expect(sheet(root)).not.toBeNull();
    expect(host.state.value.session.mode).toBe('tending');
  });

  it('starts the plan at once when it is complete, and keeps it between sessions', async () => {
    const app = play(writing());
    await click(buttonNamed(app.root, 'Begin focus'));
    await click(buttonNamed(sheet(app.root)!, '50'));
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    expect(app.host.state.value.session).toMatchObject({ mode: 'focus', habit: 'h1', minutes: 50 });
    app.pass(MIN);
    await click(buttonNamed(app.root, 'End'));
    app.redraw();
    expect(app.host.state.value.session.mode).toBe('tending');
    expect(app.root.querySelector('.session-bar .plan')?.textContent).toBe('Writing ☽ · 50 min');
    await click(buttonNamed(app.root, 'Tend'));
    await click(buttonNamed(app.root, 'Begin focus'));
    expect(sheet(app.root)).toBeNull();
    expect(app.host.state.value.session).toMatchObject({ mode: 'focus', habit: 'h1', minutes: 50 });
  });
});

describe('the Begin focus sheet (spec 03, Habits; Focus session)', () => {
  it('offers the presets, custom, untimed and no habit', async () => {
    const { root } = play(writing());
    await click(buttonNamed(root, 'Begin focus'));
    const segments = [...sheet(root)!.querySelectorAll('.segments button')].map((b) => b.textContent);
    expect(segments).toEqual(['25', '50', '90', 'custom', 'untimed']);
    const habits = [...sheet(root)!.querySelectorAll('select[name="habit"] option')].map((o) => o.textContent);
    expect(habits).toEqual(['No habit', 'Writing · ☽']);
  });

  it('takes a custom length from 10 to 180 minutes, and no other', async () => {
    const app = play(writing());
    await click(buttonNamed(app.root, 'Begin focus'));
    await click(buttonNamed(sheet(app.root)!, 'custom'));
    const minutes = sheet(app.root)!.querySelector('input[name="minutes"]');
    for (const [typed, ready] of [['9', false], ['181', false], ['10', true], ['180', true]] as const) {
      await input(minutes, typed);
      expect(buttonNamed(sheet(app.root)!, 'Begin')!.disabled, typed).toBe(!ready);
    }
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    expect(app.host.state.value.session).toMatchObject({ mode: 'focus', minutes: 180 });
  });

  it('begins untimed, on no habit', async () => {
    const app = play(writing());
    await click(buttonNamed(app.root, 'Begin focus'));
    await input(sheet(app.root)!.querySelector('select[name="habit"]'), '');
    await click(buttonNamed(sheet(app.root)!, 'untimed'));
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    expect(app.host.state.value.session).toMatchObject({ mode: 'focus', habit: null, minutes: null });
  });

  it('offers a new habit only the planets free to take one, ☉ among them', async () => {
    const { root } = play(writing());
    await click(buttonNamed(root, 'Begin focus'));
    await click(buttonNamed(sheet(root)!, '+ New habit'));
    const planets = [...sheet(root)!.querySelectorAll('select[name="planet"] option')].map((o) => o.getAttribute('value'));
    expect(planets).not.toContain('Moon');
    expect(planets).toContain('Sun');
    expect(planets).toHaveLength(6);
  });

  it('refuses a name another habit has, saying why, and makes a new one on Begin', async () => {
    const app = play(writing());
    await click(buttonNamed(app.root, 'Begin focus'));
    await click(buttonNamed(sheet(app.root)!, '+ New habit'));
    await input(sheet(app.root)!.querySelector('input[name="name"]'), ' writing ');
    expect(sheet(app.root)!.querySelector('.refusal')?.textContent).toBe('A habit already has that name');
    expect(buttonNamed(sheet(app.root)!, 'Begin')!.disabled).toBe(true);
    await input(sheet(app.root)!.querySelector('input[name="name"]'), 'Reading');
    await input(sheet(app.root)!.querySelector('select[name="planet"]'), 'Sun');
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    expect(app.host.state.value.habits.at(-1)).toMatchObject({ name: 'Reading', planet: 'Sun' });
    expect(app.host.state.value.session).toMatchObject({ mode: 'focus', habit: 'h2' });
  });
});

describe('the focus screen (spec 03, Focus session)', () => {
  /** In a session on Writing for `minutes` (null: untimed), begun through the sheet. */
  async function focusing(minutes: '25' | '50' | 'untimed', state = writing()) {
    const app = play(state);
    await click(buttonNamed(app.root, 'Begin focus'));
    await click(buttonNamed(sheet(app.root)!, minutes));
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    app.redraw();
    return app;
  }

  /** `app` focusing, its session ended at 10 minutes and a second begun: the Almanac disclosed and a 5-minute breather banked. */
  async function disclosedFocus(app: Awaited<ReturnType<typeof focusing>>) {
    app.pass(10 * MIN);
    await click(buttonNamed(app.root, 'End'));
    app.redraw();
    await click(buttonNamed(app.root, 'Keep tending'));
    await click(buttonNamed(app.root, 'Begin focus'));
    app.redraw();
    return app;
  }

  it("enables nothing but the clock (pause), End, the map's Fit and, once disclosed, the screens", async () => {
    const app = await focusing('25');
    // Fit is the view's, never a tending control: zoom and pan are never locked by the mode (#298).
    expect(enabled(app.root)).toEqual(['Pause', 'End', 'Fit']);
    // The session's control holds the clock, the plan and End alone (#368): Begin focus and its plan's mark give their place to them.
    expect([...app.root.querySelectorAll('.session-bar button')].map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())).toEqual(['Pause', 'End']);
    expect(app.root.querySelector('.plan')?.textContent).toBe('Writing ☽ · 25 min');
    const again = await disclosedFocus(app);
    // A breather banked: it waits for tending, and is not drawn in the session.
    expect([...again.root.querySelectorAll('.session-bar button')].map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())).toEqual(['Pause', 'End']);
    // The Almanac is disclosed once a session has ended, and the panel's groups stay, their controls gone (#386): viewing is never locked by the mode of play (#296, #301, #322).
    expect(enabled(again.root)).toEqual(['Hive', 'Almanac', 'Grimoire', 'Pause', 'End', 'Fit']);
  });

  it('keeps the map and the Inspector live', async () => {
    const app = await focusing('25');
    await click(app.root.querySelector('[data-cell]'));
    app.redraw();
    expect(app.root.querySelector('[aria-label="Inspector"]')).not.toBeNull();
  });

  it('counts a planned session down, and pauses and resumes from the clock', async () => {
    const app = await focusing('25');
    app.pass(MIN);
    expect(clock(app.root)).toBe('24:00');
    await click(buttonNamed(app.root, 'Pause'));
    app.pass(10 * MIN);
    expect(clock(app.root)).toBe('24:00');
    expect(app.host.state.value.credited).toBe(60);
    await click(buttonNamed(app.root, 'Resume'));
    app.pass(MIN);
    expect(clock(app.root)).toBe('23:00');
  });

  it('counts an untimed session up, and ends it by itself at 180 minutes', async () => {
    const app = await focusing('untimed');
    app.pass(2 * MIN);
    expect(clock(app.root)).toBe('2:00');
    app.pass(178 * MIN + 1);
    expect(app.host.state.value.session.mode).toBe('tending');
    expect(app.host.state.value.credited).toBe(180 * 60);
  });

  it('with Overrun on, runs a planned session on past its length, counting up, to 180 minutes', async () => {
    const app = await focusing('25');
    app.pass(30 * MIN);
    expect(app.host.state.value.session.mode).toBe('focus');
    expect(clock(app.root)).toBe('+5:00');
    app.pass(150 * MIN + 1);
    expect(app.host.state.value.session.mode).toBe('tending');
    expect(app.host.state.value.credited).toBe(180 * 60);
  });
  describe('the views (#296: viewing is never locked by the mode of play)', () => {
    const almanac = (root: Element) => root.querySelector('section[aria-label="Almanac"]');
    const grimoire = (root: Element) => root.querySelector('section[aria-label="Grimoire"]');
    const map = (root: Element) => root.querySelector('main.hive');

    /** Opens the Almanac, then the Grimoire, then the hive again from the views, checking each is drawn. */
    async function throughTheViews(app: Awaited<ReturnType<typeof focusing>>) {
      await click(buttonNamed(app.root, 'Almanac'));
      app.redraw();
      expect(almanac(app.root)).not.toBeNull();
      expect(map(app.root)).toBeNull();
      await click(buttonNamed(app.root, 'Grimoire'));
      app.redraw();
      expect(grimoire(app.root)).not.toBeNull();
      expect(almanac(app.root)).toBeNull();
      await click(buttonNamed(app.root, 'Hive'));
      app.redraw();
      expect(map(app.root)).not.toBeNull();
    }

    it('opens the Almanac and the Grimoire during focus, the session running on and no session beginning from them', async () => {
      const app = await disclosedFocus(await focusing('25'));
      await throughTheViews(app);
      expect(app.host.state.value.session.mode).toBe('focus');
      for (const name of ['Begin focus', 'Change plan']) expect(buttonNamed(app.root, name) ?? null).toBeNull();
      expect(buttonNamed(app.root, 'Pause')?.disabled).toBe(false);
    });

    it('keeps Import and Clear save to tending, Export open in every mode', async () => {
      const app = await disclosedFocus(await focusing('25'));
      await click(buttonNamed(app.root, 'Almanac'));
      app.redraw();
      expect(buttonNamed(app.root, 'Export')?.disabled).toBe(false);
      for (const name of ['Import', 'Clear save']) expect(buttonNamed(app.root, name)?.disabled).toBe(true);
    });

    it('opens the Almanac and the Grimoire during a paused focus', async () => {
      const app = await disclosedFocus(await focusing('25'));
      await click(buttonNamed(app.root, 'Pause'));
      app.redraw();
      await throughTheViews(app);
      expect(app.host.state.value.session).toMatchObject({ mode: 'focus', paused: true });
      expect(buttonNamed(app.root, 'Resume')?.disabled).toBe(false);
    });

    it('opens the Almanac and the Grimoire during a breather', async () => {
      const app = await disclosedFocus(await focusing('25'));
      await click(buttonNamed(app.root, 'End'));
      app.redraw();
      await click(buttonNamed(app.root, 'Tend'));
      await click(buttonNamed(app.root, 'Take breather · 5 min'));
      app.redraw();
      expect(app.host.state.value.session.mode).toBe('breather');
      await throughTheViews(app);
      expect(app.host.state.value.session.mode).toBe('breather');
      // The breather keeps its one action in the session bar (#297).
      expect(buttonNamed(app.root, 'Return early')?.disabled).toBe(false);
    });
  });

});

describe('the end of a session (spec 03, End of a session; The return report)', () => {
  /** In a 25-minute session on Writing, begun through the sheet at 0. */
  async function writingFor25(shell?: ShellId) {
    const app = play(writing(shell));
    await click(buttonNamed(app.root, 'Begin focus'));
    await click(buttonNamed(sheet(app.root)!, '25'));
    await click(buttonNamed(sheet(app.root)!, 'Begin'));
    return app;
  }
  const report = (root: Element) => root.querySelector('[aria-label="Return report"]');
  const honesty = (root: Element) => root.querySelector('[aria-label="Honesty report"]');
  const lines = (root: Element) => [...(report(root)?.querySelectorAll('p') ?? [])].map((p) => p.textContent);

  it('goes from End straight to the return report when no time is held, and Tend returns to tending', async () => {
    const app = await writingFor25();
    app.pass(MIN);
    await click(buttonNamed(app.root, 'End'));
    app.redraw();
    expect(honesty(app.root)).toBeNull();
    expect(lines(app.root)[0]).toBe('1 min of focus · Writing');
    expect(buttonNamed(app.root, 'Begin focus')!.disabled).toBe(true);
    await click(buttonNamed(app.root, 'Tend'));
    app.redraw();
    expect(report(app.root)).toBeNull();
    expect(buttonNamed(app.root, 'Begin focus')!.disabled).toBe(false);
  });

  it('asks the honesty report first when time is held, then shows the return report with the held time played', async () => {
    const app = await writingFor25();
    app.pass(MIN);
    app.host.dispatch({ type: 'hide', at: MIN });
    app.pass(39 * MIN);
    app.host.dispatch({ type: 'show', at: 40 * MIN });
    await click(buttonNamed(app.root, 'End'));
    app.redraw();
    expect(honesty(app.root)?.textContent).toBe('Away 15 min · Working · Not working');
    expect(report(app.root)).toBeNull();
    expect(buttonNamed(app.root, 'Keep tending')).toBeNull();
    await click(buttonNamed(app.root, 'Working'));
    app.redraw();
    expect(honesty(app.root)).toBeNull();
    expect(lines(app.root)[0]).toBe('40 min of focus · Writing');
    expect(lines(app.root)).toContain('Breather banked · 8 min');
    await click(buttonNamed(app.root, 'Keep tending'));
    app.redraw();
    expect(report(app.root)).toBeNull();
    expect(app.host.state.value.session.mode).toBe('tending');
  });

  it('shows a report that ended unseen after a reload', async () => {
    // On Lilith: Propylaia falls 91 minutes in (#308), and her fall would lead the report.
    const app = await writingFor25('lilith');
    // Overrun on: the session ends by itself at 180 minutes.
    app.pass(181 * MIN);
    const store = createSaveStore(fakeStorage());
    const reloaded = store.importText(store.exportText(app.host.state.value));
    if (reloaded.ok !== true) throw new Error('unreadable');
    document.body.innerHTML = '';
    const again = play(reloaded.state);
    expect(lines(again.root)[0]).toBe('180 min of focus · Writing');
    expect(buttonNamed(again.root, 'Keep tending')).not.toBeNull();
  });
});
