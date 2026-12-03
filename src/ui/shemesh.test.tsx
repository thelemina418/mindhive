import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { entryFor } from './Grimoire';
import { inspect } from './Inspector';
import { HEART, hiveRates, levelThreshold, type GameState, type Planet } from '../engine/engine';
import { laid } from '../engine/spirit.test-helper';

/** Shemesh on ring 1, sending into the Heart, a Sol behind it; Citrinitas with ☉ at level 7 unless `arc` says Albedo. */
function withShemesh(arc: 'Albedo' | 'Citrinitas' = 'Citrinitas'): GameState {
  const s = laid({ '1,0': 'Shemesh', '2,0': 'Sol' });
  const unsealed: Planet[] = arc === 'Citrinitas' ? ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] : ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 1, unsealed, planetTime: { Sun: levelThreshold(7, 'Sun') * 3600 } };
}

/** The App over `s`, ☉ expanded in the planet row to its varieties. */
const html = (s: GameState) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal<Planet>('Sun')} begin={signal(null)} />);

describe('Shemesh in the UI', () => {
  it('reads its Spirit at the Heart in one Inspector line', () => {
    const s = withShemesh();
    const lines = inspect({ q: 1, r: 0 }, s, hiveRates(s));
    expect(lines[0]).toBe('☉ Shemesh · Sulphur · tints 🜂 · source');
    expect(lines[1]).toBe('Emits qi; what it sends into the Heart arrives as 🜀 Spirit');
  });

  it('shows the Heart’s Spirit rate', () => {
    const s = withShemesh();
    expect(inspect(HEART, s, hiveRates(s)).some((l) => l.startsWith('🜀 Spirit · '))).toBe(true);
  });

  it('offers it in the planet row once granted, sharing ☉’s allowance, and not in Albedo', () => {
    expect(html(withShemesh())).toContain('☉ Sun · 6 left');
    expect(html(withShemesh())).toContain('>☉ Shemesh</button>');
    expect(html(withShemesh('Albedo'))).not.toContain('☉ Shemesh');
  });

  it('has a Grimoire entry that names ☉ level 7, the Heart and Spirit', () => {
    const { title, body } = entryFor('Shemesh');
    expect(title).toBe('☉ Shemesh');
    for (const part of ['Shemesh is the third ☉ variety, granted at ☉ level 7 in Citrinitas.', 'Heart', 'Spirit', 'no triplicity bonus', 'Sol, Helios and Shemesh share the ☉ allowance']) expect(body).toContain(part);
  });

  it('words a variety-to-come entry as coming in a later arc, without claiming one variety per arc', () => {
    const { body } = entryFor('Mars 7');
    expect(body).toContain('later arc');
    expect(body).not.toContain('one variety in this arc');
  });
});
