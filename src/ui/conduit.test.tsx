import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import { App, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { apply, initialState, type Action, type GameState } from '../engine/engine';
import { conquerSanctum } from '../engine/sanctum.test-helper';

const noop = () => {};
const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

/** ☿ unsealed, its session's summary dismissed: 1 Conduit to place. */
const mercury = () => apply(conquerSanctum('Mercury'), { type: 'dismiss', at: 0 });
const withConduitOnA = () => apply(mercury(), { type: 'placeSigil', sigil: 'Conduit', cell: { q: 1, r: 0 }, at: 0 });

/** One render of the App with shared picked and drag signals, its dispatches collected. */
const ui = (state: GameState, picked: Signal<Picked | null>, drag: Signal<Picked | null>, sent: Action[]) => {
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag, inspected: signal(null), begin: signal(null) });
  const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
  const row = (label: string) => findAll(tree, (n) => n.type === 'button' && String(n.props.children).startsWith(label))[0]!;
  const fire = (n: { props: Record<string, unknown> }, name: string) =>
    (n.props[name] as ((e: unknown) => void) | undefined)?.({ pointerId: 1, currentTarget: { releasePointerCapture() {} } });
  const end = () => findAll(tree, (n) => n.type === 'main')[0]!;
  // The planet row, which takes back a glyph dropped anywhere on it.
  const tray = () => findAll(tree, (n) => String(n.props.class ?? '').split(' ').includes('planet-row'))[0]!;
  return {
    cell,
    row,
    click: (n: { props: Record<string, unknown> }) => (n.props.onClick as () => void)(),
    down: (n: { props: Record<string, unknown> }) => fire(n, 'onPointerDown'),
    up: (n: { props: Record<string, unknown> }) => fire(n, 'onPointerUp'),
    end,
    tray,
  };
};

describe('the Conduit readout', () => {
  it('appears only with sigil allowance', () => {
    expect(html(initialState())).not.toContain('Conduit');
    expect(html(apply(conquerSanctum('Venus'), { type: 'dismiss', at: 0 }))).not.toContain('◇ Conduit');
    expect(html(mercury())).toContain('◇ Conduit · 1 left');
    expect(html(withConduitOnA())).toContain('◇ Conduit · 0 left');
  });

  it('places by click-to-pick, dispatching placeSigil stamped with the time', () => {
    const [picked, drag, sent] = [signal<Picked | null>(null), signal<Picked | null>(null), [] as Action[]];
    const first = ui(mercury(), picked, drag, sent);
    first.click(first.row('◇ Conduit'));
    const then = ui(mercury(), picked, drag, sent);
    expect(then.row('◇ Conduit').props['aria-pressed']).toBe(true);
    expect(then.cell('1,0').props['data-available']).toBe(true);
    then.click(then.cell('1,0'));
    expect(sent).toEqual([{ type: 'placeSigil', sigil: 'Conduit', cell: { q: 1, r: 0 }, at: 1234 }]);
    expect(picked.value).toBeNull();
  });

  it('places by drag, dispatching placeSigil stamped with the time', () => {
    const [picked, drag, sent] = [signal<Picked | null>(null), signal<Picked | null>(null), [] as Action[]];
    const a = ui(mercury(), picked, drag, sent);
    a.down(a.row('◇ Conduit'));
    const b = ui(mercury(), picked, drag, sent);
    b.up(b.cell('2,0'));
    b.up(b.end());
    expect(sent).toEqual([{ type: 'placeSigil', sigil: 'Conduit', cell: { q: 2, r: 0 }, at: 1234 }]);
    expect(drag.value).toBeNull();
  });

  it('picks nothing once every Conduit is placed', () => {
    const [picked, drag, sent] = [signal<Picked | null>(null), signal<Picked | null>(null), [] as Action[]];
    const v = ui(withConduitOnA(), picked, drag, sent);
    v.click(v.row('◇ Conduit'));
    v.down(v.row('◇ Conduit'));
    expect(picked.value).toBeNull();
    expect(drag.value).toBeNull();
  });

  it('takes a placed Conduit back, by double-click then click, and by drag, dispatching remove', () => {
    const [picked, drag, sent] = [signal<Picked | null>(null), signal<Picked | null>(null), [] as Action[]];
    const a = ui(withConduitOnA(), picked, drag, sent);
    (a.cell('1,0').props.onDblClick as () => void)();
    const b = ui(withConduitOnA(), picked, drag, sent);
    b.click(b.row('◇ Conduit'));
    const c = ui(withConduitOnA(), picked, drag, sent);
    c.down(c.cell('1,0'));
    const d = ui(withConduitOnA(), picked, drag, sent);
    d.up(d.tray());
    expect(sent).toEqual([
      { type: 'remove', cell: { q: 1, r: 0 }, at: 1234 },
      { type: 'remove', cell: { q: 1, r: 0 }, at: 1234 },
    ]);
    // Returned, its allowance is restored.
    expect(html(apply(withConduitOnA(), sent[0]!))).toContain('◇ Conduit · 1 left');
  });

  it('moves a placed Conduit by drag, dispatching move', () => {
    const [picked, drag, sent] = [signal<Picked | null>(null), signal<Picked | null>(null), [] as Action[]];
    const a = ui(withConduitOnA(), picked, drag, sent);
    a.down(a.cell('1,0'));
    const b = ui(withConduitOnA(), picked, drag, sent);
    b.up(b.cell('2,0'));
    expect(sent).toEqual([{ type: 'move', from: { q: 1, r: 0 }, to: { q: 2, r: 0 }, at: 1234 }]);
  });
});
