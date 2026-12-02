import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { apply, generateHive, initialState, reveal, type Action, type GameState, type Planet } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { swarmsPaying } from '../engine/saturn.test-helper';
import { D } from '../engine/num';

/** The App's text, tags stripped, for `state`. */
const text = (state: GameState) => {
  const props = { state: signal(state), dispatch: (_: Action) => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) };
  return render(<App {...props} />).replace(/<[^>]+>/g, '');
};

/** The Ledger's markup alone. */
const ledger = (state: GameState) => {
  const props = { state: signal(state), dispatch: (_: Action) => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) };
  return render(<App {...props} />).match(/<div class="ledger"[\s\S]*?<\/div>/)![0];
};

const after = (swarms: number, unsealed: Planet[]): GameState => {
  const s = initialState();
  return reveal({ ...s, swarms, unsealed, history: swarmsPaying(0, swarms), hive: generateHive(s.seed, swarms, unsealed) });
};

describe('the arc named in the Ledger', () => {
  it('names Nigredo and what Albedo needs from the first screen', () => {
    expect(text(reveal(initialState()))).toContain('Arc · Nigredo · Albedo needs the first swarm');
  });

  it('shows in focus and a breather as in tending', () => {
    const s = reveal({ ...initialState(), banked: 300 });
    expect(text(startFocus(s, 0))).toContain('Arc · Nigredo');
    expect(text(apply(s, { type: 'takeBreather', at: 0 }))).toContain('Arc · Nigredo');
  });

  it('marks the crossing in the hive the arc was entered in, and not after', () => {
    const entered = ledger(after(1, ['Mercury', 'Venus']));
    expect(entered.replace(/<[^>]+>/g, '')).toContain('Arc · Albedo begins · Citrinitas needs ♄ unsealed');
    expect(entered).toMatch(/class="entry arc milestone"/);
    const later = ledger(after(2, ['Mercury', 'Venus']));
    expect(later.replace(/<[^>]+>/g, '')).toContain('Arc · Albedo · Citrinitas needs ♄ unsealed');
    expect(later).not.toMatch(/milestone/);
  });

  it('names Rubedo with nothing after it', () => {
    const s = { ...after(3, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']), abyssCrossed: true, royalJelly: D(0) };
    expect(text(s)).toMatch(/Arc · Rubedo begins(?! ·)/);
  });
});
