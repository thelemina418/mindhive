/** The Philosopher's Stone in the UI (#52): the Heart's Inspector, the focus screen's bar, the summary and the Heart's mark. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { BreatherSummary, SessionSummary } from './SessionSummary';
import { render } from 'preact-render-to-string';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { hiveRates, TUNING, type GameState } from '../engine/engine';
import { D, fmtRate } from '../engine/num';
import { afterSaturn, FOUR, laid } from '../engine/spirit.test-helper';
import { swarmsPaying } from '../engine/saturn.test-helper';

const noop = () => {};
const HEART = { q: 0, r: 0 };
const tree = (state: GameState) =>
  App({ state: signal(state), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus', habit: null, minutes: 25, since: 0 } });
/** The FOUR layout in Rubedo, `stone` Spirit gathered. */
const rubedo = (stone = 0, jelly = Math.max(...TUNING.stone.jelly)): GameState => laid(FOUR, { ...afterSaturn(), abyssCrossed: true, history: swarmsPaying(jelly), stone: D(stone) });
const [black, white] = TUNING.stone.stages;
/** The text of every readout paragraph. */
const readouts = (s: GameState) =>
  findAll(tree(s), (n) => n.type === 'p' && String(n.props.class ?? '').split(' ').includes('readout')).map((n) => render(n).replace(/<[^>]+>/g, ''));

describe('the Heart’s Inspector in Rubedo', () => {
  it('shows the Stone’s stage and share, and the Spirit rate into it, within five lines', () => {
    const s = rubedo(black + white * 0.42);
    const rates = hiveRates(s);
    const lines = inspect(HEART, s, rates);
    expect(lines).toEqual(['Heart', expect.stringMatching(/^Honey /), 'Stone · White · 42%', `🜀 Spirit · ${fmtRate(rates.spirit)} qi/s into the Stone`]);
    expect(lines.length).toBeLessThanOrEqual(5);
  });

  it('says what royal jelly a stage waits for while the Stone holds before it (#63)', () => {
    const s = rubedo(black, TUNING.stone.jelly[1]! - 1);
    expect(inspect(HEART, s, hiveRates(s))).toContain(`Stone · White · 0% · waits for ${TUNING.stone.jelly[1]} royal jelly paid`);
    const open = rubedo(black, TUNING.stone.jelly[1]!);
    expect(inspect(HEART, open, hiveRates(open))).toContain('Stone · White · 0%');
  });

  it('keeps the Citrinitas Spirit line before the crossing', () => {
    const s = laid(FOUR);
    expect(inspect(HEART, s, hiveRates(s)).join('\n')).not.toContain('Stone');
  });
});

describe('the focus screen', () => {
  it('shows the Stone’s bar in place of the Conquest bar with no target', () => {
    const lines = readouts(focusing(rubedo(black / 2)));
    expect(lines).toContain('Stone · Black ▕█████░░░░░▏ 50%');
    expect(lines.some((l) => l.startsWith('Conquest'))).toBe(false);
  });

  it('keeps it in the side column while a target is set, the Conquest bar going to the ledger', () => {
    const s = rubedo(black / 2);
    const t = tree(focusing({ ...s, hive: { ...s.hive, target: { q: 1, r: -1 } } }));
    const side = findAll(t, (n) => n.props.class === 'side')[0]!;
    const ledger = findAll(t, (n) => n.props['aria-label'] === 'Ledger')[0]!;
    expect(render(side)).toContain('Stone · Black ▕█████░░░░░▏ 50%');
    expect(render(side)).not.toContain('Conquest');
    expect(render(ledger)).toContain('Conquest');
  });

  it('shows Multiplicatio under the Stone’s bar once a Stone is made, and none before', () => {
    const lines = readouts(focusing({ ...rubedo(0), stonesMade: 2 }));
    expect(lines.indexOf('Multiplicatio · 2 · ×1\u2009000')).toBe(lines.findIndex((l) => l.startsWith('Stone ·')) + 1);
    expect(readouts(focusing(rubedo(black / 2))).some((l) => l.startsWith('Multiplicatio'))).toBe(false);
  });

  it('shows no Stone before the crossing', () => {
    expect(readouts(focusing(laid(FOUR))).some((l) => l.startsWith('Stone'))).toBe(false);
  });
});

describe('the summary', () => {
  const report = { kind: 'session', at: 0, habit: 'h1', hour: null, planet: 'Sun', credited: 600, honey: D(1), breather: null, conquest: null } as const;

  it('names the Stone’s progress, in stages: 0.06 reads Stone +6%', () => {
    expect(render(<SessionSummary report={{ ...report, stone: 0.06 }} />)).toContain('Stone +6%');
    expect(render(<BreatherSummary result={{ kind: 'breather', at: 0, seconds: 300, honey: D(1), released: D(0), stone: 0.06 }} />)).toContain('Stone +6%');
  });

  it('names nothing when the Stone did not fill', () => {
    expect(render(<SessionSummary report={{ ...report, stone: 0 }} />)).not.toContain('Stone');
  });
});

describe('the Heart’s Stone mark', () => {
  const quarters = (s: GameState) => findAll(tree(s), (n) => String(n.props.class ?? '').split(' ').includes('stone-quarter'));
  const engraved = (s: GameState) => quarters(s).filter((n) => String(n.props.class).split(' ').includes('engraved'));

  it('is drawn from the crossing, four quarters, none engraved at Black', () => {
    expect(quarters(laid(FOUR))).toHaveLength(0);
    expect(quarters(rubedo())).toHaveLength(4);
    expect(engraved(rubedo())).toHaveLength(0);
  });

  it('engraves one more quarter per completed stage', () => {
    expect(engraved(rubedo(black))).toHaveLength(1);
    expect(engraved(rubedo(black + white))).toHaveLength(2);
  });

  it('is drawn in gold and ground only', () => {
    const rules = cssRules().filter((r) => r.sel.includes('stone'));
    expect(rules.length).toBeGreaterThan(0);
    for (const r of rules) {
      const colours = [...r.body.matchAll(/var\((--[a-z-]+)\)/g)].map(([, t]) => t);
      expect(colours.every((t) => t === '--gold' || t === '--ground'), r.sel).toBe(true);
      expect(r.body, r.sel).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
    }
  });
});
