// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { crafted, raised, trained } from '../engine/ground.test-helper';
import { habited } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import type { BuildingKind, GameState, ShellId } from '../engine/engine';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';

/** A building's abilities on its row and under it (spec 09, Pollen and abilities; #486). */

/** A hive on `shell` in tending, the Armoury at level 5, the Lodge at 4, with `pollen`. */
const hive = (pollen: number, shell: ShellId = 'samael'): GameState => {
  const s = { ...opened(), ...crafted({}, 60, shell), openingSeen: true, clock: 0, habits: habited().habits, pollen: D(pollen) };
  const on = trained(s, { soldiers: 4, builders: 1 });
  return raised(on, { armoury: 5 - on.buildings.armoury.level, lodge: 4 - on.buildings.lodge.level });
};
const row = (app: Playing, kind: BuildingKind) => app.root.querySelector(`[data-building="${kind}"]`)!;
const cell = (app: Playing, kind: BuildingKind) => row(app, kind).querySelector<HTMLButtonElement>('.ability-cell')!;
const pair = (app: Playing, kind: BuildingKind) => row(app, kind).querySelector('.ability-pair');
const choices = (app: Playing, kind: BuildingKind) => [...pair(app, kind)!.querySelectorAll<HTMLElement>('.ability-choice')];
const ready = (app: Playing) => app.root.querySelector<HTMLButtonElement>('.abilities-ready');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a building’s abilities in the panel', () => {
  it('are there from Samael on and nowhere before, their cell saying how they stand', () => {
    expect(playing(hive(50, 'gamaliel')).root.querySelector('.ability-cell')).toBeNull();
    const app = playing(hive(0));
    expect([cell(app, 'lodge'), cell(app, 'armoury')].map((c) => c.dataset.stands)).toEqual(['ahead', 'waits']);
    expect(cell(app, 'armoury').getAttribute('aria-label')).toBe('Armoury, abilities: one costs 10 pollen');
    expect(cell(app, 'lodge').getAttribute('aria-label')).toBe('Lodge, abilities: offered at level 5');
    expect(cell(playing(hive(10)), 'armoury').dataset.stands).toBe('ready');
  });

  it('open under the row side by side, each a name and a line, one building’s at a time', () => {
    const app = playing(hive(10));
    app.click(cell(app, 'armoury'));
    expect(choices(app, 'armoury').map((c) => [...c.children].map(textOf))).toEqual([
      ['Spearhead', 'Soldiers strike twice as hard at the first cell of their aim', '10 pollen'],
      ['Rams', 'The hollow’s cells block half as much strike', '10 pollen'],
    ]);
    expect(textOf(pair(app, 'armoury')!.querySelector('p'))).toBe('One of the two, for this hive');
    // Those of a building not at the level yet may be read, and not pressed.
    app.click(cell(app, 'lodge'));
    expect(pair(app, 'armoury')).toBeNull();
    expect(textOf(pair(app, 'lodge')!.querySelector('p'))).toBe('At level 5. One of the two, for this hive');
    expect(pair(app, 'lodge')!.querySelector('button')).toBeNull();
    app.click(cell(app, 'lodge'));
    expect(pair(app, 'lodge')).toBeNull();
  });

  it('are taken by pressing one, and the other is not to be had', () => {
    const app = playing(hive(25));
    expect(textOf(ready(app))).toBe('An ability to take');
    app.click(ready(app)!);
    app.click(choices(app, 'armoury')[1]!);
    expect(app.host.state.value.abilities).toEqual(['rams']);
    expect(app.host.state.value.pollen.toNumber()).toBe(15);
    expect(cell(app, 'armoury').dataset.stands).toBe('taken');
    expect(cell(app, 'armoury').getAttribute('aria-label')).toBe('Armoury, abilities: Rams');
    expect(choices(app, 'armoury').map((c) => [c.tagName, c.dataset.taken])).toEqual([['DIV', undefined], ['DIV', 'true']]);
    expect(ready(app)).toBeNull();
  });

  it('cost more with each the hive takes, and the line over the panel counts what the pollen covers', () => {
    const s = raised(hive(39), { lodge: 1 });
    const app = playing(s);
    // 10, then 30: one ability, not two.
    expect(textOf(ready(app))).toBe('An ability to take');
    app.click(ready(app)!);
    app.click(app.root.querySelector<HTMLButtonElement>('button.ability-choice')!);
    const other = (['armoury', 'lodge'] as const).find((kind) => cell(app, kind).dataset.stands !== 'taken')!;
    expect(cell(app, other).getAttribute('aria-label')).toMatch(/one costs 30 pollen$/);
    expect(textOf(ready(playing({ ...s, pollen: D(40) })))).toBe('Two abilities to take');
  });

  it('say when the other may be had, where both may be', () => {
    const s = hive(50);
    const both = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'golachab' as const, vow: 0, credited: 0 }] } };
    const app = playing(both);
    app.click(cell(app, 'armoury'));
    const line = (a: Playing) => textOf(pair(a, 'armoury')!.querySelector('p'));
    expect(line(app)).toBe('One now, the other at level 25');
    app.click(choices(app, 'armoury')[0]!);
    expect(line(app)).toBe('The other at level 25');
    expect(cell(app, 'armoury').getAttribute('aria-label')).toBe('Armoury, abilities: Spearhead, the other at level 25');
    expect(cell(app, 'armoury').dataset.stands).toBe('taken');
    expect(pair(app, 'armoury')!.querySelector('button.ability-choice')).toBeNull();
    const grown = playing(raised({ ...both, abilities: ['spearhead'] }, { armoury: 20 }));
    expect(cell(grown, 'armoury').dataset.stands).toBe('ready');
    grown.click(cell(grown, 'armoury'));
    expect(line(grown)).toBe('The other may be taken too');
  });

  it('are read and not taken in a session, whose rows call for nothing', () => {
    const app = playing(hive(25));
    app.host.dispatch({ type: 'beginFocus', planet: 'Mars', habit: 'h2', minutes: 50, at: 0 });
    app.pass(1000);
    expect([cell(app, 'armoury').dataset.stands, ready(app)]).toEqual(['waits', null]);
    app.click(cell(app, 'armoury'));
    expect(pair(app, 'armoury')!.querySelector('button')).toBeNull();
    expect(choices(app, 'armoury')).toHaveLength(2);
  });

  it('are announced by the level that brings them, on its button', () => {
    const app = playing(hive(0));
    const button = (kind: BuildingKind) => row(app, kind).querySelector('button.lever-price')!;
    expect([button('lodge'), button('armoury')].map((b) => b.querySelector('.gain .pollen-mark') !== null)).toEqual([true, false]);
    expect(button('lodge').getAttribute('aria-label')).toMatch(/, and an ability to choose$/);
  });
});
