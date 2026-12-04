/** One practice per planet in the UI (spec 14, #117): the Begin focus sheet, the Almanac and the Re-attunement. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type BeginDraft, type View } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { D } from '../engine/num';
import { apply, initialState, type Action, type GameState, type Planet } from '../engine/engine';
import { all, edited, habit, inBivouac, scenario, unsealed, withHistory } from '../engine/scenario.test-helper';

const habits = (base: GameState, ...made: [string, Planet][]) => all(...made.map(([name, planet]) => habit(name, planet)))(base);
/** A game with ☿ unsealed. */
const opened = (): GameState => scenario(unsealed('Mercury'));

/** `state` with one session ended, so the Almanac is disclosed. */
const played = (state: GameState): GameState => withHistory({ kind: 'session', at: 0, habit: null, hour: null, credited: 600, honey: D(1) })(state);

/** `state` swarmed into the bivouac, ♀ unsealed so it may. */
const bivouac = (state: GameState): GameState => all(unsealed('Venus'), inBivouac())(state);

/** The App over `state` on `view`, collecting what it dispatches but the plan's writes. */
const ui = (state: GameState, view: View = 'hive') => {
  const sent: Action[] = [];
  const begin = signal<BeginDraft | null>(null);
  const props = { state: signal(state), dispatch: (a: Action) => a.type !== 'setPlan' && sent.push(a), now: () => 42, picked: signal(null), drag: signal(null), inspected: signal(null), begin, view: signal<View>(view), localDay: (ms: number) => `d${Math.floor(ms / 86_400_000)}` };
  const html = () => render(<App {...props} />);
  const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
  const click = (label: string) => {
    const hit = find((n) => n.type === 'button' && (n.props.children === label || n.props['aria-label'] === label));
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onClick as () => void)();
  };
  const fire = (match: (n: VNode<Record<string, unknown>>) => boolean, handler: string, value: string) => {
    const hit = find(match);
    expect(hit).toHaveLength(1);
    (hit[0]!.props[handler] as (e: unknown) => void)({ currentTarget: { value } });
  };
  return { sent, begin, html, find, click, fire };
};

describe('the Begin focus sheet', () => {
  it('offers no habit, and opens on it with no habit yet, its Hour on ☽ (spec 15)', () => {
    const u = ui(initialState());
    u.click('Begin focus');
    expect(u.html()).toMatch(/<option value( selected)?>No habit<\/option>/);
    expect(u.html()).toContain('Hour ☽');
    u.click('Begin');
    // ☽ stands in for this session only; the plan keeps no Hour chosen.
    expect(u.sent).toEqual([{ type: 'beginFocus', habit: null, minutes: 25, at: 42 }]);
  });

  it('offers a new habit only the planets that may take one: ☉ among them (ADR 0013), never one holding a habit', () => {
    const u = ui(habits(opened(), ['Reading', 'Moon']));
    u.click('Begin focus');
    u.click('+ New habit');
    const select = u.find((n) => n.type === 'select' && n.props.name === 'planet');
    expect(findAll(select, ((n: { type: unknown }) => n.type === 'option') as never).map((n: { props: Record<string, unknown> }) => n.props.value)).toEqual(['Sun', 'Mercury']);
    expect(u.begin.value!.habit).toMatchObject({ planet: 'Sun' });
  });

  it('offers a new player two slots, ☉ and ☽', () => {
    const u = ui(initialState());
    u.click('Begin focus');
    u.click('+ New habit');
    const select = u.find((n) => n.type === 'select' && n.props.name === 'planet');
    expect(findAll(select, ((n: { type: unknown }) => n.type === 'option') as never).map((n: { props: Record<string, unknown> }) => n.props.value)).toEqual(['Sun', 'Moon']);
  });

  it('offers no new habit when no planet may take one', () => {
    const u = ui(habits(initialState(), ['Writing', 'Sun'], ['Reading', 'Moon']));
    u.click('Begin focus');
    expect(u.find((n) => n.type === 'button' && n.props.children === '+ New habit')).toEqual([]);
  });
});

