/** The side column (spec 13): a Ledger that only reports, the standing settings under the Inspector, then the Zodiac. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { apply, DIRECTIONS, initialState, keyOf, reveal, type Action, type GameState, type Hex } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';
import { startFocus } from '../engine/focus.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const BESIDE_A: Hex = { q: 1, r: -1 };
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

/** Nigredo with a target set: the Conquest entry and the tithe are disclosed. */
const nigredoTargeting = () =>
  run(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 }, { type: 'place', variety: 'Luna', cell: A, at: 0 }, { type: 'target', cell: BESIDE_A, at: 0 });
/** Citrinitas, ♄ unsealed after a swarm: auto-buy is disclosed. */
const citrinitas = () => reveal({ ...initialState(), honey: D(60), swarms: 1, unsealed: ['Saturn'] });
/** Rubedo, past the crossing: auto-swarm is disclosed. */
const rubedo = () => {
  const s = citrinitasState();
  const ring1 = DIRECTIONS.map(keyOf);
  const cells = { ...s.hive.cells, ...Object.fromEntries(ring1.map((k) => [k, { kind: 'open' } as const])) };
  return reveal({ ...s, abyssCrossed: true, autoSwarm: { on: true, threshold: D(30) }, hive: { ...s.hive, cells, conquered: ring1 } });
};

/** One render of the App over `state`, its dispatches collected. */
const ui = (state: GameState) => {
  const sent: Action[] = [];
  const inspected = signal(null);
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 7, picked: signal(null), drag: signal(null), inspected, begin: signal(null) });
  const all = (match: (n: Node) => boolean, within: unknown = tree) => findAll(within, match);
  const labelled = (label: string) => all((n) => n.props['aria-label'] === label);
  const settings = () => labelled('Standing settings');
  /** The standing settings, a line each, as the screen reads them. */
  const lines = () => all((n) => String(n.props.class ?? '').split(' ').includes('setting'), settings()).map(textContent);
  return { sent, inspected, tree, all, labelled, settings, lines };
};

describe('the Ledger', () => {
  it('only reports: the one control it holds besides its readouts is Swarm', () => {
    for (const s of [nigredoTargeting(), citrinitas(), rubedo()]) {
      const ledger = ui(s).labelled('Ledger');
      const buttons = findAll(ledger, (n) => n.type === 'button').map((b) => ({ class: b.props.class, text: textContent(b) }));
      // Honey and a hinted Goal are readouts that open the Inspector or the Grimoire, not settings.
      const controls = buttons.filter((b) => !String(b.class).split(' ').includes('opens'));
      expect(controls.every((b) => b.text.startsWith('Swarm ·')), JSON.stringify(controls)).toBe(true);
      expect(findAll(ledger, (n) => n.props['aria-label'] === 'Tithe')).toHaveLength(0);
      expect(textContent(ledger)).not.toContain('Auto-swarm');
    }
    expect(findAll(ui(rubedo()).labelled('Ledger'), (n) => n.props.class === 'swarm-button')).toHaveLength(1);
  });
});

describe('the standing settings', () => {
  it('are absent while nothing is disclosed', () => {
    expect(ui(initialState()).settings()).toHaveLength(0);
  });

  it('show the tithe while a target exists, in Nigredo', () => {
    expect(ui(nigredoTargeting()).lines()).toEqual(['Tithe · LightEvenHeavy']);
  });

  it('show auto-buy from Citrinitas', () => {
    expect(ui(citrinitas()).lines()).toEqual(['Auto-buy · on']);
  });

  it('show the tithe, auto-buy and auto-swarm in Rubedo, in that order', () => {
    const s = rubedo();
    // A target beside the conquered ring, set on the hive as targeting it would.
    const targeting = reveal({ ...s, hive: { ...s.hive, target: { q: 2, r: 0 } } });
    expect(ui(s).lines()).toEqual(['Auto-buy · on', 'Auto-swarm at 30 jelly']);
    expect(ui(targeting).lines()).toEqual(['Tithe · LightEvenHeavy', 'Auto-buy · on', 'Auto-swarm at 30 jelly']);
  });

  it('stand in the toolbar at the map’s lower edge, before the zoom cluster, and nowhere in the side column', () => {
    const v = ui(citrinitas());
    const map = v.all((n) => String(n.props.class ?? '').split(' ').includes('map'))[0]!;
    const toolbar = findAll(map, (n) => n.props['aria-label'] === 'Map toolbar');
    expect(toolbar).toHaveLength(1);
    expect(findAll(toolbar, (n) => n.props['aria-label'] === 'Standing settings')).toHaveLength(1);
    const side = v.all((n) => n.props.class === 'side')[0]!;
    expect(findAll(side, (n) => n.props['aria-label'] === 'Standing settings')).toHaveLength(0);
    expect(textContent(side)).not.toMatch(/Auto-buy|Tithe ·|Auto-swarm/);
  });

  it('are drawn disabled in focus, sending nothing', () => {
    const v = ui(startFocus(rubedo(), 0));
    const buttons = findAll(v.settings(), (n) => n.type === 'button');
    expect(buttons.length).toBeGreaterThan(1);
    expect(buttons.every((b) => b.props['aria-disabled'] === true)).toBe(true);
    for (const b of buttons) (b.props.onClick as () => void)();
    expect(v.sent).toEqual([]);
    expect(v.inspected.value).toBeNull();
  });

  it('set auto-buy in tending', () => {
    const v = ui(citrinitas());
    (findAll(v.settings(), (n) => n.type === 'button')[0]!.props.onClick as () => void)();
    expect(v.sent).toEqual([{ type: 'setAutoBuy', on: false, at: 7 }]);
  });
});

