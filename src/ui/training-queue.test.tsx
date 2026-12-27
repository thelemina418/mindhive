// @vitest-environment happy-dom
/** The training queue's line in the Bees group (spec 09, The training queue; #521). */
import { describe, expect, it } from 'vitest';
import { bees, TUNING, type GameState, type TrainedCaste } from '../engine/engine';
import { D } from '../engine/num';
import { broodOf, raised, trained } from '../engine/ground.test-helper';
import { runsOf } from './TrainingQueue';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';

/** A new game on Propylaia with honey enough for whatever is asked of it. */
const rich = (): GameState => ({ ...opened(), honey: D(1e6) });
/** `rich()` with 40 bees, each building raised and some of each caste trained. */
const working = (): GameState => trained(raised({ ...rich(), hive: { ...rich().hive, ...broodOf(40) } }, { nursery: 2, lodge: 1, armoury: 2 }), { nurses: 3, builders: 1, soldiers: 4 });

const line = (app: Playing) => app.root.querySelector('.training-queue')!;
const queue = (app: Playing) => app.host.state.value.orders.queue;
const queued = (...castes: TrainedCaste[]): GameState => ({ ...working(), orders: { ...working().orders, queue: castes } });

describe('the training queue’s line', () => {
  it('says who is trained while it is empty, and has a button for each caste whose building is raised', () => {
    const app = playing(working());
    expect(textOf(line(app).querySelector('.runs'))).toBe('Trains any with room');
    expect([...line(app).querySelectorAll('.add')].map((b) => b.getAttribute('data-caste'))).toEqual(['soldiers', 'nurses', 'builders']);
    const lodgeless = playing({ ...working(), buildings: { ...working().buildings, lodge: { level: 0 } } });
    expect([...line(lodgeless).querySelectorAll('.add')].map((b) => b.getAttribute('data-caste'))).toEqual(['soldiers', 'nurses']);
    // A new game has raised none: the line is there, and says nothing yet.
    expect(textOf(line(playing(opened())))).toBe('');
  });

  it('adds one bee at its end a press, those of one caste in a row as one block with their number', () => {
    const app = playing(working());
    for (const one of ['nurse', 'nurse', 'soldier', 'nurse']) app.click(app.button(`Add a ${one} to the training queue`));
    expect(queue(app)).toEqual(['nurses', 'nurses', 'soldiers', 'nurses']);
    expect([...line(app).querySelectorAll('.run')].map((r) => [r.getAttribute('data-caste'), textOf(r)])).toEqual([['nurses', '2'], ['soldiers', ''], ['nurses', '']]);
    expect(line(app).getAttribute('aria-label')).toBe('Training queue · 2 nurses, then 1 soldier, then 1 nurse');
  });

  it('takes one out of the block pressed', () => {
    const app = playing(queued('nurses', 'nurses', 'soldiers', 'nurses'));
    app.click(line(app).querySelector('.run'));
    expect(queue(app)).toEqual(['nurses', 'soldiers', 'nurses']);
    app.click(line(app).querySelectorAll('.run')[2]);
    expect(queue(app)).toEqual(['nurses', 'soldiers']);
  });

  it('draws an entry with no room apart, and says so', () => {
    expect(runsOf(['nurses', 'nurses', 'nurses', 'soldiers'], [true, false, false, true])).toEqual([
      { caste: 'nurses', n: 1, last: 0, may: true },
      { caste: 'nurses', n: 2, last: 2, may: false },
      { caste: 'soldiers', n: 1, last: 3, may: true },
    ]);
    const app = playing({ ...queued('nurses'), buildings: { ...working().buildings, nursery: { level: 0 } } });
    expect(line(app).querySelector('.run')!.hasAttribute('data-waits')).toBe(true);
    expect(line(app).getAttribute('aria-label')).toBe('Training queue · 1 nurse, no room yet');
  });

  it('counts the bees past the blocks it has place for', () => {
    const app = playing(queued('nurses', 'soldiers', 'nurses', 'soldiers', 'nurses', 'nurses'));
    expect(line(app).querySelectorAll('.run')).toHaveLength(4);
    expect(textOf(line(app).querySelector('.past'))).toBe('+2');
  });

  it('takes no more than it holds', () => {
    const app = playing(queued(...Array.from({ length: TUNING.levers.queue }, () => 'nurses' as const)));
    expect(app.button('Add a soldier to the training queue')!.disabled).toBe(true);
  });

  it('has no control in a session, and plays itself out', () => {
    const app = playing(queued('soldiers', 'soldiers'));
    const had = bees(app.host.state.value).soldiers;
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(1000);
    expect(line(app).querySelectorAll('button')).toHaveLength(0);
    expect(textOf(line(app).querySelector('.run'))).toBe('2');
    app.pass(5 * 60_000);
    expect(queue(app)).toEqual([]);
    expect(bees(app.host.state.value).soldiers).toBeGreaterThanOrEqual(had + 2);
  });
});
