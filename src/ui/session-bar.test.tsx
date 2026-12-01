import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type View } from './App';
import { openDraft } from './BeginFocusDialog';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, goal, initialState, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const classes = (n: Node) => String(n.props.class ?? '').split(' ');
const hasClass = (name: string) => (n: Node) => classes(n).includes(name);

/** The App over `state`, rendered both as HTML and as a walkable tree. */
const ui = (state: GameState, opts: { view?: View; begin?: boolean } = {}) => {
  const sent: Action[] = [];
  const view = signal<View>(opts.view ?? 'hive');
  const begin = signal(opts.begin ? openDraft(state) : null);
  const props = {
    state: signal(state),
    dispatch: (a: Action) => sent.push(a),
    now: () => 5,
    picked: signal(null),
    drag: signal(null),
    inspected: signal(null),
    begin,
    view,
  };
  const tree = () => App(props);
  const html = () => render(<App {...props} />);
  const only = (match: (n: Node) => boolean) => {
    const hits = findAll(tree(), match);
    expect(hits).toHaveLength(1);
    return hits[0]!;
  };
  const bar = () => only(hasClass('session-bar'));
  const barHtml = () => render(bar());
  /** Each bar button's accessible name: its aria-label, else its text. */
  const barButtons = () => findAll(bar(), (n) => n.type === 'button').map((n) => n.props['aria-label'] ?? n.props.children);
  const click = (label: string) => {
    const hit = findAll(tree(), (n) => n.type === 'button' && n.props.children === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onClick as () => void)();
  };
  return { sent, view, begin, tree, html, only, bar, barHtml, barButtons, click };
};

/** A first session of one minute, ended and dismissed back to tending: the views are disclosed. */
const played = () => {
  const s = apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
  return apply(s, { type: 'dismiss', at: 60_000 });
};
/** `played`, its plan cleared: Begin focus opens the sheet, as before the first session. */
const unplanned = (): GameState => ({ ...played(), plan: { habit: null, length: null } });
/** `played` with an untimed plan on Writing ☉. */
const untimedPlan = (): GameState => ({ ...played(), plan: { habit: 'h1', length: 'untimed' } });
/** 236 s into an untimed session on Writing ☉. */
const counting = () => advance(apply(played(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 120_000 }), 236, 'focus');
/** 236 s into a 25-minute session: 21:04 left. */
const focusing = () => advance(startFocus(played(), 120_000), 236, 'focus');
/** Sol on A, 50 visible minutes of focus, dismissed: a 10-minute breather banked. */
const banked = () => {
  let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  s = advanceTo(startFocus(s, 0, 50), 0);
  s = apply(advanceTo(s, 3_000_000), { type: 'endFocus', at: 3_000_000 });
  return apply(s, { type: 'dismiss', at: 3_000_000 });
};
/** 19 s into the 10-minute breather: 9:41 left. */
const breathing = () => advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
/** A 10-minute session ended with the tab hidden 14 minutes past its plan: the honesty question is owed. */
const owing = (minutes: number | null = 10) => {
  let s = startFocus(initialState(), 0, minutes as number);
  s = apply(s, { type: 'hide', at: 0 });
  s = advance(s, minutes === null ? 840 + 1800 : 600 + 840, 'focus');
  s = apply(s, { type: 'show', at: 1_440_000 });
  return apply(s, { type: 'endFocus', at: 1_440_000 });
};

const status = (s: GameState) => render(ui(s).only(hasClass('status')));
const clock = (s: GameState) => ui(s).only((n) => n.props.role === 'timer');
const progress = (s: GameState) => String((ui(s).only(hasClass('progress')).props.style as Record<string, string>).transform);

