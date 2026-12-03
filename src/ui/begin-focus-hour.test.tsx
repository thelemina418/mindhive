import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type BeginDraft } from './App';
import { findAll } from './vnode.test-helper';
import { createHost } from './host';
import { ui } from './beginFocus.test-helper';
import { apply, initialState, type GameState } from '../engine/engine';

describe('the Begin focus dialog’s Hour (spec 15)', () => {
  /** Running ♂ (h1), ♂ and ♃ unsealed: ♂ at Dignity ×1.12 (1.3 h), ♃ at 3.4 h, level 3 of 5 h for 4. */
  const running = (): GameState => ({
    ...apply({ ...initialState(), unsealed: ['Mars', 'Jupiter'] }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 }),
    dignity: { Mars: 1.3 * 3600 },
    planetTime: { Jupiter: 3.4 * 3600 },
  });
  const text = (html: string) => html.replace(/<[^>]+>/g, '');

  it('offers the unsealed planets but ☉, opening on the plan’s Hour', () => {
    const u = ui({ ...running(), plan: { habit: 'h1', hour: 'Jupiter', length: null } });
    u.click('Begin focus');
    const options = u.find((n) => n.type === 'option' && ['Moon', 'Mars', 'Jupiter', 'Sun'].includes(String(n.props.value)));
    expect(options.map((n) => [n.props.value, n.props.children])).toEqual([['Moon', '☽ Moon'], ['Mars', '♂ Mars'], ['Jupiter', '♃ Jupiter']]);
    expect(u.begin.value!.hour).toBe('Jupiter');
  });

  it('opens a new plan on its habit’s planet', () => {
    const u = ui(running());
    u.click('Begin focus');
    expect(text(u.html())).toContain('Hour ♂');
  });

  it('names both planets: the habit’s with its Dignity, and the Hour with its level progress', () => {
    const u = ui({ ...running(), plan: { habit: 'h1', hour: 'Jupiter', length: null } });
    u.click('Begin focus');
    expect(text(u.html())).toContain('Running · ♂ Dignity ×1.12 · Hour ♃ (3 → 4 in 1.6 h)');
  });

  it('with no habit, the Hour alone', () => {
    const u = ui(running());
    u.click('Begin focus');
    u.choose('habit', '');
    u.choose('hour', 'Moon');
    expect(text(u.html())).toContain('No habit · Hour ☽ (0 → 1 in 0.5 h)');
  });

  it('begins on the Hour chosen', () => {
    const u = ui(running());
    u.click('Begin focus');
    u.choose('hour', 'Jupiter');
    u.click('Begin');
    expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Jupiter', at: 42 }]);
  });

  it('saves the Hour to the plan as soon as it changes, and keeps it when the habit changes', () => {
    const host = createHost(apply(running(), { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 }), 0);
    const begin = signal<BeginDraft | null>(null);
    const find = (match: (n: VNode<Record<string, unknown>>) => boolean) =>
      findAll(App({ state: host.state, dispatch: host.dispatch, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin }), match as never);
    const choose = (name: string, value: string) => (find((n) => n.props.name === name)[0]!.props.onInput as (e: unknown) => void)({ currentTarget: { value } });
    (find((n) => n.type === 'button' && n.props.children === 'Begin focus')[0]!.props.onClick as () => void)();
    choose('hour', 'Jupiter');
    expect(host.state.value.plan).toMatchObject({ habit: 'h1', hour: 'Jupiter' });
    // Reading has not been worked yet; the Hour chosen stays all the same (spec 15).
    choose('habit', 'h2');
    expect(host.state.value.plan).toMatchObject({ habit: 'h2', hour: 'Jupiter' });
    expect(begin.value!.hour).toBe('Jupiter');
  });

  it('with no Hour chosen yet, the first habit chosen sets it, and changing the habit then leaves it', () => {
    const host = createHost(apply(running(), { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 }), 0);
    const begin = signal<BeginDraft | null>(null);
    const find = (match: (n: VNode<Record<string, unknown>>) => boolean) =>
      findAll(App({ state: host.state, dispatch: host.dispatch, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin }), match as never);
    const choose = (name: string, value: string) => (find((n) => n.props.name === name)[0]!.props.onInput as (e: unknown) => void)({ currentTarget: { value } });
    (find((n) => n.type === 'button' && n.props.children === 'Begin focus')[0]!.props.onClick as () => void)();
    // The sheet opens on Running ♂ with no Hour chosen yet.
    expect(begin.value).toMatchObject({ habit: 'h1', hour: null });
    choose('habit', 'h2');
    expect(host.state.value.plan).toMatchObject({ habit: 'h2', hour: 'Moon' });
    choose('habit', 'h1');
    expect(host.state.value.plan).toMatchObject({ habit: 'h1', hour: 'Moon' });
    expect(begin.value!.hour).toBe('Moon');
  });

  it('with no habit and no Hour chosen, begins on ☽ without choosing it', () => {
    const u = ui(running());
    u.click('Begin focus');
    u.choose('habit', '');
    expect(text(u.html())).toContain('No habit · Hour ☽');
    u.click('Begin');
    expect(u.sent).toEqual([{ type: 'beginFocus', habit: null, minutes: 25, at: 42 }]);
  });
});
