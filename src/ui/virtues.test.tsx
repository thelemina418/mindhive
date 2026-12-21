// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState } from '../engine/engine';
import { defeatsBelow } from '../engine/climb.test-helper';
import { inspectorText } from './inspector.test-helper';

/**
 * The App drawn through a host on a fake clock, on Lilith (seed 5) with a
 * Running habit (h1) on ♂, every shell below `place` fallen once and
 * `planetTime` credited: climbs and hours play reaches only over days.
 */
function play(place: number, planetTime: GameState['planetTime']) {
  const seen = apply(apply(advanceTo(initialState(5, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });
  const host = createHost({ ...seen, planetTime, ladder: { ...seen.ladder, defeats: defeatsBelow(place) } }, 0);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => 0} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return { host, root, draw };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const planet = (root: Element, name: string) => root.querySelector<HTMLButtonElement>(`[aria-label="Planets"] button.planet[aria-label^="${name}"]`)!;
const somnium = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('.inspector-actions button')].find((b) => text(b) === 'Somnium');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Somnium\'s pick on the screen (spec 06, The spheres\' virtues)', () => {
  it('is made on a planet\'s card from the planet row, marked in the row and read on the card', () => {
    // Gamaliel fallen, ♂ at level 2 (1.5h) and ☽ none: Somnium at rank 1.
    const app = play(2, { Mars: 1.5 * 3600 });
    planet(app.root, 'Mars').click();
    app.draw();
    expect(inspectorText(app.root)).toContain('Somnium · not picked');
    somnium(app.root)!.click();
    app.draw();
    expect(app.host.state.value.somnium).toEqual(['Mars']);
    expect(somnium(app.root)!.getAttribute('aria-pressed')).toBe('true');
    expect(planet(app.root, 'Mars').hasAttribute('data-dream')).toBe(true);
    expect(planet(app.root, 'Mars').getAttribute('aria-label')).toBe('Mars, level 2, picked for Somnium');
    // 1 + 0.02 × 3 × 2.
    expect(inspectorText(app.root)).toContain('Somnium · picked · in a breather ×1.12, its talismans with it');
    // Rank 1 holds one: another planet's is refused until this one is set aside.
    planet(app.root, 'Sun').click();
    app.draw();
    expect(somnium(app.root)!.disabled).toBe(true);
  });

  it('has no control before Gamaliel falls', () => {
    const app = play(1, { Mars: 8 * 3600 });
    planet(app.root, 'Mars').click();
    app.draw();
    expect(somnium(app.root)).toBeUndefined();
    expect(inspectorText(app.root)).not.toContain('Somnium');
  });
});
