import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import { App, type BeginDraft, type Picked, type View } from './App';
import type { VNode } from 'preact';
import { findAll, findButton as button } from './vnode.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, goal, initialState, type Action, type Concept, type GameState, type Hex, type Planet } from '../engine/engine';
import { startFlow } from '../engine/flow.test-helper';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const THIN = '\u2009';

const withHoney = (n: number): GameState => ({ ...initialState(), honey: D(n) });
const noop = () => {};

describe('App', () => {
  it('shows the honey count as a readout through fmt', () => {
    const state = signal(withHoney(12480));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain(`Honey · 12${THIN}480`);
  });

  it('uses the shared formatter for large values', () => {
    const state = signal(withHoney(1.23e45));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain('Honey · 1.23e45');
  });

  describe('the Begin flow dialog', () => {
    const habits = (...made: [string, Planet][]) =>
      made.reduce<GameState>((s, [name, planet]) => apply(s, { type: 'createHabit', name, planet, at: 0 }), initialState());

    /** The App over `state` with the dialog draft in `begin`, re-rendered on each read so clicks show. */
    const ui = (state: GameState, begin = signal<BeginDraft | null>(null)) => {
      const sent: Action[] = [];
      const tree = () => App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 42, picked: signal(null), drag: signal(null), inspected: signal(null), begin });
      const html = () => render(<App state={signal(state)} dispatch={noop} now={() => 42} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={begin} />);
      const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(tree(), match as never);
      const click = (label: string) => {
        const hit = find((n) => n.type === 'button' && n.props.children === label);
        expect(hit, label).toHaveLength(1);
        (hit[0]!.props.onClick as () => void)();
      };
      const choose = (name: string, value: string) =>
        (find((n) => n.props.name === name)[0]!.props.onInput as (e: unknown) => void)({ currentTarget: { value } });
      return { sent, begin, html, find, click, choose };
    };

    it('opens from Begin flow while tending, sending nothing yet', () => {
      const u = ui(habits(['Writing', 'Sun']));
      expect(u.find((n) => n.props.children === 'End')).toEqual([]);
      u.click('Begin flow');
      expect(u.sent).toEqual([]);
      expect(u.html()).toMatch(/role="dialog"[^>]*aria-label="Begin flow"/);
    });

    it('lists the habits by name and planet glyph', () => {
      const u = ui(habits(['Writing', 'Sun'], ['Reading', 'Moon']));
      u.click('Begin flow');
      const html = u.html();
      expect(html).toMatch(/<option[^>]*value="h1"[^>]*>Writing · ☉<\/option>/);
      expect(html).toMatch(/<option[^>]*value="h2"[^>]*>Reading · ☽<\/option>/);
    });

    for (const length of ['25', '50', '90']) {
      it(`begins flow on the chosen habit for ${length} minutes, stamped with the time, and closes`, () => {
        const u = ui(habits(['Writing', 'Sun'], ['Reading', 'Moon']));
        u.click('Begin flow');
        u.choose('habit', 'h2');
        u.click(length);
        u.click('Begin');
        expect(u.sent).toEqual([{ type: 'beginFlow', habit: 'h2', minutes: Number(length), at: 42 }]);
        expect(u.begin.value).toBeNull();
      });
    }

    it('offers 25, 50 and 90 and custom, starting on 25', () => {
      const u = ui(habits(['Writing', 'Sun']));
      u.click('Begin flow');
      expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>25<\/button>/);
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFlow', habit: 'h1', minutes: 25, at: 42 }]);
    });

    it('closes on Cancel, sending nothing', () => {
      const u = ui(habits(['Writing', 'Sun']));
      u.click('Begin flow');
      u.click('Cancel');
      expect(u.begin.value).toBeNull();
      expect(u.sent).toEqual([]);
      expect(u.html()).not.toContain('role="dialog"');
    });

    it('preselects the last-used habit next time', () => {
      let s = habits(['Writing', 'Sun'], ['Reading', 'Moon'], ['Drawing', 'Moon']);
      s = apply(s, { type: 'beginFlow', habit: 'h2', minutes: 25, at: 0 });
      s = apply(s, { type: 'endFlow', at: 60_000 });
      s = apply(s, { type: 'dismiss', at: 60_000 });
      const u = ui(s);
      u.click('Begin flow');
      expect(u.html()).toMatch(/<option[^>]*value="h2"[^>]*selected[^>]*>Reading · ☽<\/option>/);
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFlow', habit: 'h2', minutes: 25, at: 42 }]);
    });

    describe('+ New habit', () => {
      it('offers only the unsealed planets, ☉ and ☽, by glyph and name', () => {
        const u = ui(habits(['Writing', 'Sun']));
        u.click('Begin flow');
        u.click('+ New habit');
        const planets = u.find((n) => n.type === 'option' && n.props.value !== 'h1').map((n) => [n.props.value, n.props.children]);
        expect(planets).toEqual([
          ['Sun', '☉ Sun'],
          ['Moon', '☽ Moon'],
        ]);
      });

      it('creates the habit, then begins flow on it with the chosen length, both stamped with the time', () => {
        const u = ui(habits(['Writing', 'Sun']));
        u.click('Begin flow');
        u.click('+ New habit');
        u.choose('name', 'Reading');
        u.choose('planet', 'Moon');
        u.click('50');
        u.click('Begin');
        expect(u.sent).toEqual([
          { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 42 },
          { type: 'beginFlow', habit: 'h2', minutes: 50, at: 42 },
        ]);
        expect(u.begin.value).toBeNull();
      });

      it('is shown at once when there are no habits yet, attuned to ☉ unless changed', () => {
        const u = ui(initialState());
        u.click('Begin flow');
        expect(u.html()).toMatch(/<button[^>]*disabled[^>]*>Begin<\/button>/);
        u.choose('name', '  Writing ');
        u.click('Begin');
        expect(u.sent).toEqual([
          { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 42 },
          { type: 'beginFlow', habit: 'h1', minutes: 25, at: 42 },
        ]);
      });

      it('will not begin with an empty name', () => {
        const u = ui(habits(['Writing', 'Sun']));
        u.click('Begin flow');
        u.click('+ New habit');
        u.choose('name', '   ');
        u.click('Begin');
        expect(u.sent).toEqual([]);
      });
    });

    it('takes a custom length from 10 to 180 minutes', () => {
      const u = ui(habits(['Writing', 'Sun']));
      u.click('Begin flow');
      u.click('custom');
      expect(u.html()).toMatch(/<input[^>]*type="number"[^>]*min="10"[^>]*max="180"/);
      u.choose('minutes', '137');
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFlow', habit: 'h1', minutes: 137, at: 42 }]);
    });

    for (const bad of ['9', '181', '', '12.5']) {
      it(`will not begin with a custom length of "${bad}"`, () => {
        const u = ui(habits(['Writing', 'Sun']));
        u.click('Begin flow');
        u.click('custom');
        u.choose('minutes', bad);
        expect(u.html()).toMatch(/<button[^>]*disabled[^>]*>Begin<\/button>/);
        u.click('Begin');
        expect(u.sent).toEqual([]);
      });
    }
  });

  describe('the Goal line', () => {
    const goalLines = (s: GameState) =>
      findAll(
        App({ state: signal(s), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) }),
        (n) => String(n.props.class ?? '').split(' ').includes('goal'),
      );

    it('shows exactly one Goal line in tending, naming the current Goal', () => {
      const lines = goalLines(initialState());
      expect(lines).toHaveLength(1);
      expect(render(lines[0]!)).toContain('Place Sol where its qi reaches the Heart');
    });

    it('names the next Goal once Sol has a route', () => {
      const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
      expect(render(goalLines(s)[0]!)).toContain('Conquer the shell beside the Heart');
    });
  });

  describe('honesty report', () => {
    /** Ends a flow session with `away` seconds hidden, through the engine API. */
    const owing = (away: number): GameState => {
      let s = startFlow(initialState(), 0);
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, away, 'flow');
      s = apply(s, { type: 'show', at: away * 1000 });
      return apply(s, { type: 'endFlow', at: away * 1000 });
    };

    it('shows only Away N min — Working · Not working while a report is owed', () => {
      const html = render(<App state={signal(owing(840))} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      expect(html).toMatch(/Away 14 min — <button[^>]*>Working<\/button> · <button[^>]*>Not working<\/button>/);
      expect(html).not.toContain('Begin flow');
    });

    it('sends the answer stamped with the time', () => {
      const sent: Action[] = [];
      const tree = App({ state: signal(owing(840)), dispatch: (a) => sent.push(a), now: () => 7, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      button(tree, 'Working')!.props.onClick();
      button(tree, 'Not working')!.props.onClick();
      expect(sent).toEqual([
        { type: 'answerHonesty', working: true, at: 7 },
        { type: 'answerHonesty', working: false, at: 7 },
      ]);
    });

    it('is absent when no report is owed', () => {
      const html = render(<App state={signal(initialState())} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      expect(html).not.toContain('Away');
    });
  });

  describe('the end-of-session summary', () => {
    /** Sol on A (2 honey/s), then a session of `visible` seconds shown and `hidden` seconds hidden. */
    const ended = (visible: number, hidden = 0): GameState => {
      let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
      s = startFlow(s, 0, 90);
      s = advance(s, visible, 'flow');
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, hidden, 'flow');
      s = apply(s, { type: 'show', at: 0 });
      return apply(s, { type: 'endFlow', at: 0 });
    };
    const html = (s: GameState) =>
      render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

    it('after 50 minutes shows the summary, then Breather banked · 10 min, with no honesty report', () => {
      const out = html(ended(3000));
      expect(out).toContain(`+6${THIN}000 honey · ☉ +50 min`);
      expect(out).toContain('Breather banked · 10 min');
      expect(out.indexOf('honey · ☉')).toBeLessThan(out.indexOf('Breather banked'));
      expect(out).not.toContain('Away');
      expect(out).not.toContain('Begin flow');
    });

    it('banks nothing under 10 credited minutes', () => {
      const out = html(ended(540));
      expect(out).toContain(`+1${THIN}080 honey · ☉ +9 min`);
      expect(out).not.toContain('Breather banked');
    });

    it('waits for the honesty report, then reflects the answer', () => {
      const owing = ended(1800, 1200);
      expect(html(owing)).toContain('Away 20 min');
      expect(html(owing)).not.toContain('honey · ☉');
      const out = html(apply(owing, { type: 'answerHonesty', working: false, at: 0 }));
      expect(out).toContain(`+3${THIN}600 honey · ☉ +30 min`);
      expect(out).toContain('Breather banked · 6 min');
    });

    it('Continue dismisses it into tending', () => {
      const sent: Action[] = [];
      const tree = App({ state: signal(ended(3000)), dispatch: (a) => sent.push(a), now: () => 5, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const [hit] = findAll(tree, (n) => n.type === 'button' && n.props.children === 'Continue');
      (hit!.props.onClick as () => void)();
      expect(sent).toEqual([{ type: 'dismiss', at: 5 }]);
      expect(html(apply(ended(3000), sent[0]!))).toContain('Begin flow');
    });
  });

  describe('the flow screen', () => {
    /** Sol placed on A, then 25 minutes of flow begun at 0 with 3 min 56 s passed. */
    const flowing = () => {
      const s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
      return advance(startFlow(s, 0), 236, 'flow');
    };
    const ui = (state: GameState) => {
      const sent: Action[] = [];
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 99, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const html = render(<App state={signal(state)} dispatch={noop} now={() => 99} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const buttons = findAll(tree, (n) => n.type === 'button').map((n) => n.props.children);
      return { sent, tree, html, buttons };
    };

    it('shows only the hive, honey, Ready to tend, the timer, Pause and End', () => {
      const v = ui(flowing());
      expect(v.buttons).toEqual(['Pause', 'End']);
      expect(v.html).toContain('Honey · 472');
      expect(v.html).toContain('Ready to tend · 1');
      expect(v.html).toContain('21:04');
      expect(v.html).toContain('class="hive-map"');
      expect(v.html).not.toContain(goal(flowing()));
      expect(v.html).not.toContain('class="allowance');
      expect(v.html).not.toContain('Begin flow');
    });

    it('shows Resume in place of Pause while paused, with the timer frozen', () => {
      const v = ui(apply(flowing(), { type: 'pause', at: 236_000 }));
      expect(v.buttons).toEqual(['Resume', 'End']);
      expect(v.html).toContain('21:04');
    });

    it('rounds the timer up to the whole second and shows minutes past the hour as minutes', () => {
      expect(ui(advance(flowing(), 0.5, 'flow')).html).toContain('21:04');
      const s = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
      expect(ui(apply(s, { type: 'beginFlow', habit: 'h1', minutes: 90, at: 0 })).html).toContain('90:00');
    });

    for (const [label, type] of [
      ['Pause', 'pause'],
      ['End', 'endFlow'],
    ] as const) {
      it(`dispatches ${type} from ${label}, stamped with the time`, () => {
        const v = ui(flowing());
        button(v.tree, label)!.props.onClick();
        expect(v.sent).toEqual([{ type, at: 99 }]);
      });
    }

    it('dispatches resume from Resume, stamped with the time', () => {
      const v = ui(apply(flowing(), { type: 'pause', at: 236_000 }));
      button(v.tree, 'Resume')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'resume', at: 99 }]);
    });
  });

  describe('the breather', () => {
    /** Sol placed on A, 50 minutes of visible flow from 0 ended at 3 000 000 ms and its summary dismissed: 10 min banked. */
    const banked = () => {
      let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
      s = advanceTo(startFlow(s, 0, 50), 0);
      s = advanceTo(s, 3_000_000);
      return apply(s, { type: 'dismiss', at: 3_000_000 });
    };
    const ui = (state: GameState) => {
      const sent: Action[] = [];
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 77, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const html = render(<App state={signal(state)} dispatch={noop} now={() => 77} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const buttons = findAll(tree, (n) => n.type === 'button').map((n) => n.props.children);
      return { sent, tree, html, buttons };
    };

    it('shows Take breather · 10 min beside Begin flow while one is banked, and dispatches takeBreather', () => {
      const v = ui(banked());
      expect(v.buttons).toEqual(expect.arrayContaining(['Begin flow', 'Take breather · 10 min']));
      button(v.tree, 'Take breather · 10 min')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'takeBreather', at: 77 }]);
    });

    it('shows no Take breather with nothing banked, or while the summary shows', () => {
      const none = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
      expect(ui(none).html).not.toContain('Take breather');
      const summary = advanceTo(advanceTo(startFlow(none, 0, 50), 0), 3_000_000);
      expect(ui(summary).html).not.toContain('Take breather');
    });

    it('shows the calm screen with the time left, and one quiet early-return control', () => {
      const s = advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
      const v = ui(s);
      expect(v.html).toContain('Step away. The hive is working. 9:41');
      expect(v.buttons).toEqual(['Return early']);
      expect(v.html).not.toContain('class="allowance');
      expect(v.html).not.toContain('Begin flow');
      button(v.tree, 'Return early')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'endBreather', at: 77 }]);
    });

    it('shows the result once it ends, with Continue', () => {
      const s = advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 9_000_000);
      const v = ui({ ...s, report: { at: 3_600_000, seconds: 600, honey: D(31_400), released: D(1_840) } });
      expect(v.html).toContain(`Breather complete · +31${THIN}400 honey · Tide released 1${THIN}840`);
      expect(v.buttons).toContain('Continue');
      expect(v.html).not.toContain('Begin flow');
      const [hit] = findAll(v.tree, (n) => n.type === 'button' && n.props.children === 'Continue');
      (hit!.props.onClick as () => void)();
      expect(v.sent).toEqual([{ type: 'dismiss', at: 77 }]);
    });
  });

  describe('the level bar', () => {
    const html = (state: GameState) =>
      render(<App state={signal(state)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
    const sunAt = (hours: number) => ({ ...startFlow(initialState(), 0), planetTime: { Sun: hours * 3600 } });

    it('shows the session habit’s planet level in flow, with the hours toward the next', () => {
      expect(html(sunAt(1.1))).toContain('☉ Sun · Lv 1 ▕█████░░░░▏ 1.1h / 1.5h');
    });

    it('moves with live numbers as flow is credited', () => {
      const later = advance(sunAt(1.1), 0.3 * 3600, 'flow');
      expect(html(later)).toContain('☉ Sun · Lv 1 ▕████████░▏ 1.4h / 1.5h');
      expect(html(advance(later, 0.1 * 3600, 'flow'))).toContain('☉ Sun · Lv 2 ▕░░░░░░░░░▏ 1.5h / 3.0h');
    });

    it('is not shown while tending', () => {
      expect(html({ ...initialState(), planetTime: { Sun: 4000 } })).not.toContain('Lv');
    });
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

    it('draws a sanctum as a qliphah holding its planet’s glyph, dim', () => {
      const s = initialState();
      const withSanctum = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, '0,1': { kind: 'sealed', sanctum: 'Mercury' } as const } } };
      const h = render(<App state={signal(withSanctum)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const cell = h.match(/<g[^>]*data-cell="0,1"[\s\S]*?<\/g>/)![0];
      expect(cell).toContain('data-state="sealed"');
      expect(cell).toMatch(/<text[^>]*class="sanctum"[^>]*>☿<\/text>/);
      // Dim: the sanctum's glyph is drawn below full opacity.
      const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
      const opacity = css.match(/\.sanctum\s*\{[^}]*opacity\s*:\s*([\d.]+)/)?.[1];
      expect(Number(opacity)).toBeLessThan(1);
      // An ordinary qliphah holds no glyph.
      expect(h.match(/<g[^>]*data-cell="0,-1"[\s\S]*?<\/g>/)![0]).not.toContain('class="sanctum"');
    });

    it('shows the allowance as name · number · effect readouts', () => {
      expect(html()).toContain('☉ Sol · 0 of 1 placed');
      expect(html()).toContain('☽ Luna · 0 of 1 placed');
    });

    it('counts a placed glyph against its allowance', () => {
      const s = initialState();
      const placed = {
        ...s,
        hive: { ...s.hive, contents: { '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } as const } },
      };
      expect(render(<App state={signal(placed)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />)).toContain('☉ Sol · 1 of 1 placed');
    });

    it('puts no colour in the hive markup itself', () => {
      const svg = html().match(/<svg[\s\S]*<\/svg>/)![0];
      expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl|oklch/i);
    });

    it('styles cells, the Heart and qliphoth only in gold and ground, never a hue', () => {
      const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /\.(cell|heart|qliphah|unmapped)/.test(sel!));
      expect(rules.length).toBeGreaterThan(0);
      const colours = rules.flatMap(([, , body]) =>
        [...body!.matchAll(/(?:fill|stroke|color|background)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim()),
      );
      expect(colours.every((c) => /^(var\(--(gold|ground)\)|none|transparent)$/.test(c))).toBe(true);
    });

    it('lets a whole cell take a click or a drop, not only its stroke', () => {
      // Outlines are unfilled, and SVG only hit-tests painted areas by default,
      // so without this a release over an empty cell's interior misses the cell.
      const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
      const body = css.match(/(?:^|\n)\.cell \.outline\s*\{([^}]*)\}/)?.[1];
      expect(body).toMatch(/pointer-events\s*:\s*all/);
    });

    it('gives a hue to qi in motion and nothing else', () => {
      const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => ({ sel: sel!.trim(), body: body! }));
      const fill = (sel: string) => rules.find((r) => r.sel === sel)?.body.match(/fill\s*:\s*([^;]+)/)?.[1]!.trim();
      expect(fill('.qi.raw')).toBe('var(--qi)');
      expect(fill('.qi.water')).toBe('var(--water)');
      expect(fill('.qi.air')).toBe('var(--air)');
      expect(fill('.qi.earth')).toBe('var(--earth)');
      for (const { sel, body } of rules) {
        const qi = /\.qi\b/.test(sel);
        // Colour is written literally only as a token on :root.
        if (sel !== ':root') expect(body, sel).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl|oklch/i);
        // Element hues, and pale gold qi, are used only by qi dots.
        if (!qi) expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi)\)/);
      }
    });
  });

  describe('click-to-pick, click-to-place', () => {
    /** One render of the App, its dispatches collected, against a shared picked signal. */
    const ui = (state: GameState, picked: Signal<Picked | null>, sent: Action[] = []) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag: signal(null), inspected: signal(null), begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const row = (label: string) =>
        findAll(tree, (n) => n.type === 'button' && String(n.props.children).startsWith(label))[0]!;
      const available = () =>
        findAll(tree, (n) => n.props['data-available'] === true).map((n) => n.props['data-cell'] as string);
      return { tree, cell, row, available, click: (n: { props: Record<string, unknown> }) => (n.props.onClick as () => void)() };
    };
    const tending = initialState;
    const flowing = () => startFlow(initialState(), 0);
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

    it('picks a glyph from the allowance, showing it inset and the open cells it can go to', () => {
      const picked = signal<Picked | null>(null);
      const first = ui(tending(), picked);
      expect(first.available()).toEqual([]);
      first.click(first.row('☉ Sol'));
      const after = ui(tending(), picked);
      expect(after.row('☉ Sol').props['aria-pressed']).toBe(true);
      expect(after.available().sort()).toEqual(['1,0', '2,0']);
    });

    it('places the picked glyph on an open cell, dispatching place stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const first = ui(tending(), picked);
      first.click(first.row('☉ Sol'));
      const then = ui(tending(), picked, sent);
      then.click(then.cell('2,0'));
      expect(sent).toEqual([{ type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('picks up a placed glyph and moves it, dispatching move stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.cell('1,0'));
      const after = ui(s, picked, sent);
      expect(after.cell('1,0').props.class).toContain('picked');
      expect(after.available()).toEqual(['2,0']);
      after.click(after.cell('2,0'));
      expect(sent).toEqual([{ type: 'move', from: { q: 1, r: 0 }, to: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('returns a picked-up glyph to the allowance, dispatching remove', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.cell('1,0'));
      const after = ui(s, picked, sent);
      after.click(after.row('☉ Sol'));
      expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
    });

    it('swaps a picked-up glyph with the glyph on the cell clicked, dispatching swap', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = apply(withSolOnA(), { type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 });
      const before = ui(s, picked);
      before.click(before.cell('1,0'));
      const after = ui(s, picked, sent);
      expect(after.available()).toEqual(['2,0']);
      after.click(after.cell('2,0'));
      expect(sent).toEqual([{ type: 'swap', a: { q: 1, r: 0 }, b: { q: 2, r: 0 }, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('shows the allowance as where a glyph picked up from the hive can go back', () => {
      const picked = signal<Picked | null>(null);
      const tray = (v: ReturnType<typeof ui>) => findAll(v.tree, (n) => n.type === 'ul' && String(n.props.class).includes('allowance'))[0]!;
      const before = ui(withSolOnA(), picked);
      expect(tray(before).props['data-return']).toBe(false);
      before.click(before.cell('1,0'));
      expect(tray(ui(withSolOnA(), picked)).props['data-return']).toBe(true);
    });

    it('does not pick from an allowance that is all placed', () => {
      const picked = signal<Picked | null>(null);
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.row('☉ Sol'));
      expect(picked.value).toBeNull();
    });

    it('picks and dispatches nothing during flow or a breather', () => {
      const breather: GameState = { ...initialState(), session: { ...initialState().session, mode: 'breather' } };
      for (const s of [flowing(), breather]) {
        const picked = signal<Picked | null>(null);
        const sent: Action[] = [];
        const view = ui(s, picked, sent);
        // The flow screen shows no allowance to pick from at all.
        if (s.session.mode === 'flow') expect(view.row('☉ Sol')).toBeUndefined();
        else view.click(view.row('☉ Sol'));
        view.click(view.cell('1,0'));
        expect(picked.value).toBeNull();
        expect(sent).toEqual([]);
      }
    });

    it('shows no cell as available outside tending, even with something picked', () => {
      const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
      expect(ui(flowing(), picked).available()).toEqual([]);
    });

    it('draws a placed glyph as its planetary symbol with its variety name', () => {
      const html = render(<App state={signal(withSolOnA())} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const cell = html.match(/<g[^>]*data-cell="1,0"[\s\S]*?<\/g>/)![0];
      expect(cell).toMatch(/class="glyph"[^>]*>☉</);
      expect(cell).toMatch(/class="variety"[^>]*>Sol</);
    });
  });

  describe('active paths', () => {
    const at = (s: GameState) => render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
    const A = { q: 1, r: 0 };
    const B = { q: 2, r: 0 };
    const withSolAndLuna = () =>
      [{ type: 'place', variety: 'Sol', cell: A, at: 0 }, { type: 'place', variety: 'Luna', cell: B, at: 0 }].reduce(
        (s, a) => apply(s, a as Action),
        initialState(),
      );

    const flowing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'flow' } });

    it('draws the Samekh line between ☉ and ☽ with its letter at the midpoint while Samekh is active in flow', () => {
      const html = at(flowing(withSolAndLuna()));
      const path = html.match(/<g[^>]*data-path="Samekh"[\s\S]*?<\/g>/)![0];
      // A at (15, 8.66) and B at (30, 17.32), in SVG units.
      expect(path).toMatch(/<line[^>]*x1="15(\.00)?"[^>]*y1="8\.66"[^>]*x2="30(\.00)?"[^>]*y2="17\.32"/);
      expect(path).toMatch(/<text[^>]*x="22\.50"[^>]*y="12\.99"[^>]*>ס<\/text>/);
    });

    it('draws path lines in flow and in a breather, and not in tending', () => {
      const s = withSolAndLuna();
      expect(at(s)).not.toContain('data-path');
      expect(at(flowing(s))).toContain('data-path="Samekh"');
      expect(at({ ...s, session: { ...s.session, mode: 'breather' } })).toContain('data-path="Samekh"');
    });

    it('draws no Samekh line or letter without both a ☉ and a ☽ in one component', () => {
      const s = withSolAndLuna();
      const html = at(flowing(apply(s, { type: 'remove', cell: B, at: 0 })));
      expect(html).not.toContain('data-path');
      expect(html).not.toContain('ס');
    });
  });

  describe('route dots', () => {
    /** The qi dots in one render of the App: each its route's source and the tint it carries. */
    const dots = (state: GameState) =>
      findAll(App({ state: signal(state), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) }), (n) =>
        String(n.props.class).split(' ').includes('qi'),
      ).map((n) => ({ source: n.props['data-source'], tint: n.props['data-tint'] }));
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
    const inMode = (s: GameState, mode: 'flow' | 'breather'): GameState => ({ ...s, session: { ...s.session, mode } });

    it('travel each route in flow and in a breather, and not in tending', () => {
      expect(dots(withSolOnA())).toEqual([]);
      for (const mode of ['flow', 'breather'] as const) {
        const seen = dots(inMode(withSolOnA(), mode));
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every((d) => d.source === '1,0')).toBe(true);
      }
    });

    it('leave a stranded source without dots', () => {
      const solOnB = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
      expect(dots(inMode(solOnB, 'flow'))).toEqual([]);
    });

    it('take the tint along the route: pale gold before Luna, Water after', () => {
      let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
      s = apply(s, { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 });
      // Sol on B → Luna on A → Heart: raw leaving Sol, Water leaving Luna.
      expect(dots(inMode(s, 'flow'))).toEqual([
        { source: '2,0', tint: 'raw' },
        { source: '2,0', tint: 'Water' },
      ]);
    });
  });

  describe('drag to place', () => {
    /** A render of the App with shared picked and drag signals, its dispatches collected. */
    const ui = (state: GameState, drag: Signal<Picked | null>, sent: Action[] = [], picked = signal<Picked | null>(null)) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag, inspected: signal(null), begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const row = (label: string) =>
        findAll(tree, (n) => n.type === 'button' && String(n.props.children).startsWith(label))[0]!;
      const available = () =>
        findAll(tree, (n) => n.props['data-available'] === true).map((n) => n.props['data-cell'] as string);
      const fire = (n: { props: Record<string, unknown> }, name: string) =>
        (n.props[name] as ((e: unknown) => void) | undefined)?.({ pointerId: 1, currentTarget: { releasePointerCapture() {} } });
      const end = () => findAll(tree, (n) => n.type === 'main')[0]!;
      return { cell, row, available, end, down: (n: never) => fire(n, 'onPointerDown'), up: (n: never) => fire(n, 'onPointerUp') };
    };
    /** Presses on `from`, releases on `to`, and lets the release bubble to the page, re-rendering between. */
    const dragFrom = (state: GameState, from: (v: ReturnType<typeof ui>) => unknown, to: (v: ReturnType<typeof ui>) => unknown, picked = signal<Picked | null>(null)) => {
      const drag = signal<Picked | null>(null);
      const sent: Action[] = [];
      const a = ui(state, drag, sent, picked);
      a.down(from(a) as never);
      const b = ui(state, drag, sent, picked);
      const during = b.available();
      b.up(to(b) as never);
      b.up(b.end() as never);
      return { sent, during, drag, picked };
    };
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

    it('drags a glyph from the allowance to an open cell, dispatching place stamped with the time', () => {
      const { sent, drag } = dragFrom(initialState(), (v) => v.row('☉ Sol'), (v) => v.cell('2,0'));
      expect(sent).toEqual([{ type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 1234 }]);
      expect(drag.value).toBeNull();
    });

    it('drags a glyph from one cell to another, dispatching move stamped with the time', () => {
      const { sent } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('2,0'));
      expect(sent).toEqual([{ type: 'move', from: { q: 1, r: 0 }, to: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('drags a glyph onto another glyph, swapping them', () => {
      const both = apply(withSolOnA(), { type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 });
      const { sent, during } = dragFrom(both, (v) => v.cell('1,0'), (v) => v.cell('2,0'));
      expect(during).toEqual(['2,0']);
      expect(sent).toEqual([{ type: 'swap', a: { q: 1, r: 0 }, b: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('drags a glyph from the hive back to the allowance, dispatching remove', () => {
      const { sent, drag } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.row('☽ Luna'));
      expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
      expect(drag.value).toBeNull();
    });

    it('shows the cells the dragged glyph can go to while dragging', () => {
      expect(dragFrom(initialState(), (v) => v.row('☉ Sol'), (v) => v.cell('2,0')).during.sort()).toEqual(['1,0', '2,0']);
      expect(dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('2,0')).during).toEqual(['2,0']);
    });

    it('dispatches nothing when dropped on a cell the glyph cannot go to, or off the hive', () => {
      for (const to of ['0,0', '1,-1', '3,0', '1,0']) {
        const { sent, drag } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell(to));
        expect(sent).toEqual([]);
        expect(drag.value).toBeNull();
      }
      const { sent, drag } = dragFrom(initialState(), (v) => v.row('☉ Sol'), (v) => v.row('☽ Luna'));
      expect(sent).toEqual([]);
      expect(drag.value).toBeNull();
    });

    it('does not drag from an allowance that is all placed', () => {
      const { sent, during } = dragFrom(withSolOnA(), (v) => v.row('☉ Sol'), (v) => v.cell('2,0'));
      expect(during).toEqual([]);
      expect(sent).toEqual([]);
    });

    it('drags nothing and dispatches nothing during flow or a breather', () => {
      const flowing = startFlow(withSolOnA(), 0);
      const breather: GameState = { ...withSolOnA(), session: { ...initialState().session, mode: 'breather' } };
      for (const s of [flowing, breather]) {
        const froms = [(v: ReturnType<typeof ui>) => v.row('☽ Luna'), (v: ReturnType<typeof ui>) => v.cell('1,0')];
        // The flow screen shows no allowance to drag from at all.
        for (const from of s === flowing ? froms.slice(1) : froms) {
          const { sent, during, drag } = dragFrom(s, from, (v) => v.cell('2,0'));
          expect(during).toEqual([]);
          expect(sent).toEqual([]);
          expect(drag.value).toBeNull();
        }
      }
    });

    it('leaves click-to-pick unchanged when pressed and released on the same glyph', () => {
      const picked = signal<Picked | null>(null);
      const r = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('1,0'), picked);
      expect(r.sent).toEqual([]);
      const view = ui(withSolOnA(), r.drag, r.sent, picked);
      (view.cell('1,0').props.onClick as () => void)();
      expect(picked.value).toEqual({ from: 'cell', cell: { q: 1, r: 0 } });
      const after = ui(withSolOnA(), r.drag, r.sent, picked);
      expect(after.available()).toEqual(['2,0']);
    });
  });

  describe('the Inspector', () => {
    const A: Hex = { q: 1, r: 0 };
    const B: Hex = { q: 2, r: 0 };
    const puzzle = () =>
      [
        { type: 'place', variety: 'Sol', cell: B, at: 0 },
        { type: 'place', variety: 'Luna', cell: A, at: 0 },
      ].reduce((s, a) => apply(s, a as Action), initialState());
    const ui = (state: GameState, inspected: Signal<Hex | null>, picked = signal<Picked | null>(null), sent: Action[] = []) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1, picked, drag: signal(null), inspected, begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const panel = () => findAll(tree, (n) => n.props.class === 'inspector')[0]!;
      const lines = () => findAll(panel(), (n) => n.type === 'p').map((n) => String(n.props.children));
      const click = (k: string) => (cell(k).props.onClick as () => void)();
      return { tree, cell, panel, lines, click };
    };

    it('is not shown until a cell is clicked, and stays from then on', () => {
      const inspected = signal<Hex | null>(null);
      expect(ui(puzzle(), inspected).panel()).toBeUndefined();
      ui(puzzle(), inspected).click('2,0');
      expect(ui(puzzle(), inspected).panel()).toBeDefined();
      expect(ui(startFlow(puzzle(), 0), inspected).panel()).toBeDefined();
    });

    it('fills with the clicked cell’s readout, in flow as in tending', () => {
      const inspected = signal<Hex | null>(null);
      const flowing = startFlow(puzzle(), 0);
      ui(flowing, inspected).click('1,0');
      expect(inspected.value).toEqual(A);
      expect(ui(flowing, inspected).lines()).toEqual([
        '☽ Luna · Salt · tints 🜄',
        'Fixes 30% of passing qi into Tide',
        'On route from Sol · 2.0 qi/s through',
        'Tide  0  · releases in next breather',
      ]);
    });

    it('updates its numbers as the state advances during flow', () => {
      const inspected = signal<Hex | null>(A);
      const flowing = startFlow(puzzle(), 0);
      expect(ui(advance(flowing, 100, 'flow'), inspected).lines()[3]).toBe('Tide  60  · releases in next breather');
    });

    it('inspects a glyph clicked while tending and picks it up, as before', () => {
      const inspected = signal<Hex | null>(null);
      const picked = signal<Picked | null>(null);
      ui(puzzle(), inspected, picked).click('1,0');
      expect(inspected.value).toEqual(A);
      expect(picked.value).toEqual({ from: 'cell', cell: A });
    });

    it('inspects the cell a click places a glyph on', () => {
      const inspected = signal<Hex | null>(null);
      const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
      const sent: Action[] = [];
      ui(initialState(), inspected, picked, sent).click('2,0');
      expect(sent).toHaveLength(1);
      expect(inspected.value).toEqual(B);
    });

    it('marks the inspected cell on the map', () => {
      const v = ui(puzzle(), signal<Hex | null>(A));
      expect(v.cell('1,0').props['data-inspected']).toBe(true);
      expect(v.cell('2,0').props['data-inspected']).toBe(false);
    });

    it('never opens on hover: no cell has an enter or over handler', () => {
      const v = ui(puzzle(), signal(null));
      const hovers = findAll(v.tree, (n) => Object.keys(n.props).some((p) => /^on(Pointer|Mouse)(Enter|Over|Move)$/.test(p)));
      expect(hovers).toEqual([]);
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
      const buttons = () => findAll(tree(), (n) => n.type === 'button').map((n) => n.props.children);
      const click = (label: string) => {
        const hit = findAll(tree(), (n) => n.type === 'button' && n.props.children === label);
        expect(hit, label).toHaveLength(1);
        (hit[0]!.props.onClick as () => void)();
      };
      return { view, html, tree, buttons, click };
    };
    /** A first session of one minute, ended and dismissed back to tending. */
    const played = () => {
      const s = apply(advance(startFlow(initialState(), 0), 60, 'flow'), { type: 'endFlow', at: 60_000 });
      return apply(s, { type: 'dismiss', at: 60_000 });
    };

    it('holds exactly the seven things on a fresh game', () => {
      const v = ui(initialState());
      const html = v.html();
      // The hive with the Heart and the bordering qliphah.
      expect(html).toContain('class="hive-map"');
      expect(html).toContain('aria-label="Heart"');
      expect(html).toContain('aria-label="Qliphah"');
      // Honey 0 and the Goal.
      expect(html).toContain('Honey · 0');
      expect(html).toContain(goal(initialState()));
      // Sol and Luna, unplaced, and Begin flow: the only controls.
      expect(v.buttons()).toEqual(['☉ Sol · 0 of 1 placed', '☽ Luna · 0 of 1 placed', 'Begin flow']);
      // Nothing else: the main element's children are exactly these.
      const main = v.tree() as VNode<{ children: unknown[] }>;
      expect(main.props.children.filter(Boolean)).toHaveLength(5);
      expect(html).not.toContain('class="inspector"');
      expect(html).not.toContain('Save');
      expect(html).not.toContain('Almanac');
      expect(html).not.toContain('Grimoire');
    });

    it('shows the Almanac and Grimoire entries once the first session has ended', () => {
      const v = ui(played());
      expect(v.buttons()).toEqual(expect.arrayContaining(['Almanac', 'Grimoire', 'Begin flow']));
    });

    it('keeps the entries off the flow screen', () => {
      const v = ui(startFlow(played(), 120_000));
      expect(v.buttons()).toEqual(['Pause', 'End']);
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

describe('the Grimoire', () => {
  /** A first session of one minute, ended and dismissed back to tending: the Grimoire is disclosed. */
  const played = () => {
    const s = apply(advance(startFlow(initialState(), 0), 60, 'flow'), { type: 'endFlow', at: 60_000 });
    return apply(s, { type: 'dismiss', at: 60_000 });
  };
  const seenAll = (s: GameState): GameState => s.grimoire.appeared.reduce((t, concept) => apply(t, { type: 'markSeen', concept, at: 0 }), s);

  /** The App over a state signal, sending actions through the engine, with the view and opened entry signals. */
  const ui = (start: GameState, view = signal<View>('hive')) => {
    const state = signal(start);
    const sent: Action[] = [];
    const entry = signal<Concept | null>(null);
    const dispatch = (a: Action) => {
      sent.push(a);
      state.value = apply(state.value, a);
    };
    const props = { state, dispatch, now: () => 7, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view, entry };
    const html = () => render(<App {...props} />);
    const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
    const click = (label: string) => {
      const hit = find((n) => n.type === 'button' && n.props.children === label);
      expect(hit, label).toHaveLength(1);
      (hit[0]!.props.onClick as () => void)();
    };
    const grimoireButton = () => find((n) => n.type === 'button' && n.props.children === 'Grimoire')[0]!;
    return { state, sent, view, entry, html, find, click, grimoireButton };
  };

  it('marks the entry point with one quiet dot while any appeared entry is unseen', () => {
    expect(ui(played()).grimoireButton().props['data-unseen']).toBe(true);
    expect(ui(seenAll(played())).grimoireButton().props['data-unseen']).toBeUndefined();
  });

  it('lists the appeared entries by title, and nothing else', () => {
    const u = ui(played());
    u.click('Grimoire');
    const html = u.html();
    expect(html).toMatch(/<section[^>]*aria-label="Grimoire"/);
    expect(html).toContain('>Heart</button>');
    expect(html).toContain('>Qliphoth</button>');
    expect(html).not.toContain('>Tide</button>');
  });

  it('opens an entry in place, marking it seen, and the dot clears once each is opened', () => {
    const u = ui(played());
    u.click('Grimoire');
    u.click('Heart');
    expect(u.sent).toEqual([{ type: 'markSeen', concept: 'Heart', at: 7 }]);
    expect(u.entry.value).toBe('Heart');
    expect(u.html()).toMatch(/<article[^>]*aria-label="Heart"/);
    expect(u.state.value.grimoire.seen).toEqual(['Heart']);
    u.click('Qliphoth');
    u.click('Hive');
    expect(u.grimoireButton().props['data-unseen']).toBeUndefined();
  });

  it('opens no popup or view when a reveal happens', () => {
    const u = ui(seenAll(played()));
    // Sol beside the Heart: Sun and Route appear.
    u.state.value = apply(u.state.value, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
    expect(u.state.value.grimoire.appeared).toEqual(expect.arrayContaining(['Sun', 'Route']));
    const html = u.html();
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('<article');
    expect(u.view.value).toBe('hive');
    expect(u.entry.value).toBeNull();
    expect(u.grimoireButton().props['data-unseen']).toBe(true);
  });
});
