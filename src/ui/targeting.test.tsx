import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, clearSelectionByKey, type Inspected } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { hiddenFocus, startFocus } from '../engine/focus.test-helper';
import { apply, initialState, type Action, type GameState, type Hex } from '../engine/engine';

// Spec 15, Targeting.

/** A ring-1 qliphah bordering the opening hive, which may be targeted. */
const QLIPHAH: Hex = { q: 1, r: -1 };

interface Signals {
  inspected?: Signal<Inspected | null>;
  glance?: Signal<Inspected | null>;
}

/** One render of the App, sharing its UI signals across renders; its dispatches collected. */
function ui(state: GameState, sig: Signals = {}, sent: Action[] = []) {
  const tree = App({
    state: signal(state),
    dispatch: (a) => sent.push(a),
    now: () => 1234,
    picked: signal(null),
    drag: signal(null),
    inspected: sig.inspected ?? signal(null),
    glance: sig.glance ?? signal(null),
    begin: signal(null),
  });
  const handler = (n: { props: Record<string, unknown> }, event: string) => n.props[event] as (e?: unknown) => void;
  const sign = (name: string) => findAll(tree, (n) => n.type === 'button' && n.props['data-sign'] === name)[0]!;
  const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0]!;
  const first = textContent(findAll(panel, (n) => n.type === 'p')[0]!);
  return { sent, sign, cell, handler, first };
}

describe('a clicked selection stays', () => {
  it('keeps a clicked qliphah in the Inspector while the pointer sweeps across the zodiac', () => {
    const sig = { inspected: signal<Inspected | null>(null), glance: signal<Inspected | null>(null) };
    const u = ui(initialState(), sig);
    u.handler(u.cell('1,-1'), 'onClick')({ pointerType: 'mouse' });
    for (const name of ['Leo', 'Cancer', 'Aries']) {
      const v = ui(initialState(), sig);
      v.handler(v.sign(name), 'onPointerEnter')();
      v.handler(v.sign(name), 'onFocus')();
    }
    expect(ui(initialState(), sig).first).toBe('Qliphah · ring 1');
  });

  it('previews a hovered sign while nothing is clicked', () => {
    const sig = { inspected: signal<Inspected | null>(null), glance: signal<Inspected | null>(null) };
    const u = ui(initialState(), sig);
    u.handler(u.sign('Cancer'), 'onPointerEnter')();
    expect(ui(initialState(), sig).first).toBe('♋︎ Cancer · ruled by ☽ · opens in Albedo');
    expect(sig.inspected.value).toBeNull();
  });
});

/** A page with no dialog or sheet open. */
const NO_DIALOG = { querySelector: () => null };

describe('Esc clears a clicked selection', () => {
  it('clears it, and a hover previews again', () => {
    const sig = { inspected: signal<Inspected | null>(null), glance: signal<Inspected | null>(null) };
    const u = ui(initialState(), sig);
    u.handler(u.cell('1,-1'), 'onClick')({ pointerType: 'mouse' });
    clearSelectionByKey('Escape', sig.inspected, NO_DIALOG);
    expect(sig.inspected.value).toBeNull();
    const v = ui(initialState(), sig);
    v.handler(v.sign('Cancer'), 'onPointerEnter')();
    expect(ui(initialState(), sig).first).toBe('♋\uFE0E Cancer · ruled by ☽ · opens in Albedo');
  });

  it('leaves the selection on any other key', () => {
    const inspected = signal<Inspected | null>(QLIPHAH);
    clearSelectionByKey('Enter', inspected, NO_DIALOG);
    expect(inspected.value).toBe(QLIPHAH);
  });

  it('leaves the selection while a dialog or sheet is open: its Esc closes that instead', () => {
    const inspected = signal<Inspected | null>(QLIPHAH);
    const asked: string[] = [];
    const sheetOpen = { querySelector: (q: string) => (asked.push(q), {}) as Element };
    clearSelectionByKey('Escape', inspected, sheetOpen);
    expect(inspected.value).toBe(QLIPHAH);
    expect(asked.join()).toMatch(/role="dialog"/);
  });
});

describe('targeting on the map', () => {
  const TARGET: Action = { type: 'target', cell: QLIPHAH, at: 1234 };
  const breathing = (): GameState => ({ ...initialState(), session: { ...initialState().session, mode: 'breather' } });
  /** A hidden session ended with ☉ placed: its honesty report is owed. */
  const owed = (): GameState => apply(hiddenFocus(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }), 0), { type: 'endFocus', at: 60_000 });

  it('targets a qliphah that may be targeted on a double-click', () => {
    const u = ui(initialState());
    u.handler(u.cell('1,-1'), 'onDblClick')();
    expect(u.sent).toEqual([TARGET]);
  });

  it('does nothing on a double-click in focus, in a breather, or with a report owed', () => {
    expect(owed().honesty).not.toBeNull();
    for (const s of [startFocus(initialState(), 0), breathing(), owed()]) {
      const u = ui(s);
      u.handler(u.cell('1,-1'), 'onDblClick')();
      expect(u.sent).toEqual([]);
    }
  });

  it('does nothing on a double-click on a qliphah not bordering the hive, or on the target already', () => {
    const u = ui(initialState());
    u.handler(u.cell('0,-2'), 'onDblClick')();
    expect(u.sent).toEqual([]);
    const t = ui(apply(initialState(), { ...TARGET, at: 0 }));
    t.handler(t.cell('1,-1'), 'onDblClick')();
    expect(t.sent).toEqual([]);
  });

  it('targets a selected qliphah on a second tap on touch', () => {
    const inspected = signal<Inspected | null>(null);
    const first = ui(initialState(), { inspected });
    first.handler(first.cell('1,-1'), 'onPointerDown')({ pointerType: 'touch' });
    first.handler(first.cell('1,-1'), 'onClick')();
    expect(first.sent).toEqual([]);
    const second = ui(initialState(), { inspected });
    second.handler(second.cell('1,-1'), 'onPointerDown')({ pointerType: 'touch' });
    second.handler(second.cell('1,-1'), 'onClick')();
    expect(second.sent).toEqual([TARGET]);
  });

  it('only selects on a second click with a mouse, and on a second tap outside tending', () => {
    const inspected = signal<Inspected | null>(QLIPHAH);
    const mouse = ui(initialState(), { inspected });
    mouse.handler(mouse.cell('1,-1'), 'onPointerDown')({ pointerType: 'mouse' });
    mouse.handler(mouse.cell('1,-1'), 'onClick')();
    expect(mouse.sent).toEqual([]);
    const focusing = ui(startFocus(initialState(), 0), { inspected });
    focusing.handler(focusing.cell('1,-1'), 'onPointerDown')({ pointerType: 'touch' });
    focusing.handler(focusing.cell('1,-1'), 'onClick')();
    expect(focusing.sent).toEqual([]);
    expect(inspected.value).toEqual(QLIPHAH);
  });
});