describe('the Almanac', () => {
  it('creates a habit from its New habit row, on a planet that may take one', () => {
    const u = ui(played(habits(opened(), ['Reading', 'Moon'])), 'almanac');
    const options = u.find((n) => n.type === 'select' && n.props['aria-label'] === 'New habit planet').flatMap((n) => findAll(n.props.children as never, (c: VNode<Record<string, unknown>>) => c.type === 'option'));
    expect(options.map((o) => (o as VNode<Record<string, unknown>>).props.value)).toEqual(['Sun', 'Mercury']);
    u.fire((n) => n.props['aria-label'] === 'New habit name', 'onInput', 'Running');
    u.click('Create');
    expect(u.sent).toEqual([{ type: 'createHabit', name: 'Running', planet: 'Sun', at: 42 }]);
  });

  it('keeps a name another habit has and says why, creating nothing', () => {
    const u = ui(played(habits(opened(), ['Reading', 'Moon'])), 'almanac');
    u.fire((n) => n.props['aria-label'] === 'New habit name', 'onInput', 'reading');
    u.click('Create');
    expect(u.sent).toEqual([]);
    expect(u.find((n) => n.props['aria-label'] === 'New habit name')[0]!.props.value).toBe('reading');
    expect(u.html()).toContain('A habit already has that name');
    u.fire((n) => n.props['aria-label'] === 'New habit name', 'onInput', '');
  });

  it('says when no planet may take a habit until the bivouac', () => {
    const u = ui(played(habits(initialState(), ['Writing', 'Sun'], ['Reading', 'Moon'])), 'almanac');
    expect(u.find((n) => n.props['aria-label'] === 'New habit name')).toEqual([]);
    expect(u.html()).toContain('No planet takes a new habit until the bivouac');
  });

  it('re-attunes only in the bivouac: the planet is fixed outside it', () => {
    const s = played(habits(opened(), ['Reading', 'Moon']));
    const fixed = ui(s, 'almanac').find((n) => n.type === 'select' && n.props['aria-label'] === 'Reading planet');
    expect(fixed[0]!.props.disabled).toBe(true);
    const open = ui(bivouac(s), 'almanac').find((n) => n.type === 'select' && n.props['aria-label'] === 'Reading planet');
    expect(open[0]!.props.disabled).toBeFalsy();
  });

  it('says inline, never in a tooltip, why a planet or a restore waits for the bivouac', () => {
    const s = played(habits(opened(), ['Reading', 'Moon'], ['Writing', 'Mercury']));
    const archived = apply(s, { type: 'archiveHabit', habit: 'h1', at: 0 });
    const html = ui(archived, 'almanac').html();
    expect(html).not.toMatch(/ title="/);
    expect(html).toContain('Re-attuned in the bivouac');
    expect(html).toContain('☽ takes a habit again in the bivouac');
    expect(ui(bivouac(archived), 'almanac').html()).not.toContain('in the bivouac</span>');
  });

  it('restores an archived habit only where its planet may take it', () => {
    const archived = played(apply(habits(opened(), ['Reading', 'Moon']), { type: 'archiveHabit', habit: 'h1', at: 0 }));
    const restore = (s: GameState) => ui(s, 'almanac').find((n) => n.type === 'button' && n.props['aria-label'] === 'Restore Reading')[0]!;
    expect(restore(archived).props.disabled).toBe(true);
    expect(restore(bivouac(archived)).props.disabled).toBeFalsy();
  });
});

describe('the Re-attunement', () => {
  /** A save under the old rules: Writing on ☉ and two habits on ☽, which no play now makes (`edited`). */
  const old = (): GameState =>
    edited((s) => ({
      ...s,
      habits: [
        { id: 'h1', name: 'Writing', planet: 'Sun', archived: false },
        { id: 'h2', name: 'Reading', planet: 'Moon', archived: false },
        { id: 'h3', name: 'Journal', planet: 'Moon', archived: false },
      ],
      habitCount: 3,
      reattunement: true,
    }))(opened());

  it('says nothing of ☉ taking no habit, and leaves a habit on ☉ where it is (ADR 0013)', () => {
    const text = textContent(ui(old()).find((n) => n.props['aria-label'] === 'Re-attunement')[0]!);
    expect(text).not.toContain('takes none');
    const writing = ui(old()).find((n) => n.props.class === 'habit' || n.props.class === 'habit breaks').map(textContent);
    expect(writing.find((t) => t.startsWith('Writing'))).toBeDefined();
    expect(ui(old()).find((n) => n.props.class === 'habit breaks').map(textContent).some((t) => t.startsWith('Writing'))).toBe(false);
  });

  it('stays closed for a save whose only breach was a habit on ☉, and re-attunes nothing outside the bivouac', () => {
    const solOnly = edited((s) => ({ ...s, habits: s.habits.slice(0, 2), habitCount: 2 }))(old());
    expect(ui(solOnly).html()).not.toContain('Re-attunement');
    expect(apply(solOnly, { type: 'reattune', habit: 'h2', planet: 'Mercury', at: 0 }).habits[1]!.planet).toBe('Moon');
  });

  it('opens over the game while it is owed, naming the habits that break the rules', () => {
    const html = ui(old()).html();
    expect(html).toMatch(/role="dialog"[^>]*aria-label="Re-attunement"/);
    const text = textContent(ui(old()).find((n) => n.props['aria-label'] === 'Re-attunement')[0]!);
    expect(text).toContain('Writing');
    expect(text).toContain('Journal');
    expect(ui(edited((s) => ({ ...s, reattunement: false }))(old())).html()).not.toContain('Re-attunement');
  });

  it('re-attunes and archives from the dialog', () => {
    const u = ui(old());
    u.fire((n) => n.type === 'select' && n.props['aria-label'] === 'Writing re-attune', 'onChange', 'Mercury');
    u.click('Archive Journal');
    expect(u.sent).toEqual([
      { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 42 },
      { type: 'archiveHabit', habit: 'h3', at: 42 },
    ]);
  });
});
