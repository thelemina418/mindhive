/** The bivouac on screen (spec 13, ADR 0010): the bar, the faint map, the Queen row in the column, and the jelly Inspector. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type Inspected } from './App';
import { Inspector } from './Inspector';
import { bivouacHive } from './appHive';
import { HiveMap } from './HiveMap';
import { SwarmDialog } from './SwarmDialog';
import { Grimoire } from './Grimoire';
import { findAll, textContent } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { apply, foundedHive, grimoireEntries, initialState, isTargetable, remainingSigils, reveal, type Action, type Hex, type Concept, type GameState } from '../engine/engine';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);

/** A first hive past ☿ and ♀ with a habit planned, swarmed into the bivouac holding `jelly` royal jelly. */
const inBivouac = (jelly = 1e6, over: Partial<GameState> = {}): GameState => {
  let s = reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'], royalJelly: D(jelly) });
  s = apply(s, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  s = { ...s, plan: { habit: s.habits[0]!.id, hour: null, length: 25 } };
  return reveal({ ...apply(s, { type: 'swarm', at: 0 }), ...over });
};

/** The bivouac's state after `found`: a founded hive, back in tending. */
const founded = (s: GameState = inBivouac()) => apply(s, { type: 'found', at: 0 });

const ui = (state: GameState, inspected = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, begin: signal(null) };
  const tree = App(props);
  const all = (match: (n: Node) => boolean) => findAll(tree, match);
  const bar = () => all(hasClass('session-bar'))[0]!;
  const side = () => all(hasClass('side'))[0]!;
  const buttons = (within: unknown) => findAll(within, (n) => n.type === 'button');
  const named = (within: unknown, name: string) => buttons(within).find((b) => textContent(b) === name);
  return { sent, tree, all, bar, side, buttons, named, html: () => render(<App {...props} />) };
};

describe('the session bar in the bivouac', () => {
  it('reads Bivouac, with Found the hive its one action', () => {
    const v = ui(inBivouac());
    expect(render(findAll(v.bar(), hasClass('status'))[0]!)).toContain('Bivouac');
    const main = findAll(v.bar(), hasClass('bar-main'))[0]!;
    expect(findAll(main, (n) => n.type === 'button').map(textContent)).toEqual(['Found the hive']);
  });

  it('sends found on Found the hive, stamped with the time', () => {
    const v = ui(inBivouac());
    (v.named(v.bar(), 'Found the hive')!.props.onClick as () => void)();
    expect(v.sent).toEqual([{ type: 'found', at: 1234 }]);
  });

  it('offers no breather while one is banked: it waits for the founding', () => {
    const v = ui(inBivouac(1e6, { banked: 600 }));
    expect(textContent(v.bar())).not.toContain('Take breather');
    expect(v.named(v.bar(), 'Found the hive')).toBeDefined();
  });

  it('reads Tending again once the hive is founded', () => {
    expect(render(findAll(ui(founded()).bar(), hasClass('status'))[0]!)).toContain('Tending');
  });
});