describe('the session bar', () => {
  describe('reports the mode as a status word', () => {
    it('Tending', () => expect(status(initialState())).toContain('Tending'));
    it('In focus', () => expect(status(focusing())).toContain('In focus'));
    it('Paused', () => expect(status(apply(focusing(), { type: 'pause', at: 356_000 }))).toContain('Paused'));

    describe('with the session’s habit in focus', () => {
      it('In focus · Writing ☉', () => expect(status(focusing())).toMatch(/In focus<span class="habit"> · Writing ☉<\/span>/));
      it('Paused · Writing ☉', () => expect(status(apply(focusing(), { type: 'pause', at: 356_000 }))).toMatch(/Paused<span class="habit"> · Writing ☉<\/span>/));
      it('Tending · Writing ☉: the plan’s habit, right after the status word', () => {
        expect(status(played())).toMatch(/Tending<span class="habit"> · Writing ☉<\/span>/);
      });
      it('and none in tending with no plan, or in a breather', () => {
        for (const s of [unplanned(), breathing()]) expect(status(s)).not.toContain('Writing');
      });

      it('which yields on phones before the controls', () => {
        const css = cssRules();
        expect(css.find((r) => r.sel === '.session-bar .status' && !r.media)?.body).toMatch(/text-overflow:\s*ellipsis/);
        expect(css.find((r) => r.sel === '.session-bar .status .habit' && r.media?.includes('max-width: 29.99rem'))?.body).toMatch(/display:\s*none/);
      });
    });
    it('Breather', () => expect(status(breathing())).toContain('Breather'));
  });

  it('carries the mode as a key for the stylesheet, apart from its words', () => {
    const mode = (s: GameState) => ui(s).bar().props['data-mode'];
    expect(mode(initialState())).toBe('tending');
    expect(mode(focusing())).toBe('in-focus');
    expect(mode(apply(focusing(), { type: 'pause', at: 356_000 }))).toBe('paused');
    expect(mode(breathing())).toBe('breather');
  });

  describe('the clock', () => {
    it('counts down a planned focus session', () => expect(render(clock(focusing()))).toContain('21:04'));
    it('counts down a breather', () => expect(render(clock(breathing()))).toContain('9:41'));
    it('is empty in tending with no plan', () => expect(render(clock(unplanned()))).not.toMatch(/\d/));

    describe('shows the plan in tending', () => {
      it('its length, its habit having left the clock for the status word', () => {
        const c = render(clock({ ...played(), plan: { habit: 'h1', length: 50 } }));
        expect(c).toMatch(/role="timer"[^>]*>50:00<\/p>/);
        expect(c).not.toContain('Writing');
      });

      it('0:00 for an untimed plan', () => expect(render(clock(untimedPlan()))).toMatch(/>0:00</));

      it('nothing when the plan’s habit no longer exists', () => {
        expect(render(clock({ ...played(), plan: { habit: 'h9', length: 50 } }))).not.toMatch(/\d/);
      });

      it('and leaves the progress line empty', () => expect(progress(played())).toBe('scaleX(0)'));
    });

    describe('counts up an untimed session', () => {
      it('from its elapsed time: 3:56', () => expect(render(clock(counting()))).toMatch(/role="timer"[^>]*>3:56</));
      it('with hidden time too', () => {
        let s = apply(counting(), { type: 'hide', at: 356_000 });
        s = advance(s, 64, 'focus');
        expect(render(clock(s))).toMatch(/>5:00</);
      });
      it('holding still while paused', () => {
        const paused = apply(counting(), { type: 'pause', at: 356_000 });
        expect(render(clock(advance(paused, 600, 'tending')))).toMatch(/>3:56</);
      });
      it('leaving the progress line empty', () => expect(progress(counting())).toBe('scaleX(0)'));
    });
    describe('in overrun', () => {
      /** 30 running minutes into a 25-minute session: 5:00 past the plan. */
      const over = () => advance(startFocus(played(), 120_000), 1800, 'focus');
      it('counts up past the plan as +m:ss', () => expect(render(clock(over()))).toMatch(/role="timer"[^>]*>\+5:00</));
      it('keeps the progress line full', () => expect(progress(over())).toBe('scaleX(1)'));
      it('reads 0:00 at the plan, not +0:00', () => expect(render(clock(advance(startFocus(played(), 120_000), 1500, 'focus')))).toMatch(/role="timer"[^>]*>0:00</));
    });
    it('sits in the bar', () => expect(ui(focusing()).barHtml()).toMatch(/role="timer"[^>]*>21:04</));

    describe('is the pause control in focus', () => {
      const clockButton = (s: GameState) => ui(s).only((n) => n.type === 'button' && hasClass('clock')(n));
      const paused = () => apply(focusing(), { type: 'pause', at: 356_000 });

      it('a button named Pause while running, Resume while paused', () => {
        expect(clockButton(focusing()).props['aria-label']).toBe('Pause');
        expect(clockButton(paused()).props['aria-label']).toBe('Resume');
      });

      it('holds the digits', () => {
        expect(render(clockButton(focusing()))).toMatch(/role="timer"[^>]*>21:04</);
      });

      it('dispatches pause while running and resume while paused, stamped with the time', () => {
        const run = ui(focusing());
        (run.only((n) => n.type === 'button' && hasClass('clock')(n)).props.onClick as () => void)();
        expect(run.sent).toEqual([{ type: 'pause', at: 5 }]);
        const hold = ui(paused());
        (hold.only((n) => n.type === 'button' && hasClass('clock')(n)).props.onClick as () => void)();
        expect(hold.sent).toEqual([{ type: 'resume', at: 5 }]);
      });

      it('carries an engraved mark: two bars while running, a triangle while paused, outline only', () => {
        const mark = (s: GameState) => render(clockButton(s));
        expect(mark(focusing())).toMatch(/data-mark="pause"/);
        expect(mark(paused())).toMatch(/data-mark="resume"/);
        for (const s of [focusing(), paused()]) {
          const svg = mark(s).match(/<svg[^>]*>/)?.[0] ?? '';
          expect(svg).toContain('aria-hidden="true"');
          expect(svg).toContain('fill="none"');
          expect(mark(s)).not.toMatch(/fill="(?!none)/);
        }
      });

      it('is a plain timer, not a button, outside focus', () => {
        for (const s of [played(), breathing()]) {
          expect(findAll(ui(s).tree(), (n) => n.type === 'button' && hasClass('clock')(n))).toHaveLength(0);
        }
        expect(clock(breathing()).type).toBe('p');
      });

      it('has a visible focus ring and a hit area of at least 44px', () => {
        const css = cssRules();
        const focus = css
          .filter((r) => /\.clock:focus-visible/.test(r.sel))
          .map((r) => r.body)
          .join(';');
        expect(focus).toMatch(/outline\s*:\s*1px solid var\(--gold\)/);
        const body = css
          .filter((r) => r.sel === 'button.clock' && !r.media)
          .map((r) => r.body)
          .join(';');
        expect(body).toMatch(/min-height:\s*2\.75rem/);
        expect(body).toMatch(/min-width:\s*2\.75rem/);
      });
    });
  });

  describe('the progress line', () => {
    it('fills as a planned focus session runs: 236 s of 1 500', () => expect(progress(focusing())).toBe(`scaleX(${236 / 1500})`));
    it('holds still while paused', () => {
      const paused = apply(focusing(), { type: 'pause', at: 356_000 });
      expect(progress(advance(paused, 600, 'tending'))).toBe(`scaleX(${236 / 1500})`);
    });
    it('runs down as a breather passes: 581 s of 600 left', () => expect(progress(breathing())).toBe(`scaleX(${581 / 600})`));
    it('is empty in tending', () => expect(progress(played())).toBe('scaleX(0)'));
  });

  describe('the controls, each naming its action', () => {
    it('in tending: Begin focus, then the views', () => {
      expect(ui(unplanned()).barButtons()).toEqual(['Begin focus', 'Hive', 'Almanac', 'Grimoire']);
    });

    it('in tending with a plan: Begin focus and ▾ to change the plan, then the views', () => {
      expect(ui(played()).barButtons()).toEqual(['Begin focus', 'Change plan', 'Hive', 'Almanac', 'Grimoire']);
      expect(ui(played()).barHtml()).toMatch(/aria-label="Change plan"[^>]*>▾</);
    });

    describe('in tending with a breather banked', () => {
      it('only Take breather · N min and Skip', () => {
        expect(ui(banked()).barButtons()).toEqual(['Take breather · 10 min', 'Skip']);
      });

      it('Skip says it forfeits the breather, and sends skipBreather stamped with the time', () => {
        const v = ui(banked());
        const skip = findAll(v.bar(), (n) => n.type === 'button' && n.props.children === 'Skip')[0]!;
        expect(String(skip.props.title)).toMatch(/forfeit/i);
        v.click('Skip');
        expect(v.sent).toEqual([{ type: 'skipBreather', at: 5 }]);
      });

      it('Take breather sends takeBreather', () => {
        const v = ui(banked());
        v.click('Take breather · 10 min');
        expect(v.sent).toEqual([{ type: 'takeBreather', at: 5 }]);
      });

      it('keeps the tending panel usable', () => {
        expect(findAll(ui(banked()).tree(), (n) => n.props['aria-label'] === 'Tending' && n.type === 'section')).toHaveLength(1);
      });

      it('gives back Begin focus and the views once skipped', () => {
        const skipped = apply(banked(), { type: 'skipBreather', at: 3_000_000 });
        expect(ui(skipped).barButtons()).toEqual(['Begin focus', 'Change plan', 'Hive', 'Almanac', 'Grimoire']);
      });
    });

    it('in focus: the clock, End, then the views, with no separate Pause button', () => {
      expect(ui(focusing()).barButtons()).toEqual(['Pause', 'End', 'Hive', 'Almanac', 'Grimoire']);
      expect(findAll(ui(focusing()).bar(), (n) => n.type === 'button' && n.props.children === 'Pause')).toHaveLength(0);
    });

    it('while paused: the clock offers Resume, still with no separate button', () => {
      const v = ui(apply(focusing(), { type: 'pause', at: 356_000 }));
      expect(v.barButtons()).toEqual(['Resume', 'End', 'Hive', 'Almanac', 'Grimoire']);
      expect(findAll(v.bar(), (n) => n.type === 'button' && n.props.children === 'Resume')).toHaveLength(0);
    });

    it('in a breather: Return early, then the views', () => {
      const v = ui(breathing());
      expect(v.barButtons()).toEqual(['Return early', 'Hive', 'Almanac', 'Grimoire']);
      v.click('Return early');
      expect(v.sent).toEqual([{ type: 'endBreather', at: 5 }]);
    });

    it('shows no view buttons before the views are disclosed', () => {
      expect(ui(initialState()).barButtons()).toEqual(['Begin focus']);
    });

    it('marks the view on screen as pressed', () => {
      expect(ui(played(), { view: 'almanac' }).barHtml()).toMatch(/aria-pressed="true"[^>]*>Almanac</);
      expect(ui(played()).barHtml()).toMatch(/aria-pressed="true"[^>]*>Hive</);
    });

    it('on phones, keeps one row of status, clock and main action, and moves the views to a strip under the ledger', () => {
      const v = ui(focusing());
      const row = v.only(hasClass('bar-row'));
      expect(findAll(row, (n) => n.type === 'button').map((n) => n.props['aria-label'] ?? n.props.children)).toEqual(['Pause', 'End']);
      expect(findAll(row, hasClass('views'))).toHaveLength(0);
      const css = cssRules();
      const phone = (sel: string) => css.find((r) => r.sel === sel && !r.media)?.body ?? '';
      // One row: the bar's own box dissolves so the views can follow the ledger; the row sticks to the top at a fixed height.
      expect(phone('.session-bar')).toMatch(/display:\s*contents/);
      expect(phone('.bar-row')).toMatch(/grid-template-areas:\s*'status clock main'\s*;/);
      expect(phone('.bar-row')).toMatch(/position:\s*sticky/);
      expect(phone('.bar-row')).toMatch(/(^|;)\s*height:/);
      expect(Number(phone('.session-bar .views').match(/order:\s*(\d+)/)?.[1])).toBeGreaterThan(Number(phone('.ledger').match(/order:\s*(\d+)/)?.[1] ?? 0));
    });

    it('on phones, sets the views in the panel tabs’ grammar: small-caps labels, an underline for the current one, no boxes', () => {
      const css = cssRules().filter((r) => !r.media);
      const body = (sel: string) =>
        css
          .filter((r) =>
            r.sel
              .split(',')
              .map((x) => x.trim())
              .includes(sel),
          )
          .map((r) => r.body)
          .join(';');
      expect(body('.views button')).toMatch(/font-variant-caps:\s*small-caps/);
      expect(body('.views button')).toMatch(/font-size:\s*0\.8rem/);
      expect(body('.views button')).toMatch(/border-color:\s*transparent/);
      expect(body(".views button[aria-pressed='true']")).toMatch(/border-bottom-color:\s*var\(--gold\)/);
    });

    it('on wider screens, keeps the views in the bar', () => {
      const wide = cssRules().filter((r) => r.media?.includes('min-width: 72rem'));
      expect(wide.find((r) => r.sel === '.session-bar')?.body).toMatch(/display:\s*flex/);
      expect(wide.find((r) => r.sel === '.bar-row')?.body).toMatch(/display:\s*contents/);
    });
  });

  describe('Begin focus', () => {
    it('opens a sheet dropped from the bar with no plan, with the map still behind it', () => {
      const v = ui(unplanned());
      v.click('Begin focus');
      expect(v.begin.value).not.toBeNull();
      expect(v.sent).toEqual([]);
      const open = ui(unplanned(), { begin: true });
      const sheet = open.only(hasClass('sheet'));
      expect(render(sheet)).toContain('class="begin-focus"');
      expect(open.html()).toContain('class="hive-map"');
      // The bar keeps its Begin focus, now closing the sheet.
      expect(open.barHtml()).toMatch(/aria-expanded="true"[^>]*>Begin focus</);
    });

    it('closes the sheet from the bar when the sheet has a field unset', () => {
      const v = ui(initialState(), { begin: true });
      v.click('Begin focus');
      expect(v.begin.value).toBeNull();
      expect(v.sent).toEqual([]);
    });

    describe('with a plan of both habit and length', () => {
      it('starts the session at once, stamped with the time, opening no sheet', () => {
        const v = ui({ ...played(), plan: { habit: 'h1', length: 50 } });
        v.click('Begin focus');
        expect(v.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 50, at: 5 }]);
        expect(v.begin.value).toBeNull();
      });

      it('starts an untimed session for an untimed plan', () => {
        const v = ui(untimedPlan());
        v.click('Begin focus');
        expect(v.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: null, at: 5 }]);
      });

      it('▾ opens the sheet on the plan, and closes it again', () => {
        const v = ui({ ...played(), plan: { habit: 'h1', length: 90 } });
        const toggle = () => (v.only((n) => n.props['aria-label'] === 'Change plan').props.onClick as () => void)();
        toggle();
        expect(v.begin.value).toMatchObject({ habit: 'h1', minutes: 90, custom: null, untimed: false });
        expect(v.sent).toEqual([]);
        toggle();
        expect(v.begin.value).toBeNull();
      });

      it('starts from the open sheet, with what the sheet holds, when both its fields are set', () => {
        const v = ui({ ...played(), plan: { habit: 'h1', length: 90 } }, { begin: true });
        v.begin.value = { ...v.begin.value!, minutes: 25 };
        v.click('Begin focus');
        expect(v.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 25, at: 5 }]);
        expect(v.begin.value).toBeNull();
      });
    });

    it('opens the sheet when the plan’s habit no longer exists: it counts as unset', () => {
      const v = ui({ ...played(), plan: { habit: 'h9', length: 50 } });
      expect(v.barButtons()).not.toContain('Change plan');
      v.click('Begin focus');
      expect(v.sent).toEqual([]);
      expect(v.begin.value).toMatchObject({ habit: 'h1', minutes: 50 });
    });
  });

  describe('the honesty question', () => {
    it('takes over the bar until it is answered', () => {
      const v = ui(owing());
      expect(v.barHtml()).toMatch(/Away 14 min — <button[^>]*>Working<\/button> · <button[^>]*>Not working<\/button>/);
      expect(v.barButtons()).toEqual(['Working', 'Not working']);
      expect(v.html()).not.toContain('Begin focus');
      expect(findAll(v.tree(), (n) => n.props.role === 'timer')).toHaveLength(0);
    });

    it('says in one line why it is asking: hidden past the plan', () => {
      expect(ui(owing()).barHtml()).toContain('The tab was hidden past your plan');
    });

    it('says in one line why it is asking: hidden over 30 minutes in an untimed session', () => {
      const v = ui(owing(null));
      expect(v.barHtml()).toContain('The tab was hidden for over 30 min');
      expect(v.barHtml()).toContain('Away 44 min');
    });
  });

  it('stands over the Almanac and the Grimoire, which open in place of the map and the column', () => {
    for (const view of ['almanac', 'grimoire'] as const) {
      const v = ui(played(), { view });
      expect(v.barButtons()).toContain('Hive');
      expect(v.html()).not.toContain('class="hive-map"');
      expect(findAll(v.tree(), hasClass('side'))).toHaveLength(0);
      v.click('Hive');
      expect(v.view.value).toBe('hive');
    }
  });

  it('keeps a fixed height, on phones and wide screens alike', () => {
    const css = cssRules();
    expect(css.find((r) => r.sel === '.bar-row' && !r.media)?.body).toMatch(/(^|;)\s*height:/);
    expect(css.find((r) => r.sel === '.session-bar' && r.media?.includes('min-width: 72rem'))?.body).toMatch(/(^|;)\s*height:/);
  });
});

