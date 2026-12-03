/** The planet bar as built (spec 14, arrangement B · Letters by the map, #119/#120). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App } from './App';
import { dignityPips } from './format';
import { findAll, textContent } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { apply, generateHive, initialState, reveal, type GameState, type Planet } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { swarmsPaying } from '../engine/saturn.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);
const HOUR = 3600;

const tree = (state: GameState) =>
  App({ state: signal(state), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) }) as Node;
const all = (state: GameState, match: (n: Node) => boolean) => findAll(tree(state), match);
const bar = (state: GameState) => all(state, hasClass('planet-bar'))[0]!;
const arcBlock = (state: GameState) => all(state, (n) => n.props['aria-label'] === 'Arc')[0]!;
const planet = (state: GameState, p: Planet) => all(state, (n) => n.type === 'button' && n.props['data-planet'] === p)[0]!;
const pips = (n: Node) => findAll(n, (c) => c.type === 'i' && hasClass('on')(c)).length;

const after = (swarms: number, unsealed: Planet[]): GameState => {
  const s = initialState();
  return reveal({ ...s, swarms, unsealed, history: swarmsPaying(0, swarms), hive: generateHive(s.seed, swarms, unsealed) });
};
const breather = (s: GameState) => apply(reveal({ ...s, banked: 300 }), { type: 'takeBreather', at: 0 });
const modes = (s: GameState): [string, GameState][] => [
  ['tending', s],
  ['focus', startFocus(reveal({ ...s, banked: 300 }), 0)],
  ['breather', breather(s)],
];

describe('the planet bar', () => {
  it('holds the arc block, then the planets, on one line, in tending, focus and a breather', () => {
    for (const [mode, s] of modes(initialState())) {
      const children = ((bar(s).props.children as unknown[]).filter(Boolean) as Node[]).map((c) => (c.type as { name?: string }).name);
      expect(children, mode).toEqual(['ArcBlock', 'PlanetRow']);
    }
  });

  it('never wraps, and leaves sideways scrolling to phones', () => {
    const body = cssRules().find((r) => r.sel === '.planet-bar')!.body;
    expect(body).toMatch(/flex-wrap:\s*nowrap/);
  });
});

describe('the arc block', () => {
  it('names the arc, and the next arc with its step beneath it, in every mode', () => {
    for (const [mode, s] of modes(initialState())) {
      const block = arcBlock(s);
      expect(findAll(block, hasClass('arc-name')).map(textContent), mode).toEqual(['Nigredo']);
      expect(findAll(block, hasClass('arc-next')).map(textContent), mode).toEqual(['Next: Albedo · swarm once']);
    }
  });

  it('marks the crossing in the hive the arc was entered in, and not after', () => {
    const entered = arcBlock(after(1, ['Mercury', 'Venus']));
    expect(textContent(findAll(entered, hasClass('arc-name'))[0]!)).toBe('Albedo begins');
    expect(hasClass('milestone')(entered)).toBe(true);
    const later = arcBlock(after(2, ['Mercury', 'Venus']));
    expect(textContent(findAll(later, hasClass('arc-name'))[0]!)).toBe('Albedo');
    expect(textContent(findAll(later, hasClass('arc-next'))[0]!)).toBe('Next: Citrinitas · unseal ♄');
    expect(hasClass('milestone')(later)).toBe(false);
  });

  it('names Rubedo with nothing after it', () => {
    const s = { ...after(3, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']), abyssCrossed: true };
    expect(findAll(arcBlock(s), hasClass('arc-next'))).toHaveLength(0);
  });

  it('reads Next: Rubedo · cross the Abyss in Citrinitas', () => {
    const s = after(3, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']);
    expect(textContent(findAll(arcBlock(s), hasClass('arc-next'))[0]!)).toBe('Next: Rubedo · cross the Abyss');
  });

  it('has left the Ledger', () => {
    const html = render(<App state={signal(initialState())} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
    const ledger = html.match(/<div class="ledger"[\s\S]*?<\/div>/)![0];
    expect(ledger).not.toContain('Nigredo');
  });
});

describe('Dignity on a planet', () => {
  it('is a pip per doubling of its hours this hive, up to five', () => {
    expect([0, 0.5, 1, 3, 7, 15, 31, 1000].map(dignityPips)).toEqual([0, 1, 1, 2, 3, 4, 5, 5]);
  });

  it('draws five pips under each planet, ☉ included (ADR 0013), filled as its Dignity, in every mode', () => {
    const s = reveal({ ...initialState(), dignity: { Moon: 3 * HOUR, Sun: 1 * HOUR } });
    for (const [mode, m] of modes(s)) {
      const moon = planet(m, 'Moon');
      expect(findAll(moon, (c) => c.type === 'i'), mode).toHaveLength(5);
      expect(pips(moon), mode).toBe(2);
      expect(findAll(planet(m, 'Sun'), (c) => c.type === 'i'), mode).toHaveLength(5);
      expect(pips(planet(m, 'Sun')), mode).toBe(1);
    }
  });

  it('reads its factor in the planet’s name, only once there is some', () => {
    const s = reveal({ ...initialState(), dignity: { Moon: 3 * HOUR } });
    expect(planet(s, 'Moon').props['aria-label']).toBe('☽ Moon · 1 left · Dignity ×1.2 · Hour ☽');
    expect(planet(initialState(), 'Moon').props['aria-label']).toBe('☽ Moon · 1 left · Hour ☽');
  });

  it('never reads its factor above what it gives, as the Inspector reads it: half an hour is ×1.05 (×1.0585)', () => {
    const s = reveal({ ...initialState(), dignity: { Moon: HOUR / 2 } });
    expect(planet(s, 'Moon').props['aria-label']).toBe('☽ Moon · 1 left · Dignity ×1.05 · Hour ☽');
  });
});

describe('a rectified planet', () => {
  it('wears a second ring outside its level ring', () => {
    const s = after(3, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']);
    const k = s.hive.shells.Sun!;
    const rectified: GameState = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { kind: 'open' } }, conquered: [...s.hive.conquered, k] } };
    const outer = (st: GameState) => findAll(planet(st, 'Sun'), (c) => c.type === 'circle' && hasClass('rectified')(c));
    expect(outer(s)).toHaveLength(0);
    expect(outer(rectified)).toHaveLength(1);
  });
});

describe('the path letters by the map', () => {
  const letters = (s: GameState) => all(s, (n) => n.props['aria-label'] === 'Paths')[0]!;

  it('stand on the map, not in the bar', () => {
    const s = initialState();
    expect(findAll(bar(s), (n) => n.props['aria-label'] === 'Paths')).toHaveLength(0);
    const map = all(s, hasClass('map'))[0]!;
    expect(findAll(map, (n) => n.props['aria-label'] === 'Paths')).toHaveLength(1);
  });

  it('are grouped by arc, each group named', () => {
    const s = after(2, ['Mercury', 'Venus']);
    const groups = findAll(letters(s), (n) => n.type === 'ul');
    expect(groups.map((g) => g.props['aria-label'])).toEqual(['Nigredo', 'Albedo']);
    expect(groups.map((g) => findAll(g, (n) => n.type === 'button').length)).toEqual([6, 5]);
  });

  it('are drawn in focus and a breather as in tending', () => {
    for (const [mode, s] of modes(initialState())) expect(findAll(letters(s), (n) => n.type === 'button'), mode).toHaveLength(6);
  });
});
