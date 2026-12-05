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
 * The column's fit (specs 13 and 16), as a sum of the heights the stylesheet
 * fixes in the column from 768×600 up, against the room left under the bar,
 * the ledger and the planet row. The parts the stylesheet leaves to their text
 * are measured in Chromium and named here; screenshots at spec 16's sizes
 * check the sum against the page.
 */
describe('the side column’s fit', () => {
  const REM = 16;
  /**
   * The bar, the ledger and the planet row, above the column: one bar row from 72rem wide, two below. Measured at 1280×800 and 848×1068:
   * `npm run measure -- --state albedo --viewport 1280x800 --viewport 848x1068`, `regions.side.y` (175.9 and 201.6). A Citrinitas
   * ledger takes a second line at 1280×800 (`--state citrinitas` gives 201.5 there).
   */
  const above = (w: number) => (w >= 72 * REM ? 176 : 202);
  /** A readout line in the panel (the calm line, the breather note, the Stone bar or Multiplicatio) at a line-height of 1.35. */
  const LINE = 1.35 * REM;
  /**
   * The element levels above the Zodiac table (spec 19), at their tallest: two rows where the column is narrow. Measured: `npm run measure
   * -- --state citrinitas --viewport 848x1068 --viewport 1280x800`, `regions.elementLevels.height` (50 and 24). The decan columns' numerals
   * stood above the table before #208 (17).
   */
  const ELEMENTS = 50;
  /**
   * The widest Zodiac table at body size in tending: a sign's full readout and gain, with no decan columns since #208, so a Citrinitas row
   * `♐ Sagittarius · 27 · 9.99e99 · +999 999.9/s`, its spacing in. Measured in Chromium, `npm run measure -- --state citrinitas
   * --viewport 848x1068`, `zodiacRow`: 267.59 with that sign cell written in place of the fixture's, 253.59 for the fixture's own rows, so no
   * fixture regenerates 268. (Beside the decans, #201: 310; before #201: 319.)
   */
  const ROW = 268;
  /** The viewports spec 16 is judged at, with the existing matrix, from 768×600 up. */
  const VIEWPORTS = [
    [1280, 800],
    [1440, 900],
    [848, 1068],
    [960, 1000],
    [1074, 1353],
  ] as const;
  /** Every viewport spec 16 is judged at: 720×900 too, below 768 wide, where the phone layout takes it and the page scrolls. */
  const ALL_VIEWPORTS = [[720, 900], ...VIEWPORTS] as const;
  /** Whether `w`×`h` takes the phone layout: one column, the page scrolling. */
  const phone = (w: number, h: number) => w < 48 * REM || h < 37.5 * REM;
  /** The map-edge toolbar's line: its zoom cluster, the tallest thing in it. Measured in Chromium: `npm run measure -- --state citrinitas --viewport 848x1068`, `regions.zoomCluster.height` (40). */
  const TOOLBAR = 40;
  /** How far ring 5 reaches past the map frame's foot, as a share of the frame's side: 10.3 of its 170 units. */
  const RING_5 = 10.3 / 170;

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
  /** The Inspector's least box: its minimum height, its padding and its border. */
  const inspectorBox = () => length('.side .inspector', 'min-height') + 2 * shorthand('.inspector', 'padding', 0, cssRules().filter((r) => !r.media)) + 2;
  /** The column's height at `w`×`h`. */
  const room = (w: number, h: number) => h - above(w) - below();
  /** The Zodiac table under the element levels: twelve rows, one a sign. */
  const table = () => {
    const spacing = length('.side .zodiac', 'border-spacing');
    return ELEMENTS + spacing + 12 * (length('.side', '--zodiac-row') + spacing);
  };
  /** The side column's width at `w`, as the clamp sets it. */
  const sideWidth = (w: number) => {
    const clamp = body('.screen > .hive').match(/--side-width:\s*clamp\(([\d.]+)rem,\s*([\d.]+)vw,\s*([\d.]+)rem\)/)!;
    return Math.min(Math.max(Number(clamp[1]) * REM, (Number(clamp[2]) / 100) * w), Number(clamp[3]) * REM);
  };

  /** The fullest column: a breather in Rubedo past the first Stone (the calm line on top, then in the panel the Stone bar and Multiplicatio) and the Zodiac table. */
  const fullest = () => {
    const gap = length('.side', 'gap');
    const pad = 2 * shorthand('.side > .panel', 'padding');
    const calm = LINE + gap;
    const lines = calm + 2 * (LINE + shorthand('.side .panel > p', 'margin', 2));
    return inspectorBox() + gap + pad + lines + table();
  };

  it.each(VIEWPORTS)('never scrolls at %i×%i, in its fullest state', (w, h) => {
    expect(fullest()).toBeLessThanOrEqual(room(w, h));
  });

  it.each([
    [848, 1068],
    [1074, 1353],
  ])('gives the Inspector the band a tending Zodiac leaves at %i×%i, well past its minimum', (w, h) => {
    const panel = 2 * shorthand('.side > .panel', 'padding') + table();
    const inspector = room(w, h) - length('.side', 'gap') - panel;
    expect(inspector).toBeGreaterThan(3 * inspectorBox());
  });

  it('sets each Zodiac row on one line, of a fixed height that holds a line of body text', () => {
    expect(body('.side .zodiac button')).toMatch(/white-space:\s*nowrap/);
    expect(body('.side .zodiac button')).toMatch(/height:\s*var\(--zodiac-row\)/);
    expect(length('.side', '--zodiac-row')).toBeGreaterThanOrEqual(LINE + 2);
  });

  it.each(VIEWPORTS)('fits a Zodiac row of four cells across the column at %i wide, never scrolling sideways', (w) => {
    expect(sideWidth(w) - 2 * shorthand('.side > .panel', 'padding')).toBeGreaterThanOrEqual(ROW);
  });

  it('fits a Zodiac row of four cells across a phone 720 wide, where the column takes the screen', () => {
    expect(phone(720, 900)).toBe(true);
    const hive = shorthand('.hive', 'padding', 1, cssRules().filter((r) => !r.media));
    expect(720 - 2 * hive).toBeGreaterThanOrEqual(ROW);
  });

  /**
   * The toolbar's top margin at `w`×`h`, in px: on a phone a share of the
   * map's width; from 768×600 the stylesheet's `max(<rem>, min(<n>cqw, <n>cqh))`
   * of the map's box, which is a size container.
   */
  const toolbarMargin = (w: number, mapWidth: number, mapHeight: number, h: number): number => {
    if (phone(w, h)) return (parseFloat(body('.map-toolbar', cssRules().filter((r) => !r.media)).match(/margin-top:\s*([\d.]+)%/)![1]!) / 100) * mapWidth;
    expect(body('.map')).toMatch(/container-type:\s*size/);
    const m = body('.map .map-toolbar').match(/margin-top:\s*max\(([\d.]+)rem,\s*min\(([\d.]+)cqw,\s*([\d.]+)cqh\)\)/);
    expect(m, '.map .map-toolbar { margin-top }').not.toBeNull();
    return Math.max(Number(m![1]) * REM, Math.min((Number(m![2]) / 100) * mapWidth, (Number(m![3]) / 100) * mapHeight));
  };

  it.each(ALL_VIEWPORTS)('keeps the map-edge toolbar off every cell at fit at %i×%i, ring 5 included', (w, h) => {
    const hive = shorthand('.hive', 'padding', 1, cssRules().filter((r) => !r.media));
    // On a phone the map is a square as wide as the screen; from 768×600 it is left of the column, the column's height.
    const mapWidth = phone(w, h) ? w - 2 * hive : w - 2 * hive - sideWidth(w) - 1.5 * REM;
    const mapHeight = phone(w, h) ? mapWidth : room(w, h);
    const margin = toolbarMargin(w, mapWidth, mapHeight, h);
    // The svg takes what the toolbar leaves; the frame, a square, fits it and is centred in it.
    const svg = phone(w, h) ? mapWidth : mapHeight - TOOLBAR - margin;
    const frame = Math.min(mapWidth, svg);
    const pastFoot = RING_5 * frame - (svg - frame) / 2;
    expect(pastFoot).toBeLessThanOrEqual(margin);
  });

  it('keeps the first Zodiac rows on the first screen below 800px tall', () => {
    const gap = length('.side', 'gap');
    // A breather's: the calm line on top, then the Stone bar and Multiplicatio in the panel.
    const head = LINE + gap + inspectorBox() + gap + shorthand('.side > .panel', 'padding') + 2 * (LINE + 0.25 * REM) + ELEMENTS;
    expect(head + 3 * length('.side', '--zodiac-row')).toBeLessThanOrEqual(room(1280, 768));
  });
});

