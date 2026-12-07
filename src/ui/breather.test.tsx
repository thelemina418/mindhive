// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { browser, hived } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo } from '../engine/engine';

const MIN = 60_000;

/** One browser on a fake clock, the Opening seen and a Writing habit; `open` draws a new tab on its save. */
function inBrowser() {
  const b = browser(acted(advanceTo(hived(), 0), { type: 'seeOpening', at: 0 }));
  const open = () => {
    const tab = b.open();
    const root = document.createElement('div');
    document.body.append(root);
    const draw = () =>
      render(
        <App
          state={tab.state}
          dispatch={tab.dispatch}
          now={b.now}
          view={signal<View>('hive')}
          selected={signal<string | null>(null)}
          saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
        />,
        root,
      );
    draw();
    /** Moves the clock on in frames a minute apart (the last one shorter), redrawing after. */
    const pass = (ms: number) => {
      for (let left = ms; left > 0; left -= MIN) {
        b.pass(Math.min(MIN, left));
        tab.frame(b.now());
      }
      draw();
    };
    /** Clicks the button named `name`, then redraws. */
    const press = async (name: string) => {
      const button = buttonNamed(root, name);
      if (!button) throw new Error(`no ${name} button`);
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await Promise.resolve();
      draw();
    };
    return { tab, root, draw, pass, press };
  };
  return { b, open };
}

const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null;
const reportLines = (root: Element) => [...(root.querySelector('[aria-label="Return report"]')?.querySelectorAll('p') ?? [])].map((p) => p.textContent);
const calm = (root: Element) => root.querySelector('[aria-label="Breather"]');

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

/** A tab with a 50-minute session on Writing run and its report closed: a 10-minute breather banked. */
async function banked() {
  const { b, open } = inBrowser();
  const app = open();
  // On no habit: ☽ stays at level 0, so the breather plays at its base rate.
  app.tab.dispatch({ type: 'beginFocus', habit: null, minutes: 50, at: b.now() });
  app.pass(50 * MIN);
  await app.press('End');
  await app.press('Tend');
  return { b, open, app };
}

describe('a breather (spec 03, Breather)', () => {
  it('shows Take breather in tending beside Begin focus while one is banked, and not before', async () => {
    const { open } = inBrowser();
    expect(buttonNamed(open().root, 'Take breather · 10 min')).toBeNull();
    const { app } = await banked();
    expect(buttonNamed(app.root, 'Take breather · 10 min')?.disabled).toBe(false);
    expect(buttonNamed(app.root, 'Begin focus')?.disabled).toBe(false);
  });

  it('waits for the return report to be closed', async () => {
    const { b, open } = inBrowser();
    const app = open();
    app.tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: b.now() });
    app.pass(50 * MIN);
    await app.press('End');
    expect(buttonNamed(app.root, 'Take breather · 10 min')?.disabled).toBe(true);
  });

  it('taken, shows the calm screen counting down, with the hive playing at ×2', async () => {
    const { app } = await banked();
    const played = app.tab.state.value.hive.played;
    await app.press('Take breather · 10 min');
    expect(calm(app.root)?.querySelector('p')?.textContent).toBe('Step away. The hive plays on. 10:00');
    app.pass(MIN + 19_000);
    expect(calm(app.root)?.querySelector('[role="timer"]')?.textContent).toBe('8:41');
    expect(app.tab.state.value.hive.played - played).toBe(2 * 79);
  });

  it('is a calm screen: the line, the countdown and the way back early, and nothing of the hive', async () => {
    const { app } = await banked();
    await app.press('Take breather · 10 min');
    expect(buttonNamed(calm(app.root)!, 'Return early')?.disabled).toBe(false);
    expect([...app.root.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Return early']);
    expect(app.root.querySelector('[data-cell]')).toBeNull();
    expect(app.root.querySelector('.ledger')).toBeNull();
    expect(app.root.querySelector('[aria-label="Session"]')).toBeNull();
  });

  it('ends by itself into its return report: `Breather · 10 min`, then the readouts', async () => {
    const { app } = await banked();
    await app.press('Take breather · 10 min');
    app.pass(11 * MIN);
    expect(calm(app.root)).toBeNull();
    expect(reportLines(app.root)[0]).toBe('Breather · 10 min');
    expect(buttonNamed(app.root, 'Tend')).not.toBeNull();
  });

  it('left early, pays only the time elapsed', async () => {
    const { app } = await banked();
    await app.press('Take breather · 10 min');
    app.pass(4 * MIN);
    await app.press('Return early');
    expect(calm(app.root)).toBeNull();
    expect(reportLines(app.root)[0]).toBe('Breather · 4 min');
    expect(app.tab.state.value.history.at(-1)).toMatchObject({ kind: 'breather', seconds: 240 });
  });
});

describe('the full loop on a fake clock (spec 03, Acceptance)', () => {
  it('Begin → 25 minutes → honesty report → return report → tending → breather → reopen → the breather’s return report → Begin', async () => {
    const { b, open } = inBrowser();
    const app = open();
    await app.press('Begin focus');
    await app.press('25');
    await app.press('Begin');
    expect(app.tab.state.value.session.mode).toBe('focus');
    // Away for most of it: the hidden time past the plan is held for the honesty report.
    app.pass(MIN);
    app.tab.page.hide();
    app.pass(39 * MIN);
    app.tab.page.show();
    app.pass(1_000);
    await app.press('End');
    expect(app.root.querySelector('[aria-label="Honesty report"]')).not.toBeNull();
    await app.press('Working');
    expect(reportLines(app.root)).toContain('Breather banked · 8 min');
    await app.press('Tend');
    expect(app.tab.state.value.session.mode).toBe('tending');
    await app.press('Take breather · 8 min');
    expect(calm(app.root)).not.toBeNull();
    // The game closed during the breather, and opened again after it ended.
    app.pass(MIN);
    app.tab.page.pagehide();
    document.body.innerHTML = '';
    b.pass(30 * MIN);
    const again = open();
    expect(calm(again.root)).toBeNull();
    expect(reportLines(again.root)[0]).toBe('Breather · 8 min');
    await again.press('Tend');
    expect(buttonNamed(again.root, 'Begin focus')?.disabled).toBe(false);
    await again.press('Begin focus');
    expect(again.tab.state.value.session.mode).toBe('focus');
  });
});
