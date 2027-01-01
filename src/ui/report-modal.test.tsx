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
  const host = createHost(apply(begun, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }), 0);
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
    await vi.waitFor(() => expect(document.activeElement).toBe(buttonNamed(report, 'Tend')));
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
    // Past the last control to the first, the map that plays the session again (#594), and back.
    expect((await press('Tab')).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(app.root.querySelector('.replay'));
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
    const honesty = dialog(app.root, 'Were you still focusing?')!;
    expect(honesty.getAttribute('aria-modal')).toBe('true');
    await vi.waitFor(() => expect(document.activeElement).toBe(buttonNamed(honesty, 'Yes, count it')));
    await press('Escape');
    modal(app.root)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    expect(dialog(app.root, 'Were you still focusing?')).not.toBeNull();
    expect(app.host.state.value.honesty).not.toBeNull();
    buttonNamed(app.root, 'Yes, count it')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.redraw();
    await vi.waitFor(() => {
      expect(dialog(app.root, 'Were you still focusing?')).toBeNull();
      // Forty minutes bank a breather, which the report reads and does not offer (#400): its one button is Tend.
      expect(document.activeElement).toBe(buttonNamed(dialog(app.root, 'Return report')!, 'Tend'));
    });
  });

  it('reads the breather it banks and offers only `Tend`: the breather is taken from the strip (#400)', async () => {
    const app = inSession();
    app.pass(25 * MIN);
    await app.end();
    expect([...app.root.querySelectorAll('.report-line')].map((l) => l.textContent)).toContain('Breather banked · 5 min');
    expect([...app.root.querySelectorAll('.report-actions button')].map((b) => b.textContent?.trim())).toEqual(['Tend']);
    buttonNamed(app.root, 'Tend')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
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

  it('draws the session’s line under its header, and Tend keeps the focus (#512)', async () => {
    const app = inSession();
    app.pass(MIN);
    await app.end();
    const card = dialog(app.root, 'Return report')!;
    expect(card.querySelector('[data-kind="header"]')!.nextElementSibling?.matches('.report-run')).toBe(true);
    expect(card.querySelector('.report-run .meter')!.getAttribute('aria-label')).toBe('1 min · 0 cells gained · 0 cells lost');
    expect(card.querySelector('.report-run .length')!.textContent).toBe('1:00');
    // The dialog takes the focus once its frame is drawn, later on a busy machine.
    await vi.waitFor(() => expect(document.activeElement).toBe(buttonNamed(card, 'Tend')));
  });
});