describe('the map in the bivouac', () => {
  it('draws the next hive faintly, as founding would deploy it', () => {
    const s = apply(inBivouac(), { type: 'buyQueen', item: 'kit', max: false, at: 0 });
    const v = ui(s);
    const maps = v.all(hasClass('map'));
    expect(maps).toHaveLength(1);
    expect(hasClass('bivouac')(maps[0]!)).toBe(true);
    // The starting kit's cell, sealed in the hive laid out and open in the one founding deploys, is drawn open.
    const deployed = foundedHive(s);
    const kitCell = Object.keys(deployed.cells).find((k) => deployed.cells[k]!.kind === 'open' && s.hive.cells[k]!.kind !== 'open')!;
    expect(kitCell).toBeDefined();
    expect(v.html()).toMatch(new RegExp(`data-state="open" data-cell="${kitCell}"`));
  });

  it('keeps the very same hive between renders until a Queen buy changes it, so what is derived from it stays cached', () => {
    const mapHive = (state: GameState) => {
      const children = [ui(state).all(hasClass('map'))[0]!.props.children].flat() as Node[];
      return children.find((c) => c?.type === (HiveMap as unknown))!.props.hive;
    };
    const s = inBivouac();
    const first = mapHive(s);
    expect(mapHive({ ...s, mute: true })).toBe(first);
    const bought = apply(s, { type: 'buyQueen', item: 'kit', max: false, at: 0 });
    expect(mapHive(bought)).not.toBe(first);
    expect(mapHive(bought)).toEqual(foundedHive(bought));
  });

  it('is faint: the stylesheet lowers the bivouac map’s opacity', () => {
    const body = cssRules()
      .filter((r) => r.sel === '.map.bivouac .hive-map')
      .map((r) => r.body)
      .join(';');
    const opacity = Number(body.match(/opacity:\s*([\d.]+)/)?.[1]);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
  });

  it('is drawn in full once the hive is founded', () => {
    expect(ui(founded()).all(hasClass('bivouac'))).toHaveLength(0);
  });
});

