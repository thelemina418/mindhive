/** The finale in the UI (#53): one engraved image of the completed Stone and one line, left by a click or any key. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { leaveFinaleByKey } from './Finale';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { apply, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { afterSaturn, FOUR, laid } from '../engine/spirit.test-helper';

/** The FOUR layout in Rubedo with the first Stone made. */
const made = (): GameState => laid(FOUR, { ...afterSaturn(), abyssCrossed: true, stonesMade: 1 });

const ui = (state: GameState, view: View = 'hive') => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view: signal(view) };
  const tree = App(props);
  const finale = findAll(tree, (n) => String(n.props.class ?? '') === 'finale')[0];
  return { sent, tree, finale, html: render(<App {...props} />) };
};

describe('the finale', () => {
  it('shows one engraved image of the completed Stone and one line of text, with no buttons', () => {
    const { finale, tree } = ui(made());
    expect(finale).toBeDefined();
    expect(render(finale!).replace(/<[^>]+>/g, '')).toBe('The Stone is made.');
    expect(findAll(finale!, (n) => n.type === 'svg')).toHaveLength(1);
    expect(findAll(tree, (n) => n.type === 'button')).toEqual([]);
    // The completed Stone: all four quarters engraved.
    const html = render(finale!);
    expect(html.match(/stone-quarter engraved/g)).toHaveLength(4);
  });

  it('replaces the whole screen, the Almanac and Grimoire views included', () => {
    for (const view of ['hive', 'almanac', 'grimoire'] as const) {
      const { html } = ui(made(), view);
      expect(html.replace(/<[^>]+>/g, '')).toBe('The Stone is made.');
    }
  });

  it('is left by a click, which dispatches seeFinale', () => {
    const { finale, sent } = ui(made());
    (finale!.props.onClick as () => void)();
    expect(sent).toEqual([{ type: 'seeFinale', at: 1234 }]);
  });

  it('is left by any key, which dispatches seeFinale only while it shows', () => {
    const sent: Action[] = [];
    leaveFinaleByKey(made(), (a) => sent.push(a), 99);
    expect(sent).toEqual([{ type: 'seeFinale', at: 99 }]);
    leaveFinaleByKey(apply(made(), { type: 'seeFinale', at: 0 }), (a) => sent.push(a), 100);
    leaveFinaleByKey(startFocus(made(), 0), (a) => sent.push(a), 101);
    expect(sent).toHaveLength(1);
  });

  it('never shows during focus or a breather', () => {
    expect(ui(startFocus(made(), 0)).finale).toBeUndefined();
    const s = made();
    expect(ui({ ...s, session: { ...s.session, mode: 'breather', since: 0 } }).finale).toBeUndefined();
  });

  it('does not come back once seen, or for a later Stone', () => {
    const seen = apply(made(), { type: 'seeFinale', at: 0 });
    expect(ui(seen).finale).toBeUndefined();
    expect(ui({ ...seen, stonesMade: 2 }).finale).toBeUndefined();
  });
});

describe('the stylesheets draw the finale in gold and ground only', () => {
  const value = (sel: string, prop: string) => {
    const body = cssRules().find((r) => r.sel === sel)?.body ?? '';
    return new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+)`).exec(body)?.[1]?.trim();
  };

  it('set the screen on the ground in gold', () => {
    expect(value('.finale', 'background')).toBe('var(--ground)');
    expect(value('.finale', 'color')).toBe('var(--gold)');
  });

  it('engrave the Stone’s quarters and ring in gold on the ground', () => {
    expect(value('.finale .stone-quarter', 'fill')).toBe('var(--ground)');
    expect(value('.finale .stone-quarter', 'stroke')).toBe('var(--gold)');
    expect(value('.finale .stone-quarter.engraved', 'fill')).toBe('var(--gold)');
    expect(value('.finale .finale-ring', 'stroke')).toBe('var(--gold)');
    expect(value('.finale .finale-ring', 'fill')).toBe('none');
  });

  it('use no other colour token in any finale rule', () => {
    const bodies = cssRules().filter((r) => r.sel.includes('.finale')).map((r) => r.body);
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) for (const [, token] of body.matchAll(/var\((--[a-z-]+)\)/g)) expect(['--gold', '--ground']).toContain(token);
    for (const body of bodies) expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
  });
});
