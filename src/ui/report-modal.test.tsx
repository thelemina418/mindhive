// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState } from '../engine/engine';

const MIN = 60_000;

/** The App drawn through a host on a fake clock, in a 25-minute session on Writing begun at 0. */
function inSession() {
  let t = 0;
  const begun = apply(apply(advanceTo(initialState(0), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const host = createHost(apply(begun, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }), 0);
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={view} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return {
    host,
    root,
    view,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
    /** Ends the session and lets the modal's effects run. */
    async end() {
      host.dispatch({ type: 'endFocus', at: t });
      draw();
      await settle();
    },
    redraw: draw,
  };
}

/** Lets Preact run its effects. */
const settle = () => new Promise((r) => setTimeout(r, 20));
const modal = (root: Element) => root.querySelector('.report-modal');
const dialog = (root: Element, label: string) => root.querySelector(`[role="dialog"][aria-label="${label}"]`);
const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name) ?? null;
const press = async (key: string, shiftKey = false) => {
  const e = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(e);
  await settle();
  return e;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the return report as a dismissable modal (#324)', () => {
  it('is a modal dialog over the whole screen, outside the column, its focus on Tend', async () => {
    const app = inSession();
    app.pass(MIN);
    await app.end();
    const report = dialog(app.root, 'Return report')!;
    expect(report.getAttribute('aria-modal')).toBe('true');
    expect(report.parentElement?.matches('.screen > .report-modal')).toBe(true);
    expect(app.root.querySelector('.column .report')).toBeNull();
    expect(document.activeElement).toBe(buttonNamed(report, 'Tend'));
  });

  it('closes on Esc, and gives focus back where it was', async () => {
    const app = inSession();
    app.pass(MIN);
    const fit = buttonNamed(app.root, 'Fit')!;
    fit.focus();
    await app.end();
    await vi.waitFor(() => expect(document.activeElement).not.toBe(fit));
    await press('Escape');
    app.redraw();
    await settle();
    expect(modal(app.root)).toBeNull();
    expect(app.host.state.value.report).toBeNull();
    expect(document.activeElement).toBe(fit);
  });

  it('closes on a click on the scrim, not on one inside the card', async () => {
    const app = inSession();
    app.pass(MIN);
    await app.end();
    dialog(app.root, 'Return report')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(modal(app.root)).not.toBeNull();
    modal(app.root)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(modal(app.root)).toBeNull();
  });

  it('keeps Tab inside the card', async () => {
    const app = inSession();
    app.pass(MIN);
    await app.end();
    const tend = buttonNamed(app.root, 'Tend');
    // The card takes focus, and listens for Tab, once its effects have run.
    await vi.waitFor(() => expect(document.activeElement).toBe(tend));
    expect((await press('Tab')).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(tend);
    expect((await press('Tab', true)).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(tend);
  });

  it('holds the honesty report against Esc and the scrim until it is answered, then moves focus to the return report’s first button', async () => {
    const app = inSession();
    app.pass(MIN);
    app.host.dispatch({ type: 'hide', at: MIN });
    app.pass(39 * MIN);
    app.host.dispatch({ type: 'show', at: 40 * MIN });
    await app.end();
    const honesty = dialog(app.root, 'Honesty report')!;
    expect(honesty.getAttribute('aria-modal')).toBe('true');
    await vi.waitFor(() => expect(document.activeElement).toBe(buttonNamed(honesty, 'Working')));
    await press('Escape');
    modal(app.root)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(dialog(app.root, 'Honesty report')).not.toBeNull();
    expect(app.host.state.value.honesty).not.toBeNull();
    buttonNamed(app.root, 'Working')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    await vi.waitFor(() => {
      expect(dialog(app.root, 'Honesty report')).toBeNull();
      // Forty minutes bank a breather: the report offers it first (ADR 0025, #386).
      expect(document.activeElement).toBe(buttonNamed(dialog(app.root, 'Return report')!, 'Take breather · 8 min'));
    });
  });

  it('offers the breather it banks first and `Keep tending` second, and `Tend` alone when it banks none (ADR 0025, The breather; #386)', async () => {
    const actions = (root: Element) => [...root.querySelectorAll('.report-actions button')].map((b) => b.textContent?.trim());
    const none = inSession();
    none.pass(MIN);
    await none.end();
    expect(actions(none.root)).toEqual(['Tend']);
    document.body.innerHTML = '';
    const app = inSession();
    app.pass(25 * MIN);
    await app.end();
    expect(actions(app.root)).toEqual(['Take breather · 5 min', 'Keep tending']);
    // Taking it closes the report and begins the breather.
    buttonNamed(dialog(app.root, 'Return report')!, 'Take breather · 5 min')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(modal(app.root)).toBeNull();
    expect(app.host.state.value.session.mode).toBe('breather');
    expect(app.host.state.value.banked).toBeNull();
  });

  it('keeps the banked breather for the strip when the report is closed with `Keep tending`', async () => {
    const app = inSession();
    app.pass(25 * MIN);
    await app.end();
    buttonNamed(app.root, 'Keep tending')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(modal(app.root)).toBeNull();
    expect(app.host.state.value.session.mode).toBe('tending');
    expect(app.root.querySelector<HTMLButtonElement>('.session-bar .take-breather')?.getAttribute('aria-label')).toBe('Take breather · 5 min');
  });

  it('is the same modal on the Almanac and the Grimoire, not a card on the page', async () => {
    const app = inSession();
    app.pass(MIN);
    await app.end();
    for (const view of ['almanac', 'grimoire'] as const) {
      app.view.value = view;
      app.redraw();
      expect(dialog(app.root, 'Return report')?.parentElement?.matches('.screen > .report-modal')).toBe(true);
      expect(app.root.querySelector('.almanac .report, .grimoire .report')).toBeNull();
    }
  });
});