describe('the side column in the bivouac', () => {
  const queenRow = (v: ReturnType<typeof ui>) => findAll(v.side(), (n) => n.props['aria-label'] === 'Queen row');

  it('holds the Queen row, and no Zodiac table', () => {
    const v = ui(inBivouac());
    expect(queenRow(v)).toHaveLength(1);
    expect(findAll(v.side(), (n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(0);
  });

  it('buys on a click there', () => {
    const v = ui(inBivouac());
    const item = findAll(queenRow(v), (n) => n.props['data-queen'] === 'kit')[0]!;
    expect(item.props['aria-disabled']).toBeUndefined();
    (item.props.onClick as (e: { shiftKey: boolean }) => void)({ shiftKey: false });
    expect(v.sent).toEqual([{ type: 'buyQueen', item: 'kit', max: false, at: 1234 }]);
  });

  it('shows the Conduit bought at the end of the planet row', () => {
    const s = apply(inBivouac(), { type: 'buyQueen', item: 'conduit', max: false, at: 0 });
    const row = ui(s).all(hasClass('planet-bar'))[0]!;
    // ☿'s permanent Conduit, and the one bought.
    expect(textContent(row)).toContain('Conduit · 2 left');
  });
});

describe('tending after the founding', () => {
  it('has no Queen row and no tab strip in the column', () => {
    const v = ui(founded());
    expect(findAll(v.side(), (n) => n.props['aria-label'] === 'Queen row')).toHaveLength(0);
    expect(v.all((n) => n.props.role === 'tab')).toHaveLength(0);
    expect(findAll(v.side(), (n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(1);
  });

  it('opens the Inspector on the Queen levels bought, read-only, from the Ledger’s royal jelly', () => {
    let s = inBivouac();
    s = apply(s, { type: 'buyQueen', item: 'kit', max: false, at: 0 });
    s = apply(s, { type: 'buyQueen', item: 'kit', max: false, at: 0 });
    s = founded(s);
    const inspected = signal<Inspected | null>(null);
    const v = ui(s, inspected);
    const jelly = findAll(v.all(hasClass('ledger')), (n) => n.type === 'button' && textContent(n).startsWith('Royal jelly'))[0]!;
    (jelly.props.onClick as () => void)();
    expect(inspected.value).toBe('queen');
    const panel = ui(s, inspected).all(hasClass('inspector'))[0]!;
    const text = textContent(panel);
    const kit = findAll(panel, (n) => n.type === 'tr' && textContent(n).startsWith('Starting kit'))[0]!;
    expect(findAll(kit, (n) => n.type === 'td').map(textContent)).toEqual(['2', '2 ring-1 cells open in each new hive']);
    expect(text).toContain('Queen row');
    expect(findAll(panel, (n) => n.type === 'button')).toHaveLength(0);
  });
});

describe('the Swarm dialog', () => {
  it('says the jelly is spent in the bivouac, before the new hive is founded', () => {
    const s = reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] });
    const text = textContent(SwarmDialog({ state: s, open: signal(true), dispatch: () => {}, now: () => 0 }));
    expect(text).toMatch(/bivouac/i);
    expect(text).toMatch(/before .*found/i);
  });
});

describe('the Grimoire', () => {
  it('holds a Bivouac entry from the first swarm', () => {
    const before = reveal({ ...initialState(), unsealed: ['Mercury', 'Venus'] });
    expect(grimoireEntries(before).map((e) => e.concept)).not.toContain('Bivouac');
    const s = inBivouac();
    expect(grimoireEntries(s).map((e) => e.concept)).toContain('Bivouac');
    const html = render(<Grimoire state={s} entry={signal<Concept | null>('Bivouac')} dispatch={() => {}} now={() => 0} />);
    expect(html).toContain('Bivouac');
    expect(html).toMatch(/Found the hive/);
  });
});

describe('the Inspector in the bivouac (#158)', () => {
  /** The Inspector's element in the App's tree, rendering the components above it but not it. */
  const inspector = (tree: unknown): Node | undefined => {
    if (Array.isArray(tree)) return tree.map(inspector).find(Boolean);
    if (!tree || typeof tree !== 'object' || !('props' in tree)) return undefined;
    const node = tree as Node;
    if (node.type === (Inspector as unknown)) return node;
    if (typeof node.type === 'function') return inspector((node.type as (p: unknown) => unknown)(node.props));
    return inspector(node.props.children);
  };
  const hexOf = (k: string): Hex => {
    const [q, r] = k.split(',').map(Number);
    return { q: q!, r: r! };
  };
  /** In the bivouac with three levels of the starting kit bought. */
  const withKit = () => [1, 2, 3].reduce((st) => apply(st, { type: 'buyQueen', item: 'kit', max: false, at: 0 }), inBivouac());

  it('reads each starting kit cell as open, as the map draws it', () => {
    const s = withKit();
    const deployed = foundedHive(s);
    const kitCells = Object.keys(deployed.cells).filter((k) => deployed.cells[k]!.kind === 'open' && s.hive.cells[k]!.kind !== 'open');
    expect(kitCells.length).toBeGreaterThan(0);
    for (const k of kitCells) {
      const v = ui(s, signal<Inspected | null>(hexOf(k)));
      expect(v.html()).toMatch(new RegExp(`data-state="open" data-cell="${k}"`));
      const text = textContent(v.all(hasClass('inspector'))[0]);
      expect(text).toContain('Open cell');
      expect(text).not.toContain('Resistance');
    }
  });

  it('reads the hive the map draws: the furnished one, its permanent Conduit in the allowance', () => {
    const s = apply(inBivouac(), { type: 'buyQueen', item: 'conduit', max: false, at: 0 });
    const v = ui(s);
    const state = inspector(v.tree)!.props.state as GameState;
    expect(state.hive).toBe(bivouacHive(s));
    // ☿'s permanent Conduit and the one bought, as the planet row shows.
    expect(remainingSigils(state, 'Conduit')).toBe(2);
    expect(textContent(v.all(hasClass('planet-bar'))[0])).toContain('Conduit · 2 left');
  });

  it('draws Target disabled on a qliphah of the drawn hive: targeting waits for tending', () => {
    const s = withKit();
    const hive = foundedHive(s);
    const cell = Object.keys(hive.cells)
      .map(hexOf)
      .find((c) => isTargetable(hive, c) && !isTargetable(s.hive, c))!;
    expect(cell).toBeDefined();
    const v = ui(s, signal<Inspected | null>(cell));
    const target = v.named(v.all(hasClass('inspector'))[0], 'Target')!;
    expect(target.props.disabled).toBe(true);
    (target.props.onClick as (() => void) | undefined)?.();
    expect(v.sent).toEqual([]);
  });

  it('reads the game state itself once the hive is founded', () => {
    const s = founded();
    expect(inspector(ui(s).tree)!.props.state).toBe(s);
  });
});
