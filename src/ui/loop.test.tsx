import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { createHost } from './host';
import { createSaveStore, type SaveStorage } from '../save/store';
import { apply, initialState, type GameState } from '../engine/engine';
import { aside } from '../engine/target.test-helper';

const THIN = ' ';

/** In-memory storage, standing in for localStorage across a reopen. */
function memory(): SaveStorage {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const screen = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

describe('the cadence loop (spec 03 acceptance)', () => {
  it('Begin → 25 minutes and on → End → honesty report → summary → tending → breather → reopen → result shown → Begin', () => {
    const storage = memory();
    let start = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    start = aside(apply(start, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));
    const host = createHost(start, 0);

    // Begin, 20 minutes visible, then 10 minutes hidden: the session runs on past its plan (Overrun) until End at 30.
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    host.frame(1_200_000);
    host.dispatch({ type: 'hide', at: 1_200_000 });
    host.dispatch({ type: 'show', at: 1_800_000 });
    expect(host.state.value.session.mode).toBe('focus');
    host.dispatch({ type: 'endFocus', at: 1_800_000 });
    // Only the 5 hidden minutes past the plan are away time.
    expect(screen(host.state.value)).toContain('Away 5 min');

    host.dispatch({ type: 'answerHonesty', working: true, at: 1_800_000 });
    // 30 credited minutes at 1.6 honey/s (Sol on A, drained 20%): 2880 honey, and a 6-minute breather banked.
    expect(screen(host.state.value)).toContain(`+2${THIN}880 honey · ☽ +30 min`);
    expect(screen(host.state.value)).toContain('Breather banked · 6 min');

    host.dispatch({ type: 'dismiss', at: 1_810_000 });
    expect(screen(host.state.value)).toContain('Take breather · 6 min');
    const credited = host.state.value.credited;

    host.dispatch({ type: 'takeBreather', at: 1_820_000 });
    host.frame(1_880_000);
    expect(screen(host.state.value)).toContain('Step away. The hive is working.');
    expect(screen(host.state.value)).toMatch(/role="timer"[^>]*>5:00</);
    createSaveStore(storage).save(host.state.value);

    // Closed for an hour; reopened, the breather has ended by itself.
    const reopened = createHost(createSaveStore(storage).load()!, 5_420_000);
    const s = reopened.state.value;
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(credited);
    // 360 s × 1.6 honey/s × 2 = 1152 honey; no Tide was stored.
    expect(screen(s)).toContain(`Breather complete · +1${THIN}152 honey · Tide released 0`);

    reopened.dispatch({ type: 'dismiss', at: 5_430_000 });
    expect(screen(reopened.state.value)).toContain('Begin focus');
    reopened.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 5_440_000 });
    expect(reopened.state.value.session.mode).toBe('focus');
  });
});