/** The side column at half screen (spec 16), as the stylesheet sets it from 768×600 up. */
describe('the side column at half screen', () => {
  const DESKTOP = '@media (min-width: 48rem) and (min-height: 37.5rem)';
  const PHONE = '@media (max-width: 47.99rem), (max-height: 37.49rem)';
  const rules = (sel: string, media?: string) =>
    cssRules()
      .filter((r) => r.media === media && r.sel.split(',').map((x) => x.trim()).includes(sel))
      .map((r) => r.body)
      .join(';');

  it('gives the Inspector all the height the panel leaves, at least 6.5rem, whatever it reads', () => {
    expect(rules('.side .inspector', DESKTOP)).toMatch(/flex:\s*1 1 0(;|$)/);
    expect(rules('.side .inspector', DESKTOP)).toMatch(/min-height:\s*6\.5rem/);
    expect(rules('.side .inspector', DESKTOP)).toMatch(/height:\s*auto/);
    // The panel keeps its own height, so the Zodiac stands where the Inspector ends.
    expect(rules('.side > .panel', DESKTOP)).toMatch(/flex:\s*none/);
  });

  it('sets the Zodiac at body size again, as spec 13 shrank it', () => {
    expect(rules('.side .zodiac', DESKTOP)).not.toMatch(/font-size/);
  });

  it('starts the report banner clear of the path letters: right of their column, below their row on phones', () => {
    const strip = rules('.paths-strip');
    const stripLeft = parseFloat(strip.match(/left:\s*([\d.]+)rem/)![1]!);
    // A letter's button: its min-width and its 1px borders.
    const letter = parseFloat(rules('.paths-strip button').match(/min-width:\s*([\d.]+)rem/)![1]!);
    const left = parseFloat(rules('.map .report-banner', DESKTOP).match(/left:\s*([\d.]+)rem/)![1]!);
    expect(left).toBeGreaterThanOrEqual(stripLeft + letter + 0.25);
    const rowTop = parseFloat(rules('.paths-strip', PHONE).match(/top:\s*([\d.]+)rem/)![1]!);
    const top = parseFloat(rules('.report-banner', PHONE).match(/top:\s*([\d.]+)rem/)![1]!);
    // A row of letters: the body's line and the buttons' padding and borders.
    expect(top).toBeGreaterThanOrEqual(rowTop + 1.35 + 0.1 + 0.125 + 0.25);
  });
});
