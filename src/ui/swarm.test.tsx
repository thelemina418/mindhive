import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { D } from '../engine/num';
import { apply, initialState, keyOf, reveal, SWARM, TUNING, type Action, type GameState, type Hex } from '../engine/engine';

/** The Next hive block's lines for `state`, the confirmation open. */
const list = (state: GameState) => ui(state, true).list('Next hive');
import { startFocus } from '../engine/focus.test-helper';

/** A first hive past ☿ and ♀, two ring-1 cells conquered with 10⁴ hive honey: 2 × 1.4, so 2 jelly. */
const pastVenus = (): GameState => {
  const s = initialState();
  const cells: Hex[] = [{ q: 0, r: -1 }, { q: -1, r: 0 }];
  return reveal({
    ...s,
    unsealed: ['Mercury', 'Venus'],
    hiveHoney: D(1e4),
    hive: {
      ...s.hive,
      cells: { ...s.hive.cells, ...Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const])) },
      conquered: cells.map(keyOf),
    },
  });
};

/** One render of the App with the swarm confirmation's UI state, its dispatches collected. */
const ui = (state: GameState, open = false) => {
  const sent: Action[] = [];
  const swarming = signal(open);
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), swarming };
  const tree = App(props);
  const buttons = findAll(tree, (n) => n.type === 'button');
  const button = (label: string) => buttons.find((b) => textContent(b.props.children) === label);
  const click = (label: string) => (button(label)!.props.onClick as () => void)();
  const dialog = findAll(tree, (n) => n.props['aria-label'] === 'Swarm')[0];
  const list = (name: string) => findAll(findAll(tree, (n) => n.props['aria-label'] === name), (n) => n.type === 'li').map((n) => n.props.children);
  return { sent, swarming, button, click, dialog, list, html: () => render(<App {...props} />) };
};

describe('the Swarm button', () => {
  it('is absent before ☿ and ♀', () => {
    expect(ui(reveal({ ...initialState(), unsealed: ['Mercury'] })).button('Swarm · 0 jelly')).toBeUndefined();
    expect(ui(initialState()).html()).not.toContain('Swarm ·');
  });

  it('reads Swarm · N jelly once ☿ and ♀ are unsealed, in tending', () => {
    expect(ui(pastVenus()).button('Swarm · 2 jelly')).toBeDefined();
  });

  it('is drawn disabled in focus, in a breather and while an honesty report is owed, opening nothing', () => {
    const owing: GameState = { ...pastVenus(), honesty: { awaySeconds: 60, held: D(0), tide: D(0), planets: {}, dignity: {}, diverted: D(0), stone: D(0) } };
    const resting = apply({ ...pastVenus(), banked: 300 }, { type: 'takeBreather', at: 0 });
    for (const state of [startFocus(pastVenus(), 0), resting, owing]) {
      const u = ui(state);
      const button = u.button('Swarm · 2 jelly');
      expect(button?.props['aria-disabled']).toBe(true);
      u.click('Swarm · 2 jelly');
      expect(u.swarming.value).toBe(false);
      expect(u.dialog).toBeUndefined();
    }
    expect(ui(pastVenus()).button('Swarm · 2 jelly')?.props['aria-disabled']).toBeUndefined();
  });

  it('opens the confirmation and dispatches nothing', () => {
    const { click, sent, swarming } = ui(pastVenus());
    click('Swarm · 2 jelly');
    expect(swarming.value).toBe(true);
    expect(sent).toEqual([]);
  });
});

describe('the swarm confirmation', () => {
  it('lists what resets and what is kept, from the engine’s one table, and the jelly to be gained', () => {
    const { dialog, list, html } = ui(pastVenus(), true);
    expect(dialog).toBeDefined();
    expect(list('Resets')).toEqual(SWARM.resets.map((i) => i.label));
    // Those listed only once disclosed (the vows, spec 17) are not yet.
    expect(list('Keeps')).toEqual(SWARM.keeps.filter((i) => !i.listed).map((i) => i.label));
    expect(html()).toContain('Resets');
    expect(html()).toContain('Keeps');
    expect(html()).toContain('+2 royal jelly');
  });

  it('shows the next hive: how much harder, the total after this swarm, the jelly gained and the next jelly gate', () => {
    const { list } = ui(pastVenus(), true);
    expect(list('Next hive')).toEqual(['Qliphoth ×1.05 harder · ×1.05 after 1 swarm', '+2 royal jelly', `Next jelly gate · 2 / ${TUNING.saturnJelly} · the ♄ sanctum mapped`]);
  });

  it('counts the hardening over every swarm behind the next hive, and the jelly paid before', () => {
    const s: GameState = { ...pastVenus(), swarms: 3, history: [{ kind: 'swarm', at: 0, jelly: D(300), swarms: 3 }] };
    // 1.05^4 = 1.2155…, floored to hundredths; 300 paid + 2 gained.
    expect(list(s)).toEqual(['Qliphoth ×1.05 harder · ×1.21 after 4 swarms', '+2 royal jelly', `Next jelly gate · 302 / ${TUNING.saturnJelly} · the ♄ sanctum mapped`]);
  });

  it('names no gate once every jelly gate is paid', () => {
    const s: GameState = { ...pastVenus(), swarms: 1, history: [{ kind: 'swarm', at: 0, jelly: D(5000), swarms: 1 }] };
    expect(list(s)).toHaveLength(2);
  });

  it('dispatches swarm only on Swarm, and closes', () => {
    const { click, sent, swarming } = ui(pastVenus(), true);
    click('Swarm');
    expect(sent).toEqual([{ type: 'swarm', at: 1234 }]);
    expect(swarming.value).toBe(false);
  });

  it('closes on Cancel, dispatching nothing', () => {
    const { click, sent, swarming } = ui(pastVenus(), true);
    click('Cancel');
    expect(sent).toEqual([]);
    expect(swarming.value).toBe(false);
  });

  it('is not shown when swarming is no longer possible', () => {
    expect(ui(startFocus(pastVenus(), 0), true).dialog).toBeUndefined();
  });
});

describe('the royal jelly readout', () => {
  it('is absent before the first swarm', () => {
    expect(ui(pastVenus()).html()).not.toContain('Royal jelly ·');
  });

  it('shows beside honey from the first swarm on', () => {
    const after = apply(pastVenus(), { type: 'swarm', at: 0 });
    expect(ui(after).html().replace(/<[^>]+>/g, '')).toContain('Royal jelly · 2');
  });
});
