import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { createHost } from './host';
import { createSaveStore, type SaveStorage } from '../save/store';
import { apply, initialState, type GameState } from '../engine/engine';

const THIN = ' ';

/** In-memory storage, standing in for localStorage across a reopen. */
function memory(): SaveStorage {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const screen = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);

describe('the cadence loop (spec 03 acceptance)', () => {
  it('Begin → 25 minutes → honesty report → summary → tending → breather → reopen → result shown → Begin', () => {
    const storage = memory();
    let start = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
    start = apply(start, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
    const host = createHost(start, 0);

    // Begin, 20 minutes visible, 5 minutes hidden: the session ends by itself at 25.
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    host.frame(1_200_000);
    host.dispatch({ type: 'hide', at: 1_200_000 });
    host.dispatch({ type: 'show', at: 1_600_000 });
    expect(host.state.value.session.mode).toBe('tending');
    expect(screen(host.state.value)).toContain('Away 5 min');

    host.dispatch({ type: 'answerHonesty', working: true, at: 1_600_000 });
    // 25 credited minutes at 1.6 honey/s (Sol on A, drained 20%): 2400 honey, and a 5-minute breather banked.
    expect(screen(host.state.value)).toContain(`+2${THIN}400 honey · ☉ +25 min`);
    expect(screen(host.state.value)).toContain('Breather banked · 5 min');

    host.dispatch({ type: 'dismiss', at: 1_610_000 });
    expect(screen(host.state.value)).toContain('Take breather · 5 min');
    const credited = host.state.value.credited;

    host.dispatch({ type: 'takeBreather', at: 1_620_000 });
    host.frame(1_680_000);
    expect(screen(host.state.value)).toContain('Step away. The hive is working.');
    expect(screen(host.state.value)).toMatch(/role="timer"[^>]*>4:00</);
    createSaveStore(storage).save(host.state.value);

    // Closed for an hour; reopened, the breather has ended by itself.
    const reopened = createHost(createSaveStore(storage).load()!, 5_220_000);
    const s = reopened.state.value;
    expect(s.session.mode).toBe('tending');
    expect(s.credited).toBe(credited);
    // 300 s × 1.6 honey/s × 2 = 960 honey; no Tide was stored.
    expect(screen(s)).toContain('Breather complete · +960 honey · Tide released 0');

    reopened.dispatch({ type: 'dismiss', at: 5_230_000 });
    expect(screen(reopened.state.value)).toContain('Begin focus');
    reopened.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 5_240_000 });
    expect(reopened.state.value.session.mode).toBe('focus');
  });
});
