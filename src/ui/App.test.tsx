import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import type { VNode } from 'preact';
import { findAll, textContent } from './vnode.test-helper';
import { D } from '../engine/num';
import { advance, apply, goal, initialState, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { allCss } from './css.test-helper';

const THIN = '\u2009';

const withHoney = (n: number): GameState => ({ ...initialState(), honey: D(n) });
const noop = () => {};
describe('App', () => {
  it('shows the honey count as a readout through fmt', () => {
    const state = signal(withHoney(12480));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain(`Honey</span> · <span class="number steady" data-widest="e8.88e888"><span><span class="value">12${THIN}480`);
  });

  it('uses the shared formatter for large values', () => {
    const state = signal(withHoney(1.23e45));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain('Honey</span> · <span class="number steady" data-widest="e8.88e888"><span><span class="value">1.23e45');
  });

  describe('the opening hive', () => {
    const html = () => render(<App state={signal(initialState())} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
    const count = (state: string) => html().match(new RegExp(`data-state="${state}"`, 'g'))?.length ?? 0;

    it('draws the hive as an SVG', () => {
      expect(html()).toMatch(/<svg[^>]*class="hive-map"/);
    });

    it('draws the Heart once', () => {
      expect(count('heart')).toBe(1);
    });

    it('draws the two open cells', () => {
      expect(count('open')).toBe(2);
    });

    it('draws the other cells of rings 1 and 2 as qliphoth', () => {
      expect(count('sealed')).toBe(16);
    });

    it('draws rings 3 to 5 as unmapped darkness', () => {
      expect(count('unmapped')).toBe(18 + 24 + 30);
    });

    it('draws rings beyond the arc max radius as unmapped, whatever their state', () => {
      const s = initialState();
      const narrowed = { ...s, hive: { ...s.hive, maxRadius: 1 } };
      const h = render(<App state={signal(narrowed)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      expect(h.match(/data-state="unmapped"/g)).toHaveLength(12 + 18 + 24 + 30);
      expect(h.match(/data-state="open"/g)).toHaveLength(1);
    });

    it('draws a sanctum as a qliphah holding its planet’s glyph', () => {
      // The first hive holds the ☿ sanctum at (-1,2).
      const h = html();
      const cell = h.match(/<g[^>]*data-cell="-1,2"[\s\S]*?<\/g>/)![0];
      expect(cell).toContain('data-state="sealed"');
      expect(cell).toMatch(/<text[^>]*class="sanctum"[^>]*>☿<\/text>/);
      // An ordinary qliphah holds no glyph.
      expect(h.match(/<g[^>]*data-cell="0,-1"[\s\S]*?<\/g>/)![0]).not.toContain('class="sanctum"');
    });

    it('draws a locked qliphah’s element symbol inside its broken stroke, in that element’s hue', () => {
      const h = html();
      const { cells } = initialState().hive;
      const symbol = { Water: '🜄', Air: '🜁', Earth: '🜃' } as const;
      let locked = 0;
      for (const [k, c] of Object.entries(cells)) {
        if (c.kind !== 'sealed') continue;
        const g = h.match(new RegExp(`<g[^>]*data-cell="${k}"[\\s\\S]*?<\\/g>`))![0];
        if (c.lock === null) {
          expect(g, k).not.toContain('class="lock');
          continue;
        }
        locked++;
        expect(g).toMatch(new RegExp(`<text[^>]*class="lock"[^>]*><tspan class="element ${c.lock.toLowerCase()}">${symbol[c.lock as keyof typeof symbol]}</tspan></text>`));
      }
      expect(locked).toBeGreaterThan(0);
    });

    it('draws the element symbol in the Inspector in its element’s hue', () => {
      const s = initialState();
      const [k, c] = Object.entries(s.hive.cells).find(([, c]) => c.kind === 'sealed' && c.lock !== null)!;
      const lock = (c as { lock: string }).lock;
      const [q, r] = k.split(',').map(Number) as [number, number];
      const h = render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal({ q, r })} begin={signal(null)} />);
      const symbol = { Water: '🜄', Air: '🜁', Earth: '🜃' }[lock];
      expect(h).toContain(`<p>Accepts <span class="element ${lock.toLowerCase()}">${symbol}</span> only</p>`);
    });

    it('shows the allowance in the planet row as glyph, name and how many are left', () => {
      expect(html()).toContain('☉ Sun · 1 left');
      expect(html()).toContain('☽ Moon · 1 left');
    });

    it('counts a placed glyph against its allowance', () => {
      const s = initialState();
      const placed = {
        ...s,
        hive: { ...s.hive, contents: { '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } as const } },
      };
      expect(render(<App state={signal(placed)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain('☉ Sun · 0 left');
    });

    it('puts no colour in the hive markup itself', () => {
      const svg = html().match(/<svg[\s\S]*<\/svg>/)![0];
      expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl|oklch/i);
    });

    it('styles cells, the Heart and qliphoth only in gold and ground, never a hue, but an element-locked qliphah’s stroke (#93)', () => {
      const css = allCss();
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /\.(cell|heart|qliphah|unmapped)/.test(sel!) && !/\.cell\.qliphah\.locked \.outline\s*$/.test(sel!));
      expect(rules.length).toBeGreaterThan(0);
      const colours = rules.flatMap(([, , body]) =>
        [...body!.matchAll(/(?:fill|stroke|color|background)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim()),
      );
      expect(colours.every((c) => /^(var\(--(gold|ground)\)|none|transparent)$/.test(c))).toBe(true);
    });

    it('lets a whole cell take a click or a drop, not only its stroke', () => {
      // Outlines are unfilled, and SVG only hit-tests painted areas by default,
      // so without this a release over an empty cell's interior misses the cell.
      const css = allCss();
      const body = css.match(/(?:^|\n)\.cell \.outline\s*\{([^}]*)\}/)?.[1];
      expect(body).toMatch(/pointer-events\s*:\s*all/);
    });

    it('gives a hue to qi in motion, element symbols and an element-locked qliphah’s stroke, and nothing else', () => {
      const css = allCss().replace(/\/\*[\s\S]*?\*\//g, '');
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => ({ sel: sel!.trim(), sels: sel!.split(',').map((x) => x.trim()), body: body! }));
      const prop = (body: string | undefined, name: string) => body?.match(new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*([^;]+)`))?.[1]!.trim();
      /** The --hue set for `sel`, alone or in a selector list. */
      const hueOf = (sel: string) => prop(rules.find((r) => r.sels.includes(sel))?.body, '--hue');
      const of = (sel: string, name: string) => prop(rules.find((r) => r.sel === sel)?.body, name);
      // A qi dot, a mote and an element's symbol each draw in the --hue its element sets; raw qi's is pale gold.
      expect(of('.qi', 'fill')).toBe('var(--hue)');
      expect(of('.mote', 'fill')).toBe('var(--hue)');
      expect(of('.drained', 'fill')).toBe('var(--hue)');
      expect(of('.element', 'color')).toBe('var(--hue)');
      expect(of('.element', 'fill')).toBe('var(--hue)');
      expect(hueOf('.qi.raw')).toBe('var(--qi)');
      expect(hueOf('.mote.raw')).toBe('var(--qi)');
      for (const e of ['fire', 'water', 'air', 'earth', 'spirit']) for (const kind of ['element', 'qi', 'drained', 'mote']) expect(hueOf(`.${kind}.${e}`), `${kind} ${e}`).toBe(`var(--${e})`);
      // An element-locked qliphah's broken stroke (#93); Spirit's lock is never drawn.
      for (const e of ['fire', 'water', 'air', 'earth']) expect(hueOf(`.locked.${e}`), `locked ${e}`).toBe(`var(--${e})`);
      expect(of('.cell.qliphah.locked .outline', 'stroke')).toBe('var(--hue)');
      for (const { sel, sels, body } of rules) {
        const qi = /\.(qi|drained|mote)\b/.test(sel);
        const hued = sels.map((x) => x.match(/^\.(?:element|qi|drained|mote|locked)\.(fire|water|air|earth|spirit|raw)$/)?.[1]);
        // Colour is written literally only as a token on :root.
        if (sel !== ':root') expect(body, sel).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl|oklch/i);
        // Element hues, and pale gold qi, are set only as the --hue of qi dots, drained dots, diversion motes and element symbols, each its own element's (hue is element only).
        if (hued.every((e) => e !== undefined)) {
          const token = hued[0] === 'raw' ? 'qi' : hued[0];
          expect(new Set(hued).size, sel).toBe(1);
          expect(body.trim(), sel).toBe(`--hue: var(--${token});`);
        } else if (sel === '.element' || sel === '.cell.qliphah.locked .outline') expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi)\)/);
        else if (!qi) expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi|hue)\)/);
      }
    });
  });

  describe('the first screen', () => {
    const SAVES = { exportText: () => 'save', importText: () => true };
    /**
     * The App over `state`, with the view and (when `withSaves`) the save
     * controls the host passes. The tree walk cannot enter the save controls,
     * which keep hook state, so tests that click leave them out.
     */
    const ui = (state: GameState, withSaves = false, view = signal<View>('hive')) => {
      const props = { state: signal(state), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view, ...(withSaves ? { saves: SAVES } : {}) };
      const html = () => render(<App {...props} />);
      const tree = () => App(props);
      const buttons = () => findAll(tree(), (n) => n.type === 'button').map((n) => n.props['aria-label'] ?? (typeof n.props.children === 'string' ? n.props.children : textContent(n)));
      const click = (label: string) => {
        const hit = findAll(tree(), (n) => n.type === 'button' && n.props.children === label);
        expect(hit, label).toHaveLength(1);
        (hit[0]!.props.onClick as () => void)();
      };
      return { view, html, tree, buttons, click };
    };
    /** A first session of one minute, ended and dismissed back to tending. */
    const played = () => {
      const s = apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
      return apply(s, { type: 'dismiss', at: 60_000 });
    };

    it('holds exactly the eight things on a fresh game', () => {
      const v = ui(initialState());
      const html = v.html();
      // The hive with the Heart and the bordering qliphah.
      expect(html).toContain('class="hive-map"');
      expect(html).toContain('aria-label="Heart"');
      expect(html).toContain('aria-label="Qliphah"');
      // Honey 0 and the Goal.
      expect(html).toContain('Honey</span> · <span class="number steady" data-widest="e8.88e888"><span><span class="value">0<');
      expect(html).toContain(goal(initialState()));
      // Begin focus in the bar; honey in the ledger, which opens its breakdown; the planet row, ☉ and ☽ unplaced and the rest sealed; the paths strip; then the Zodiac's five element levels and twelve signs, each under its element and all sealed until Albedo (#207).
      expect(v.buttons().slice(0, 9)).toEqual(['Begin focus', 'Honey · 0 · 0.0/s in focus', '☽ Moon · 1 left · Hour ☽', '☿ Mercury · sealed', '♀ Venus · sealed', '☉ Sun · 1 left', '♂ Mars · sealed', '♃ Jupiter · sealed', '♄ Saturn · sealed']);
      // The paths strip beside the planet row: the six Nigredo paths, none lit yet (#96).
      expect(v.buttons().slice(9, 15)).toEqual(['ס Samekh · not active', 'ע Ayin · not active', 'נ Nun · not active', 'ר Resh · not active', 'צ Tzaddi · not active', 'פ Peh · not active']);
      expect(v.buttons().slice(15, 20)).toEqual(['🜂 Fire · 0 · 80 · ±0/s', '🜄 Water · 0 · 80 · ±0/s', '🜁 Air · 0 · 2\u2009000 · ±0/s', '🜃 Earth · 0 · 3\u2009500 · ±0/s', 'Raw qi · 0 · 50 · ±0/s']);
      expect(v.buttons().slice(20)).toEqual(['Aries', 'Leo', 'Sagittarius', 'Cancer', 'Scorpio', 'Pisces', 'Libra', 'Aquarius', 'Gemini', 'Capricorn', 'Taurus', 'Virgo']);
      // Nothing else: the bar, the ledger, the planet row with the paths strip, and the map beside the side column.
      const screen = v.tree() as VNode<{ children: unknown[] }>;
      expect(screen.props.children.filter(Boolean)).toHaveLength(4);
      // The docked Inspector reads the Heart.
      expect(html).toMatch(/class="inspector"[^>]*><p>Heart · Honey /);
      expect(html).not.toContain('Save');
      expect(html).not.toContain('Almanac');
      expect(html).not.toContain('Grimoire');
    });

    it('shows the Almanac and Grimoire entries once the first session has ended', () => {
      const v = ui(played());
      expect(v.buttons()).toEqual(expect.arrayContaining(['Almanac', 'Grimoire', 'Begin focus']));
    });

    it('keeps the entries in the bar on the focus screen, beside the clock (Pause) and End', () => {
      const v = ui(startFocus(played(), 120_000));
      expect(v.buttons().slice(0, 5)).toEqual(['Pause', 'End', 'Hive', 'Almanac', 'Grimoire']);
    });

    for (const entry of ['Almanac', 'Grimoire'] as const) {
      it(`opens the ${entry} placeholder view and comes back to the hive`, () => {
        const v = ui(played());
        v.click(entry);
        expect(v.view.value).toBe(entry.toLowerCase());
        expect(v.html()).toMatch(new RegExp(`<section[^>]*aria-label="${entry}"`));
        expect(v.html()).not.toContain('class="hive-map"');
        v.click('Hive');
        expect(v.view.value).toBe('hive');
        expect(v.html()).toContain('class="hive-map"');
      });
    }

    it('keeps export and import reachable, in the Almanac', () => {
      const view = signal<View>('hive');
      ui(played(), false, view).click('Almanac');
      const html = ui(played(), true, view).html();
      expect(html).toContain('<summary>Save</summary>');
      expect(html).toContain('>Export</button>');
      expect(html).toContain('>Import</button>');
    });
  });
});