describe('the focus and breather panels', () => {
  it('show the same column in focus, with the Stone bar, the settings still at the map’s edge', () => {
    const v = ui(startFocus(rubedo(), 0));
    const html = render(v.labelled('Focus')[0]!);
    expect(html).not.toContain('aria-label="Standing settings"');
    expect(v.settings()).toHaveLength(1);
    expect(html).toContain('aria-label="Zodiac"');
    expect(html).toMatch(/Stone ·/);
  });

  it('put the calm line on top in a breather: the column’s first line, above the Inspector', () => {
    const resting = apply({ ...rubedo(), banked: 300 }, { type: 'takeBreather', at: 0 });
    const side = ui(resting).all((n) => n.props.class === 'side')[0]!;
    const first = [side.props.children].flat().find(Boolean) as Node;
    expect(textContent(first)).toBe('Step away. The hive is working.');
    expect(ui(startFocus(rubedo(), 0)).all((n) => n.props.class === 'calm')).toHaveLength(0);
  });
});

/** The map-edge toolbar's place on the page (spec 16), as the stylesheet sets it. */
describe('the map-edge toolbar’s place', () => {
  const rules = (sel: string, media?: string) =>
    cssRules()
      .filter((r) => r.media === media && r.sel.split(',').map((x) => x.trim()).includes(sel))
      .map((r) => r.body)
      .join(';');
  const DESKTOP = '@media (min-width: 48rem) and (min-height: 37.5rem)';

  it('sets its words at the label size, every changing number tabular', () => {
    expect(rules('.map-toolbar')).toMatch(/font-size:\s*0\.8rem/);
    expect(rules('.map-toolbar')).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it('falls under the map’s frame, never over it, so it covers none of its cells', () => {
    expect(rules('.map-toolbar')).not.toMatch(/position:\s*absolute/);
    expect(rules('.zoom-cluster')).not.toMatch(/position:\s*absolute/);
    // On phones the map is a square as wide as the screen; ring 5 reaches 10.3 of the frame's 170 units past its foot (6.04% of its width).
    expect(parseFloat(rules('.map-toolbar').match(/margin-top:\s*([\d.]+)%/)![1]!)).toBeGreaterThanOrEqual(6.04);
  });

  it('takes its line under the map from 768×600, the map giving it the height, right-aligned left of the side column', () => {
    expect(rules('.map', DESKTOP)).toMatch(/flex-direction:\s*column/);
    expect(rules('.map .hive-map', DESKTOP)).toMatch(/min-height:\s*0/);
    expect(rules('.map .hive-map', DESKTOP)).toMatch(/flex:\s*1 1 0/);
    expect(rules('.map .map-toolbar', DESKTOP)).not.toMatch(/position:\s*absolute/);
    expect(rules('.map .zoom-cluster', DESKTOP)).toBe('');
  });

  it('draws a setting outside tending disabled, never removed', () => {
    expect(rules(".standing button[aria-disabled='true']")).toMatch(/opacity:\s*0\.4/);
  });
});

/**
 * The column's fit (spec 13), as a sum of the heights the stylesheet fixes in
 * the column from 768×600 up, against the room left under the bar, the ledger
 * and the planet row. The parts the stylesheet leaves to their text are
 * measured once in Chromium at 1280×800 and named here; screenshots at spec
 * 09's sizes check the sum against the page.
 */
describe('the side column’s fit', () => {
  const REM = 16;
  /** The bar (4rem), the ledger on one line and the planet row, above the column. Measured. */
  const ABOVE = 168;
  /** A readout line in the panel (the calm line, the breather note, the Stone bar or Multiplicatio) at a line-height of 1.35. */
  const LINE = 1.35 * REM;
  /** The Zodiac's numerals, I to III, at 0.8rem. Measured. */
  const THEAD = 15.3;
  /** The Inspector's box: its fixed height, its padding and its border. */
  const inspectorBox = () => {
    const rules = cssRules().filter((r) => r.sel === '.inspector' && !r.media);
    return length('.inspector', 'height', rules) + 2 * shorthand('.inspector', 'padding', 0, rules) + 2;
  };

  const desktop = () => cssRules().filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
  const body = (sel: string, rules = desktop()) =>
    rules
      .filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))
      .map((r) => r.body)
      .join(';');
  /** A length the rule for `sel` declares for `prop`, in px (rem only, as the stylesheet writes them). */
  const length = (sel: string, prop: string, rules = desktop()): number => {
    const m = body(sel, rules).match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)rem`));
    expect(m, `${sel} { ${prop} }`).not.toBeNull();
    return Number(m![1]) * REM;
  };
  /** One length of a shorthand (`padding: 0.5rem`, `margin: 0 0 0.25rem`), in px: the `at`-th, or the first if it has one only. */
  const shorthand = (sel: string, prop: string, at = 0, rules = desktop()): number => {
    const m = body(sel, rules).match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`));
    expect(m, `${sel} { ${prop} }`).not.toBeNull();
    const parts = m![1]!.trim().split(/\s+/);
    return parseFloat(parts[at] ?? parts[0]!) * REM;
  };
  /** The hive's padding beneath the column. */
  const below = () => shorthand('.hive', 'padding', 2, cssRules().filter((r) => !r.media));

  /** The fullest column: a breather in Rubedo past the first Stone (the calm line on top, then in the panel the Stone bar and Multiplicatio) and twelve rows of decans. */
  const fullest = () => {
    const gap = length('.side', 'gap');
    const pad = 2 * shorthand('.side > .panel', 'padding');
    const calm = LINE + gap;
    const lines = calm + 2 * (LINE + shorthand('.side .panel > p', 'margin', 2));
    const spacing = length('.side .zodiac', 'border-spacing');
    const table = spacing + THEAD + spacing + 12 * (length('.side', '--zodiac-row') + spacing);
    return inspectorBox() + gap + pad + lines + table;
  };

  it.each([
    [1280, 800],
    [1440, 900],
  ])('never scrolls at %i×%i, in its fullest state', (_w, h) => {
    expect(fullest()).toBeLessThanOrEqual(h - ABOVE - below());
  });

  it('sets each Zodiac row on one line, of a fixed height', () => {
    expect(body('.side .zodiac button')).toMatch(/white-space:\s*nowrap/);
    expect(body('.side .zodiac button')).toMatch(/height:\s*var\(--zodiac-row\)/);
  });

  it('is wide enough at 1280 for a row of four cells in focus, each price followed by what the honey buys', () => {
    const clamp = body('.screen > .hive').match(/--side-width:\s*clamp\(([\d.]+)rem,\s*([\d.]+)vw,\s*([\d.]+)rem\)/)!;
    const width = Math.min(Math.max(Number(clamp[1]) * REM, (Number(clamp[2]) / 100) * 1280), Number(clamp[3]) * REM);
    // A Rubedo row at 0.8rem, `♐ Sagittarius · 27 · 3.89e10` then three `☉ · 0 · 1.44e8 · ×16`, measured at 488px with the panel's padding.
    expect(width).toBeGreaterThanOrEqual(488);
  });

  it('keeps the first Zodiac rows on the first screen below 800px tall', () => {
    const gap = length('.side', 'gap');
    // A breather's: the calm line on top, then the Stone bar and Multiplicatio in the panel.
    const head = LINE + gap + inspectorBox() + gap + shorthand('.side > .panel', 'padding') + 2 * (LINE + 0.25 * REM) + THEAD;
    expect(head + 3 * length('.side', '--zodiac-row')).toBeLessThanOrEqual(768 - ABOVE - below());
  });
});