describe('the ledger', () => {
  const ledger = (s: GameState) => render(ui(s).only(hasClass('ledger')));

  it('reads Honey first, as name · number', () => expect(ledger({ ...initialState(), honey: D(377) })).toMatch(/Honey[^<]*<\/span>[^<]*<span[^>]*>377/));

  it('shows the Goal in tending, as name · number like the other entries', () => {
    const h = ledger(initialState());
    expect(h).toContain(goal(initialState()));
    expect(h).toMatch(new RegExp(`Goal</span> · <span[^>]*>${goal(initialState())}<`));
  });

  it('lies beneath the bar, never in it', () => {
    const v = ui({ ...initialState(), honey: D(377) });
    expect(v.barHtml()).not.toContain('Honey');
    const html = v.html();
    expect(html.indexOf('session-bar')).toBeLessThan(html.indexOf('class="ledger'));
  });
});

describe('the one-screen layout', () => {
  it('docks the Inspector in the side column, showing the Heart with nothing selected', () => {
    const v = ui(initialState());
    const side = v.only(hasClass('side'));
    expect(render(side)).toMatch(/class="inspector"[^>]*>\s*<p>Heart<\/p>/);
  });

  it('puts the tending panel beneath the Inspector', () => {
    const side = render(ui(initialState()).only(hasClass('side')));
    expect(side.indexOf('class="inspector"')).toBeLessThan(side.indexOf('class="panel tending-panel'));
  });

  it('puts the focus readouts in the side column in focus', () => {
    expect(render(ui(focusing()).only(hasClass('side')))).toContain('class="panel focus-panel"');
  });

  describe('says in the Focus panel what breather the session banks', () => {
    const side = (s: GameState) => render(ui(s).only(hasClass('side')));
    const untimedFor = (seconds: number) => advance(apply(played(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 120_000 }), seconds, 'focus');

    it('a timed session: Banks a breather · ~N min', () => {
      expect(side(focusing())).toContain('Banks a breather · ~5 min');
      expect(side(advance(startFocus(played(), 120_000, 50), 60, 'focus'))).toContain('Banks a breather · ~10 min');
    });

    it('an untimed session: after how many minutes, then the running estimate once it qualifies', () => {
      expect(side(untimedFor(236))).toContain('Banks a breather after 10 min');
      expect(side(untimedFor(20 * 60))).toContain('Banks a breather · ~5 min');
      expect(side(untimedFor(50 * 60))).toContain('Banks a breather · ~10 min');
    });

    it('counts trusted time only: away time held for the honesty report is not counted yet', () => {
      const hidden = advance(apply(apply(played(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 120_000 }), { type: 'hide', at: 120_000 }), 50 * 60, 'focus');
      expect(side(hidden)).toContain('Banks a breather after 10 min');
    });

    it('and nothing in tending', () => {
      expect(side(played())).not.toContain('Banks a breather');
    });
  });

  it('puts the calm line in the side column in a breather', () => {
    expect(render(ui(breathing()).only(hasClass('side')))).toContain('Step away. The hive is working.');
  });

  it('lifts the 36rem cap on the map', () => {
    const map = cssRules().filter((r) => r.sel.trim() === '.hive-map');
    expect(map.map((r) => r.body).join(';')).not.toContain('36rem');
  });

  it('never scrolls the page from 768×600 up: the side column scrolls inside itself', () => {
    const css = cssRules();
    const desktop = css.filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    expect(desktop.find((r) => r.sel === '.screen')?.body).toMatch(/height:\s*100dvh/);
    expect(desktop.find((r) => r.sel === '.screen')?.body).toMatch(/overflow:\s*hidden/);
    expect(desktop.find((r) => r.sel === '.side')?.body).toMatch(/overflow-y:\s*auto/);
  });

  it('lets the side column shrink with the screen, from 18rem to 24rem', () => {
    const desktop = cssRules().filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    const hive = desktop.find((r) => r.sel === '.screen > .hive')?.body;
    expect(hive).toMatch(/--side-width:\s*clamp\(18rem,\s*30vw,\s*24rem\)/);
    expect(hive).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)\s*var\(--side-width\)/);
  });

  describe('the see-through side column (#91)', () => {
    const desktop = () => cssRules().filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    const all = (sel: string) =>
      cssRules()
        .filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))
        .map((r) => r.body)
        .join(';');

    it('has no solid background of its own', () => {
      expect(all('.side')).not.toMatch(/background/);
    });

    it('lays the map across the full width, beneath the column', () => {
      const d = desktop();
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/grid-column:\s*1\s*\/\s*-1/);
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/grid-column:\s*2/);
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/z-index:\s*\d/);
    });

    it('frames the hive left of the column at fit, and lets it pan under the column', () => {
      const d = desktop();
      // The svg, and so the pan clamp, stops at the column; the hive draws on past it, under the column.
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/padding-right:\s*calc\(var\(--side-width\)\s*\+\s*1\.5rem\)/);
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/overflow:\s*hidden/);
      expect(d.find((r) => r.sel === '.map .hive-map')?.body).toMatch(/overflow:\s*visible/);
    });

    it('lets presses between the panels through to the map', () => {
      const d = desktop();
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/pointer-events:\s*none/);
      expect(d.find((r) => r.sel === '.side > *')?.body).toMatch(/pointer-events:\s*auto/);
    });

    it('gives each panel a plain ground backing behind its text only: no blur, glow or gradient', () => {
      // The boxes the map shows through: the column, each panel's box, its padding and the tab's empty cells.
      for (const box of ['.side > *', '.side > .panel', '.panel', '.side .panel', '.tab-panel', '.zodiac', '.queen', '.zodiac td']) {
        expect(all(box), box).not.toMatch(/background/);
      }
      // The text and controls carry the backing: the Inspector, the panel's lines and cards, the table's cells and the Queen row's items.
      for (const text of ['.side .inspector', '.side .panel > :not(.tab-panel)', '.side .tab-head button', '.side .zodiac th', '.side .zodiac td:not(:empty)', '.side .queen li']) {
        expect(all(text), text).toMatch(/background:\s*var\(--ground\)/);
        expect(all(text), text).not.toMatch(/blur|shadow|gradient|glow/);
      }
    });
  });

  it('keeps the sign buttons still whatever the Inspector holds: the Inspector has a fixed height and scrolls inside itself', () => {
    const body = cssRules()
      .filter((r) => r.sel === '.inspector' && !r.media)
      .map((r) => r.body)
      .join(';');
    expect(body).toMatch(/(^|[;\s])height:\s*6\.5rem/);
    expect(body).not.toMatch(/min-height/);
    expect(body).toMatch(/overflow-y:\s*auto/);
    expect(body).toMatch(/flex:\s*none/);
  });
});
