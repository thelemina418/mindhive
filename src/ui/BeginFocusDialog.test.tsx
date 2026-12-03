import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type BeginDraft } from './App';
import type { VNode } from 'preact';
import { findAll } from './vnode.test-helper';
import { createHost } from './host';
import { apply, initialState, type Action, type GameState, type Planet } from '../engine/engine';

const noop = () => {};

describe('App', () => {
  describe('the Begin focus dialog', () => {
    const habits = (...made: [string, Planet][]) =>
      // ☿ unsealed, so two planets take habits (spec 14: none on ☉).
      made.reduce<GameState>((s, [name, planet]) => apply(s, { type: 'createHabit', name, planet, at: 0 }), { ...initialState(), unsealed: ['Mercury'] });

    /**
     * The App over `state` with the dialog draft in `begin`, re-rendered on each read so clicks show.
     * `sent` holds what it dispatches but the plan's writes, which are tested on their own (spec 13).
     */
    const ui = (state: GameState, begin = signal<BeginDraft | null>(null)) => {
      const sent: Action[] = [];
      const tree = () => App({ state: signal(state), dispatch: (a) => a.type !== 'setPlan' && sent.push(a), now: () => 42, picked: signal(null), drag: signal(null), inspected: signal(null), begin });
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

    it('opens from Begin focus while tending, sending nothing yet', () => {
      const u = ui(habits(['Writing', 'Mercury']));
      expect(u.find((n) => n.props.children === 'End')).toEqual([]);
      u.click('Begin focus');
      expect(u.sent).toEqual([]);
      expect(u.html()).toMatch(/role="dialog"[^>]*aria-label="Begin focus"/);
    });

    it('lists the habits by name and planet glyph', () => {
      const u = ui(habits(['Writing', 'Mercury'], ['Reading', 'Moon']));
      u.click('Begin focus');
      const html = u.html();
      expect(html).toMatch(/<option[^>]*value="h1"[^>]*>Writing · ☿<\/option>/);
      expect(html).toMatch(/<option[^>]*value="h2"[^>]*>Reading · ☽<\/option>/);
    });

    it('leaves an archived habit out, opening on the first one not archived', () => {
      const u = ui(apply(habits(['Writing', 'Mercury'], ['Reading', 'Moon']), { type: 'archiveHabit', habit: 'h1', at: 0 }));
      u.click('Begin focus');
      const html = u.html();
      expect(html).not.toContain('Writing');
      expect(html).toMatch(/<option[^>]*value="h2"[^>]*>Reading · ☽<\/option>/);
      expect(u.begin.value!.habit).toBe('h2');
    });

    it('opens on no habit when every habit is archived', () => {
      const u = ui(apply(habits(['Writing', 'Mercury']), { type: 'archiveHabit', habit: 'h1', at: 0 }));
      u.click('Begin focus');
      expect(u.begin.value).toMatchObject({ habit: null, creating: null });
    });

    for (const length of ['25', '50', '90']) {
      it(`begins focus on the chosen habit for ${length} minutes, stamped with the time, and closes`, () => {
        const u = ui(habits(['Writing', 'Mercury'], ['Reading', 'Moon']));
        u.click('Begin focus');
        u.choose('habit', 'h2');
        u.click(length);
        u.click('Begin');
        expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h2', minutes: Number(length), hour: 'Moon', at: 42 }]);
        expect(u.begin.value).toBeNull();
      });
    }

    it('offers 25, 50 and 90 and custom, starting on 25', () => {
      const u = ui(habits(['Writing', 'Mercury']));
      u.click('Begin focus');
      expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>25<\/button>/);
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Mercury', at: 42 }]);
    });

    describe('says what breather the plan banks', () => {
      it.each([
        ['25', 'Banks a breather · ~5 min'],
        ['50', 'Banks a breather · ~10 min'],
        ['90', 'Banks a breather · ~15 min'],
      ])('a timed plan of %s min: %s', (length, line) => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click(length);
        expect(u.html()).toContain(line);
      });

      it('an untimed plan: Banks a breather after 10 min', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('untimed');
        expect(u.html()).toContain('Banks a breather after 10 min');
      });

      it('nothing for a custom length not yet readable', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('custom');
        expect(u.html()).not.toContain('Banks a breather');
      });
    });

    describe('saves the plan as it changes (spec 13)', () => {
      /** The App over a live host, so each dispatch shows in the next render. */
      const live = (state: GameState) => {
        const host = createHost(state, 0);
        const begin = signal<BeginDraft | null>(null);
        const props = () => ({ state: host.state, dispatch: host.dispatch, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin });
        const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props()), match as never);
        const click = (label: string) => (find((n) => n.type === 'button' && n.props.children === label)[0]!.props.onClick as () => void)();
        const choose = (name: string, value: string) =>
          (find((n) => n.props.name === name)[0]!.props.onInput as (e: unknown) => void)({ currentTarget: { value } });
        const html = () => render(<App {...props()} />);
        return { host, begin, click, choose, html };
      };

      it('writes each change through setPlan, so the bar’s habit label follows at once', () => {
        const u = live(habits(['Writing', 'Mercury'], ['Reading', 'Moon']));
        u.click('Begin focus');
        u.choose('habit', 'h2');
        expect(u.host.state.value.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 25 });
        expect(u.html()).toMatch(/Tending<span class="habit"> · Reading ☽<\/span>/);
        u.click('untimed');
        expect(u.host.state.value.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 'untimed' });
        u.click('custom');
        u.choose('minutes', '137');
        expect(u.host.state.value.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 137 });
      });

      it('leaves out a field not yet readable: a custom length mistyped, a new habit not yet made', () => {
        const u = live(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('50');
        u.click('custom');
        u.choose('minutes', '9');
        expect(u.host.state.value.plan).toEqual({ habit: 'h1', hour: 'Mercury', length: 50 });
        u.click('+ New habit');
        u.choose('name', 'Drawing');
        expect(u.host.state.value.plan).toEqual({ habit: 'h1', hour: 'Mercury', length: 50 });
      });

      it('keeps the edits on Close', () => {
        const u = live(habits(['Writing', 'Mercury'], ['Reading', 'Moon']));
        u.click('Begin focus');
        u.choose('habit', 'h2');
        u.click('90');
        u.click('Close');
        expect(u.html()).not.toContain('role="dialog"');
        expect(u.host.state.value.plan).toEqual({ habit: 'h2', hour: 'Moon', length: 90 });
        u.click('Begin focus');
        expect(u.host.state.value.session).toMatchObject({ mode: 'focus', habit: 'h2', minutes: 90 });
      });
    });

    it('closes on Close, beginning nothing', () => {
      const u = ui(habits(['Writing', 'Mercury']));
      u.click('Begin focus');
      u.click('Close');
      expect(u.sent).toEqual([]);
      expect(u.html()).not.toContain('role="dialog"');
    });

    /** `s` after a session begun on `habit` for `minutes`, ended and dismissed: the plan is set. */
    const after = (s: GameState, habit: string, minutes: number | null) => {
      s = apply(s, { type: 'beginFocus', habit, minutes, at: 0 });
      s = apply(s, { type: 'endFocus', at: 60_000 });
      return apply(s, { type: 'dismiss', at: 60_000 });
    };
    const changePlan = (u: ReturnType<typeof ui>) =>
      (u.find((n) => n.type === 'button' && n.props['aria-label'] === 'Change plan')[0]!.props.onClick as () => void)();

    it('opens on the plan from ▾: its habit and length preselected', () => {
      const u = ui(after(habits(['Writing', 'Mercury'], ['Reading', 'Moon'], ['Drawing', 'Moon']), 'h2', 50));
      changePlan(u);
      expect(u.html()).toMatch(/<option[^>]*value="h2"[^>]*selected[^>]*>Reading · ☽<\/option>/);
      expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>50<\/button>/);
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h2', minutes: 50, hour: 'Moon', at: 42 }]);
    });

    it('opens on a custom plan as custom, its minutes filled in', () => {
      const u = ui(after(habits(['Writing', 'Mercury']), 'h1', 137));
      changePlan(u);
      expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>custom<\/button>/);
      expect(u.html()).toMatch(/<input[^>]*name="minutes"[^>]*value="137"/);
    });

    it('opens on an untimed plan as untimed', () => {
      const u = ui(after(habits(['Writing', 'Mercury']), 'h1', null));
      changePlan(u);
      expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>untimed<\/button>/);
    });

    describe('untimed', () => {
      it('joins the lengths: 25 · 50 · 90 · custom · untimed', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        const group = u.find((n) => n.props.role === 'group' && n.props['aria-labelledby'] === 'begin-length')[0]!;
        const lengths = findAll(group as never, (n: VNode<Record<string, unknown>>) => n.type === 'button').map((n) => (n as VNode<Record<string, unknown>>).props.children);
        expect(lengths).toEqual(['25', '50', '90', 'custom', 'untimed']);
      });

      it('begins an untimed session, with no minutes', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('untimed');
        expect(u.html()).toMatch(/<button[^>]*aria-pressed="true"[^>]*>untimed<\/button>/);
        expect(u.html()).not.toMatch(/<button[^>]*aria-pressed="true"[^>]*>25<\/button>/);
        u.click('Begin');
        expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: null, hour: 'Mercury', at: 42 }]);
      });

      it('gives way to a preset or custom chosen after it', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('untimed');
        u.click('custom');
        expect(u.html()).toMatch(/<input[^>]*name="minutes"/);
        u.click('untimed');
        expect(u.html()).not.toMatch(/<input[^>]*name="minutes"/);
        u.click('90');
        u.click('Begin');
        expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 90, hour: 'Mercury', at: 42 }]);
      });
    });

    describe('+ New habit', () => {
      it('offers only the unsealed planets free to take one, ☉ among them (ADR 0013), by glyph and name', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('+ New habit');
        const select = u.find((n) => n.type === 'select' && n.props.name === 'planet');
        const planets = findAll(select, ((n: VNode<Record<string, unknown>>) => n.type === 'option') as never).map((n: VNode<Record<string, unknown>>) => [n.props.value, n.props.children]);
        expect(planets).toEqual([['Sun', '☉ Sun'], ['Moon', '☽ Moon']]);
      });

      it('creates the habit, then begins focus on it with the chosen length, both stamped with the time', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('+ New habit');
        u.choose('name', 'Reading');
        u.choose('planet', 'Moon');
        u.click('50');
        u.click('Begin');
        expect(u.sent).toEqual([
          { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 42 },
          { type: 'beginFocus', habit: 'h2', minutes: 50, hour: 'Moon', at: 42 },
        ]);
        expect(u.begin.value).toBeNull();
      });

      it('is offered with no habits yet, attuned to ☉, the first of the two planets free (ADR 0013)', () => {
        const u = ui(initialState());
        u.click('Begin focus');
        u.click('+ New habit');
        expect(u.html()).toMatch(/<button[^>]*disabled[^>]*>Begin<\/button>/);
        u.choose('name', '  Writing ');
        u.click('Begin');
        expect(u.sent).toEqual([
          { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 42 },
          // ☉ is never an Hour: none is chosen, so ☽ stands in for this session, as with no habit.
          { type: 'beginFocus', habit: 'h1', minutes: 25, at: 42 },
        ]);
      });

      it('will not begin with a name another habit has, staying open and saying why', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('+ New habit');
        u.choose('name', ' writing ');
        u.click('Begin');
        expect(u.sent).toEqual([]);
        expect(u.begin.value).not.toBeNull();
        expect(u.html()).toMatch(/<button[^>]*disabled[^>]*>Begin<\/button>/);
        expect(u.html()).toContain('A habit already has that name');
      });

      it('will not begin with an empty name', () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('+ New habit');
        u.choose('name', '   ');
        u.click('Begin');
        expect(u.sent).toEqual([]);
      });
    });

    it('takes a custom length from 10 to 180 minutes', () => {
      const u = ui(habits(['Writing', 'Mercury']));
      u.click('Begin focus');
      u.click('custom');
      expect(u.html()).toMatch(/<input[^>]*type="number"[^>]*min="10"[^>]*max="180"/);
      u.choose('minutes', '137');
      u.click('Begin');
      expect(u.sent).toEqual([{ type: 'beginFocus', habit: 'h1', minutes: 137, hour: 'Mercury', at: 42 }]);
    });

    for (const bad of ['9', '181', '', '12.5']) {
      it(`will not begin with a custom length of "${bad}"`, () => {
        const u = ui(habits(['Writing', 'Mercury']));
        u.click('Begin focus');
        u.click('custom');
        u.choose('minutes', bad);
        expect(u.html()).toMatch(/<button[^>]*disabled[^>]*>Begin<\/button>/);
        u.click('Begin');
        expect(u.sent).toEqual([]);
      });
    }

    describe('the Hour (spec 15)', () => {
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
  });

});
