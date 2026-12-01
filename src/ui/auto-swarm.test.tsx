/** The auto-swarm control, its Inspector and the summary's swarm (spec 08, #55). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type Inspected } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { apply, DIRECTIONS, keyOf, reveal, type Action, type GameState } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';
import { startFocus } from '../engine/focus.test-helper';

/** A Rubedo game whose hive would pay 6 royal jelly, its last swarm having paid `last`. */
function rubedo(autoSwarm: GameState['autoSwarm'] = { on: false, threshold: null }, last = 17): GameState {
  const s = citrinitasState();
  const ring1 = DIRECTIONS.map(keyOf);
  const cells = { ...s.hive.cells, ...Object.fromEntries(ring1.map((k) => [k, { kind: 'open' } as const])) };
  const history = [...s.history.slice(0, -1), { kind: 'swarm', at: 0, jelly: D(last), swarms: s.swarms } as const];
  return reveal({ ...s, abyssCrossed: true, autoSwarm, history, hive: { ...s.hive, cells, conquered: ring1 } });
}

/** One render of the App over `state`, its dispatches collected. */
const ui = (state: GameState, inspected: Inspected | null = null) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 7, picked: signal(null), drag: signal(null), inspected: signal(inspected), begin: signal(null) };
  const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
  const button = (label: string) => find((n) => n.type === 'button' && n.props.children === label)[0];
  const click = (label: string) => (button(label)!.props.onClick as () => void)();
  const input = (label: string, value: string) => {
    const hit = find((n) => n.props['aria-label'] === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onChange as (e: unknown) => void)({ currentTarget: { value } });
  };
  return { sent, props, button, click, input, html: () => render(<App {...props} />) };
};

describe('the auto-swarm control', () => {
  it('reads Auto-swarm · off, or the threshold it is set at', () => {
    expect(ui(rubedo()).button('Auto-swarm · off')).toBeDefined();
    expect(ui(rubedo({ on: true, threshold: D(40) })).button('Auto-swarm · at 40 royal jelly')).toBeDefined();
    expect(ui(rubedo({ on: false, threshold: D(40) })).button('Auto-swarm · off')).toBeDefined();
  });

  it('is absent before the crossing', () => {
    expect(ui(reveal({ ...rubedo(), abyssCrossed: false })).html()).not.toContain('Auto-swarm ·');
  });

  it('is drawn disabled in focus and in a breather, opening nothing', () => {
    const resting = apply({ ...rubedo(), banked: 300 }, { type: 'takeBreather', at: 0 });
    for (const state of [startFocus(rubedo(), 0), resting]) {
      const u = ui(state);
      expect(u.button('Auto-swarm · off')?.props['aria-disabled']).toBe(true);
      u.click('Auto-swarm · off');
      expect(u.props.inspected.value).toBeNull();
    }
    expect(ui(rubedo()).button('Auto-swarm · off')?.props['aria-disabled']).toBeUndefined();
  });

  it('opens the Inspector on auto-swarm, dispatching nothing', () => {
    const u = ui(rubedo());
    u.click('Auto-swarm · off');
    expect(u.props.inspected.value).toBe('autoSwarm');
    expect(u.sent).toEqual([]);
  });
});

describe('the auto-swarm Inspector', () => {
  it('suggests the jelly the last swarm paid, and turns on at it', () => {
    const u = ui(rubedo(), 'autoSwarm');
    expect(u.html()).toContain('Last swarm paid 17 royal jelly');
    expect(u.html()).toContain('A swarm now · 6 royal jelly');
    expect(u.html()).not.toContain('Swarms by itself');
    u.click('Turn on at 17');
    expect(u.sent).toHaveLength(1);
    const [sent] = u.sent as [Extract<Action, { type: 'setAutoSwarm' }>];
    expect(sent).toMatchObject({ type: 'setAutoSwarm', setting: { on: true }, at: 7 });
    expect(sent.setting.threshold!.eq(17)).toBe(true);
  });

  it('sets the threshold typed, keeping the switch as it is', () => {
    const u = ui(rubedo({ on: true, threshold: D(40) }), 'autoSwarm');
    u.input('Auto-swarm threshold, royal jelly', '60');
    const [sent] = u.sent as [Extract<Action, { type: 'setAutoSwarm' }>];
    expect(sent).toMatchObject({ type: 'setAutoSwarm', setting: { on: true } });
    expect(sent.setting.threshold!.eq(60)).toBe(true);
  });

  it('sends nothing for a threshold left empty', () => {
    const u = ui(rubedo(), 'autoSwarm');
    u.input('Auto-swarm threshold, royal jelly', ' ');
    expect(u.sent).toEqual([]);
  });

  it('turns off, keeping the threshold', () => {
    const u = ui(rubedo({ on: true, threshold: D(40) }), 'autoSwarm');
    u.click('Turn off');
    const [sent] = u.sent as [Extract<Action, { type: 'setAutoSwarm' }>];
    expect(sent).toMatchObject({ type: 'setAutoSwarm', setting: { on: false } });
    expect(sent.setting.threshold!.eq(40)).toBe(true);
  });

  it('applies what it sends', () => {
    const u = ui(rubedo(), 'autoSwarm');
    u.click('Turn on at 17');
    const on = apply(rubedo(), u.sent[0]!);
    expect(ui(on).button('Auto-swarm · at 17 royal jelly')).toBeDefined();
  });
});

describe('the summary of an auto-swarm', () => {
  it('shows Swarmed · +jelly royal jelly after a session', () => {
    const ended = apply(startFocus(rubedo({ on: true, threshold: D(6) }), 0), { type: 'endFocus', at: 1 });
    expect(ui(ended).html()).toContain('Swarmed · +6 royal jelly');
  });

  it('shows it after a breather', () => {
    const resting = apply({ ...rubedo({ on: true, threshold: D(6) }), banked: 300 }, { type: 'takeBreather', at: 0 });
    expect(ui(apply(resting, { type: 'endBreather', at: 1000 })).html()).toContain('Swarmed · +6 royal jelly');
  });

  it('shows nothing of a swarm when none was made', () => {
    expect(ui(apply(startFocus(rubedo(), 0), { type: 'endFocus', at: 1 })).html()).not.toContain('Swarmed');
  });
});

describe('the stylesheets draw auto-swarm in gold and ground only', () => {
  it('use no colour but var(--gold) and var(--ground) in any auto-swarm rule', () => {
    const rules = cssRules().filter((r) => r.sel.includes('auto-swarm'));
    expect(rules.length).toBeGreaterThan(0);
    for (const r of rules) {
      const colours = [...r.body.matchAll(/var\(--([a-z-]+)\)|#[0-9a-f]{3,8}\b|rgba?\(/gi)].map((m) => m[1] ?? m[0]);
      expect(colours.every((c) => c === 'gold' || c === 'ground'), r.sel).toBe(true);
    }
  });
});
