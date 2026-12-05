import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { SessionSummary } from './SessionSummary';
import { findAll, textContent, findButton as button } from './vnode.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, goal, initialState, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { aside } from '../engine/target.test-helper';
import { edited, inAlbedo, laid, scenario, withHoney, withPlanetTime } from '../engine/scenario.test-helper';

const THIN = '\u2009';

const noop = () => {};

describe('App', () => {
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
      expect(render(goalLines(s)[0]!)).toContain('Route Sol’s qi through ☽');
    });
  });

  describe('honesty report', () => {
    /** Ends a 10-minute focus session hidden throughout, `away` seconds of it past the plan, through the engine API. */
    const owing = (away: number): GameState => {
      let s = startFocus(initialState(), 0, 10);
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, 600 + away, 'focus');
      s = apply(s, { type: 'show', at: away * 1000 });
      return apply(s, { type: 'endFocus', at: away * 1000 });
    };

    it('shows only Away N min — Working · Not working while a report is owed', () => {
      const html = render(<App state={signal(owing(840))} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      expect(html).toMatch(/Away 14 min — <button[^>]*>Working<\/button> · <button[^>]*>Not working<\/button>/);
      expect(html).not.toContain('Begin focus');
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
    /** Sol on A (1.6 honey/s after drain), then a 10-minute session of `visible` seconds shown and `hidden` seconds hidden: away time once past the plan. */
    const ended = (visible: number, hidden = 0): GameState => {
      let s = aside(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));
      s = startFocus(s, 0, 10);
      s = advance(s, visible, 'focus');
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, hidden, 'focus');
      s = apply(s, { type: 'show', at: 0 });
      return apply(s, { type: 'endFocus', at: 0 });
    };
    const html = (s: GameState) =>
      render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

    it('after 50 minutes shows the summary, then Breather banked · 10 min, with no honesty report', () => {
      const out = html(ended(3000));
      expect(out).toContain(`+4${THIN}800 honey · ☽ +50 min`);
      expect(out).toContain('Breather banked · 10 min');
      expect(out.indexOf('honey · ☉')).toBeLessThan(out.indexOf('Breather banked'));
      expect(out).not.toContain('Away');
    });

    it('banks nothing under 10 credited minutes', () => {
      const out = html(ended(540));
      expect(out).toContain('+864 honey · ☽ +9 min');
      expect(out).not.toContain('Breather banked');
    });

    it('waits for the honesty report, then reflects the answer', () => {
      const owing = ended(1800, 1200);
      expect(html(owing)).toContain('Away 20 min');
      expect(html(owing)).not.toContain('honey · ☉');
      const out = html(apply(owing, { type: 'answerHonesty', working: false, at: 0 }));
      expect(out).toContain(`+2${THIN}880 honey · ☽ +30 min`);
      expect(out).toContain('Breather banked · 6 min');
    });

    it('gives way to tending with no extra prompt: Take breather and Skip, and no Continue', () => {
      const tree = App({ state: signal(ended(3000)), dispatch: noop, now: () => 5, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const buttons = findAll(tree, (n) => n.type === 'button').map((n) => n.props.children);
      expect(buttons).toEqual(expect.arrayContaining(['Take breather · 10 min', 'Skip']));
      expect(buttons).not.toContain('Continue');
      expect(html(ended(3000))).toContain('Breather banked');
    });
  });

  describe('the summary’s conquest', () => {
    /**
     * Sol on B, Luna on A, targeting the ring-1 qliphah beside A (0.252 qi/s diverted, 0.756 honey/s), then `seconds` of visible focus ended.
     * Not `aimed`: Sol on B alone, bordering no qliphah the hive may target, so it has none.
     */
    const conquering = (seconds: number, aimed = true): GameState => {
      let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
      if (aimed) s = apply(s, { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 });
      if (aimed) s = apply(s, { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
      s = advance(startFocus(s, 0, 90), seconds, 'focus');
      return apply(s, { type: 'endFocus', at: seconds * 1000 });
    };
    const html = (s: GameState) =>
      render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

    it('shows the share of the target’s resistance gained, floored', () => {
      // 1 500 s at 0.252 qi/s: 378 of 1 000.
      expect(html(conquering(1500))).toContain(`+1${THIN}134 honey · ☽ +25 min · Conquest +37%`);
    });

    it('floors a share like the Conquest bar, with its float slack: 0.29 reads +29%', () => {
      const report = { kind: 'session', at: 0, habit: 'h1', hour: null, planet: 'Sun', credited: 600, honey: D(1), stone: 0, breather: null, conquest: { gained: 0.29, conquered: [], unsealed: [] } } as const;
      expect(render(<SessionSummary report={report} />)).toContain('Conquest +29%');
    });

    it('shows Qliphah conquered once the target falls', () => {
      const out = html(conquering(4000));
      expect(out).toMatch(/honey · ☽ \+67 min · Qliphah conquered</);
      expect(out).not.toContain('Conquest +');
    });

    it('shows no segment with no target', () => {
      const out = html(conquering(1500, false));
      expect(out).toMatch(/honey · ☽ \+25 min</);
      expect(out).not.toContain('Conquest');
      expect(out).not.toContain('conquered');
    });
  });

  describe('the focus screen', () => {
    /** Sol placed on A, in Albedo by default, where the signs open (#207), then 25 minutes of focus begun at 0 with 3 min 56 s passed. */
    const focusing = (start: GameState = inAlbedo(initialState())) => {
      const s = aside(apply(start, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));
      return advance(startFocus(s, 0), 236, 'focus');
    };
    const ui = (state: GameState) => {
      const sent: Action[] = [];
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 99, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const html = render(<App state={signal(state)} dispatch={noop} now={() => 99} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const buttons = findAll(tree, (n) => n.type === 'button').map((n) => n.props['aria-label'] ?? (typeof n.props.children === 'string' ? n.props.children : textContent(n)));
      return { sent, tree, html, buttons };
    };

    it('shows the Goal line in the ledger, as tending does', () => {
      const goals = findAll(ui(focusing()).tree, (n) => String(n.props.class ?? '').split(' ').includes('goal'));
      expect(goals).toHaveLength(1);
      expect(render(goals[0]!)).toContain(goal(focusing()));
    });

    it('shows the Zodiac with its prices, every sign disabled: a click inspects and never buys', () => {
      const inspected = signal<unknown>(null);
      const sent: Action[] = [];
      const tree = App({ state: signal(focusing()), dispatch: (a) => sent.push(a), now: () => 99, picked: signal(null), drag: signal(null), inspected: inspected as never, begin: signal(null) });
      const signs = findAll(tree, (n) => n.type === 'button' && n.props['data-sign'] !== undefined);
      expect(signs).toHaveLength(12);
      expect(signs.every((b) => b.props['aria-disabled'] === true)).toBe(true);
      const leo = signs.find((b) => b.props['data-sign'] === 'Leo')!;
      expect(render(leo)).toContain('Leo · 0 · 50 · ×3');
      (leo.props.onClick as (e: { shiftKey: boolean }) => void)({ shiftKey: false });
      expect(inspected.value).toBe('Leo');
      expect(sent).toEqual([]);
    });

    it('counts the levels of each sign the honey buys now, in place of Ready to tend', () => {
      expect(ui(withHoney(49)(focusing())).html).not.toContain(' · ×');
      expect(ui(withHoney(50)(focusing())).html).toContain('Leo · 0 · 50 · ×1');
      expect(ui(withHoney(50)(focusing())).html).not.toContain('Ready to tend');
    });

    it('shows the hive, honey, the planet row, the Zodiac, the clock (which pauses) and End', () => {
      const v = ui(focusing(initialState()));
      // The bar's two, the ledger's honey, then the planet row's seven, which pick up nothing in focus.
      expect(v.buttons.slice(0, 3)).toEqual(['Pause', 'End', 'Honey · 377 · 1.6/s in focus']);
      expect(v.buttons.slice(3, 10)).toEqual(['☽ Moon · 1 left · Writing · Hour ☽', '☿ Mercury · sealed', '♀ Venus · sealed', '☉ Sun · 0 left', '♂ Mars · sealed', '♃ Jupiter · sealed', '♄ Saturn · sealed']);
      // Then the paths strip's six Nigredo letters, the Tithe (the hive has a target), then the Zodiac's five element levels and twelve signs, disabled.
      expect(v.buttons.slice(10, 16)).toEqual(['ס Samekh · not active', 'ע Ayin · not active', 'נ Nun · not active', 'ר Resh · not active', 'צ Tzaddi · not active', 'פ Peh · not active']);
      expect(v.buttons.slice(16, 19)).toEqual(['Light', 'Even', 'Heavy']);
      expect(v.buttons.slice(19)).toHaveLength(17);
      expect(v.html.replace(/<[^>]+>/g, '')).toContain('Honey · 377');
      // 377 honey: raw qi 50 + 80 + 128, 🜂 80 + 128. In Nigredo every sign is sealed (#207).
      expect(v.html).toContain('Raw qi · 0 · 50 · ×3');
      expect(v.html).toContain('🜂 Fire · 0 · 80 · ×2');
      expect(v.html).toContain('21:04');
      expect(v.html).toContain('class="hive-map"');
      expect(v.html).not.toContain('class="allowance');
      expect(v.html).not.toContain('Begin focus');
    });

    it('names the clock Resume in place of Pause while paused, with the timer frozen', () => {
      const v = ui(apply(focusing(), { type: 'pause', at: 236_000 }));
      expect(v.buttons.slice(0, 2)).toEqual(['Resume', 'End']);
      expect(v.html).toContain('21:04');
    });

    it('rounds the timer up to the whole second and shows minutes past the hour as minutes', () => {
      expect(ui(advance(focusing(), 0.5, 'focus')).html).toContain('21:04');
      const s = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
      expect(ui(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 90, at: 0 })).html).toContain('90:00');
    });

    for (const [label, type] of [
      ['Pause', 'pause'],
      ['End', 'endFocus'],
    ] as const) {
      it(`dispatches ${type} from ${label}, stamped with the time`, () => {
        const v = ui(focusing());
        button(v.tree, label)!.props.onClick();
        expect(v.sent).toEqual([{ type, at: 99 }]);
      });
    }

    it('dispatches resume from Resume, stamped with the time', () => {
      const v = ui(apply(focusing(), { type: 'pause', at: 236_000 }));
      button(v.tree, 'Resume')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'resume', at: 99 }]);
    });
  });

  describe('the breather', () => {
    /** Sol placed on A, 50 minutes of visible focus from 0 ended at 3 000 000 ms and its summary dismissed: 10 min banked. */
    const banked = () => {
      let s = aside(apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));
      s = advanceTo(startFocus(s, 0, 50), 0);
      s = apply(advanceTo(s, 3_000_000), { type: 'endFocus', at: 3_000_000 });
      return apply(s, { type: 'dismiss', at: 3_000_000 });
    };
    const ui = (state: GameState) => {
      const sent: Action[] = [];
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 77, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
      const html = render(<App state={signal(state)} dispatch={noop} now={() => 77} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const buttons = findAll(tree, (n) => n.type === 'button').map((n) => n.props.children);
      return { sent, tree, html, buttons };
    };

    it('shows Take breather · 10 min and Skip in place of Begin focus while one is banked, and dispatches takeBreather', () => {
      const v = ui(banked());
      expect(v.buttons).toEqual(expect.arrayContaining(['Take breather · 10 min', 'Skip']));
      expect(v.buttons).not.toContain('Begin focus');
      button(v.tree, 'Take breather · 10 min')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'takeBreather', at: 77 }]);
    });

    it('shows no Take breather with nothing banked', () => {
      const none = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
      expect(ui(none).html).not.toContain('Take breather');
    });

    it('shows the length the breather will run, Resh included: 10 min banked × 1.2', () => {
      // Sol on A, Luna on B and Hermes on C beside Luna: Resh (☿–☽) active at strength 1.
      let s = scenario(
        // Radius 4 and a ☿ allowance in the first hive, which no play gives it.
        edited((s) => ({ ...s, hive: { ...s.hive, maxRadius: 4, allowance: { planets: { Sun: 1, Moon: 1, Mercury: 1 }, sigils: {} } } })),
        laid({ '1,0': 'Sol', '2,0': 'Luna', '3,0': 'Hermes' }),
      );
      s = apply(advanceTo(advanceTo(startFocus(s, 0, 50), 0), 3_000_000), { type: 'endFocus', at: 3_000_000 });
      const v = ui(s);
      expect(v.buttons).toContain('Take breather · 12 min');
      expect(apply(s, { type: 'takeBreather', at: 3_000_000 }).breather?.length).toBe(720);
    });

    it('shows the calm line, the time left on the clock, and one early-return control', () => {
      const s = advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
      const v = ui(s);
      expect(v.html).toContain('Step away. The hive is working.');
      expect(v.html).toMatch(/role="timer"[^>]*>9:41</);
      expect(v.buttons.slice(0, 4)).toEqual(['Return early', 'Hive', 'Almanac', 'Grimoire']);
      expect(v.html).not.toContain('class="allowance');
      expect(v.html).not.toContain('Begin focus');
      button(v.tree, 'Return early')!.props.onClick();
      expect(v.sent).toEqual([{ type: 'endBreather', at: 77 }]);
    });

    it('shows the Goal line in the ledger', () => {
      const s = advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
      expect(ui(s).html).toContain(goal(s));
    });

    it('shows the result once it ends, in tending beside Begin focus, with no prompt', () => {
      const s = advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 9_000_000);
      // A report with round figures to read, in place of the one the breather made.
      const v = ui(edited((state) => ({ ...state, report: { kind: 'breather', at: 3_600_000, seconds: 600, honey: D(31_400), released: D(1_840), stone: 0 } }))(s));
      expect(v.html).toContain(`Breather complete · +31${THIN}400 honey · Tide released 1${THIN}840`);
      expect(v.buttons).toContain('Begin focus');
      expect(v.buttons).not.toContain('Continue');
    });
  });

  describe('the attuned planet’s level', () => {
    const html = (state: GameState) =>
      render(<App state={signal(state)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
    const moonAt = (hours: number) => withPlanetTime({ Moon: hours * 3600 })(startFocus(initialState(), 0));

    it('is no level bar in focus: its ring in the planet row carries it', () => {
      expect(html(moonAt(1.1))).not.toContain('Lv');
      expect(html(moonAt(1.1))).toContain('stroke-dasharray="60 100"');
    });
  });

});
