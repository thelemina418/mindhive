// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { advanceTo, bees, buildingsHere, leverReadout, TRAINED, type BuildingKind, type GameState } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { broodOf, raised, trained } from '../engine/ground.test-helper';
import { makesLine } from './Buildings';
import { barOf, rowReads, slide } from './mark-rows.test-helper';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';

/** The Buildings group of the tending panel (spec 09, The panel; ADR 0033). */

const MIN = 60_000;

/** The buildings Propylaia's panel lists: every one but the Chandlery, which trains nobody where no raids come (spec 09, Push back). */
const HERE = buildingsHere(opened());

const group = (app: Playing) => app.root.querySelector('.panel > [aria-label="Buildings"]')!;
const entry = (app: Playing, kind: BuildingKind) => group(app).querySelector(`[data-building="${kind}"]`)!;
const row = (app: Playing, caste: string) => group(app).querySelector(`.mark-row[data-row="${caste}"]`)!;
const level = (app: Playing, kind: BuildingKind) => textOf(entry(app, kind).querySelector('.level'));
const gains = (app: Playing, kind: BuildingKind) => textOf(entry(app, kind).querySelector('.lever-gains'));
const place = (app: Playing, kind: BuildingKind) => entry(app, kind).querySelector('.queue')?.getAttribute('aria-label');
const raise = (app: Playing, kind: BuildingKind) => entry(app, kind).querySelector<HTMLButtonElement>('button.lever-price');
const slider = (app: Playing, caste: string) => row(app, caste).querySelector<HTMLInputElement>('input[type="range"]');

/** A new game on Propylaia with honey enough for whatever is asked of it. */
const rich = (): GameState => ({ ...opened(), honey: D(1e6) });
/** `rich()` with 40 bees, each building raised and some of each caste trained. */
const working = (): GameState => trained(raised({ ...rich(), hive: { ...rich().hive, ...broodOf(40) } }, { nursery: 2, lodge: 1, armoury: 2 }), { nurses: 3, builders: 1, soldiers: 4 });
/** `state` in a session on `habit`, a second into it. */
const inFocus = (state: GameState, habit = 'h1'): Playing => {
  const app = playing(state);
  app.host.dispatch({ type: 'beginFocus', habit, minutes: 50, at: 0 });
  app.pass(1000);
  return app;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Buildings group (spec 09, The panel)', () => {
  it('has an entry for each building the hive can raise, in the levers’ order, from the first screen, and none for a planet whose building does nothing yet', () => {
    const app = playing();
    expect([...group(app).querySelectorAll('.lever')].map((e) => e.getAttribute('data-building'))).toEqual([...HERE]);
    expect(HERE).toEqual(['heart', 'nursery', 'lodge', 'armoury']);
    expect([...group(app).querySelectorAll('.lever .lever-row .name')].map(textOf)).toEqual(['Heart', 'Nursery', 'Lodge', 'Armoury']);
    // Each row is led by its building's mark, its planet's symbol, as the map draws it, and the line under it no longer writes the symbol again (#497).
    for (const kind of HERE) expect([...entry(app, kind).querySelectorAll('.lever-row .mark [data-sign]')].map((e) => e.getAttribute('data-sign')), kind).toEqual([kind]);
    expect(group(app).textContent).not.toMatch(/[☉♀♃♂♄]/);
    expect(rowReads(group(app)).map((r) => r?.split(' · ')[0])).toEqual(['Workers', 'Nurses', 'Builders', 'Priority', 'Soldiers']);
    // And its caste's row by the caste's map shape.
    expect([...group(app).querySelectorAll('.mark-row .caste-mark')].map((e) => e.getAttribute('data-caste'))).toEqual(['worker', 'nurse', 'builder', 'builder', 'soldier']);
  });

  it('reads what the engine reads: each level, what the caste makes now and with the next level, its room, and the price', () => {
    const state = working();
    const app = playing(state);
    for (const r of leverReadout(state)) {
      expect(gains(app, r.kind), r.kind).toContain(makesLine(r));
      expect(gains(app, r.kind)?.includes('room'), r.kind).toBe(r.room !== null);
      expect(raise(app, r.kind)!.getAttribute('aria-label')).toMatch(new RegExp(`^Raise the ${r.kind[0]!.toUpperCase()}${r.kind.slice(1)} a level, .+ honey$`));
    }
    expect(level(app, 'nursery')).toBe('2');
    expect(gains(app, 'nursery')).toMatch(/hatching .+\/h → .+ with \d+ ?room \+3$/);
    expect(row(app, 'soldiers').getAttribute('aria-label')).toMatch(/^Soldiers · 4 · room \d+ · wanted All$/);
  });

  it('raises a building at once with its button, its honey paid, and stands the first level on the map', () => {
    const app = playing(rich());
    expect(level(app, 'armoury')).toBe('0');
    const price = toNumber(leverReadout(app.host.state.value).find((r) => r.kind === 'armoury')!.price);
    app.click(raise(app, 'armoury'));
    expect(level(app, 'armoury')).toBe('1');
    const { cell } = app.host.state.value.buildings.armoury;
    expect(cell).not.toBeNull();
    expect(app.root.querySelector(`svg.map [data-cell="${cell}"] [data-building="armoury"]`)).not.toBeNull();
    expect(toNumber(app.host.state.value.honey)).toBeCloseTo(1e6 - price, 0);
    // As often as the honey covers: there is no top level.
    for (let i = 0; i < 6; i++) app.click(raise(app, 'armoury'));
    expect(level(app, 'armoury')).toBe('7');
  });

  it('draws a level the honey doesn’t cover disabled, its price still read', () => {
    const app = playing({ ...opened(), honey: D(0) });
    for (const kind of HERE) {
      expect(raise(app, kind)!.disabled, kind).toBe(true);
      expect(textOf(raise(app, kind)), kind).toMatch(/\d/);
    }
  });

  it('writes a level raised and the free levels its planet gives apart, `12 + 3`, and half again in a session of that planet’s own', () => {
    const state = { ...raised(rich(), { armoury: 12 }), planetTime: { ...rich().planetTime, Mars: 3 * 3600 } };
    const free = leverReadout(state).find((r) => r.kind === 'armoury')!.free;
    expect(free).toBeGreaterThan(0);
    const app = playing(state);
    expect(level(app, 'armoury')).toBe(`12 + ${free}`);
    document.body.innerHTML = '';
    const own = inFocus(state, 'h2');
    expect(level(own, 'armoury')).toBe(`12 + ${free * 1.5}`);
    document.body.innerHTML = '';
    expect(level(inFocus(state, 'h1'), 'armoury')).toBe(`12 + ${free}`);
  });
});

describe('the numbers wanted (spec 09, Bees)', () => {
  it('stands at All, and steps off it with − and +, a number behind the tag', () => {
    const app = playing(working());
    const { room } = leverReadout(app.host.state.value).find((r) => r.kind === 'armoury')!;
    const tag = () => app.button('All the soldiers there is room for')!;
    expect(tag().getAttribute('aria-pressed')).toBe('true');
    expect(textOf(tag())).toBe('All');
    app.click(app.button('Want fewer soldiers'));
    expect(app.host.state.value.orders.wants.soldiers).toBe(room! - 1);
    expect(textOf(tag())).toBe(String(room! - 1));
    expect(tag().getAttribute('aria-pressed')).toBe('false');
    app.click(tag());
    expect(app.host.state.value.orders.wants.soldiers).toBe('all');
  });

  it('turns the bees past a lower number back to workers at once', () => {
    const app = playing(working());
    const before = bees(app.host.state.value);
    app.host.dispatch({ type: 'setWant', caste: 'soldiers', want: 4, at: 0 });
    app.pass(16);
    app.click(app.button('Want fewer soldiers'));
    expect(bees(app.host.state.value)).toMatchObject({ soldiers: 3, workers: before.workers + 1 });
    expect(row(app, 'soldiers').getAttribute('aria-label')).toMatch(/^Soldiers · 3 · room \d+ · wanted 3$/);
  });

  it('sets the number with the tick on the caste’s bar, whose end is All', async () => {
    const app = playing(working());
    const { room } = leverReadout(app.host.state.value).find((r) => r.kind === 'nursery')!;
    const at = () => slider(app, 'nurses')!;
    expect([at().min, at().max, at().value, at().getAttribute('aria-label'), at().getAttribute('aria-valuetext')]).toEqual(['0', String(room), String(room), 'Nurses wanted', 'All']);
    await slide(at(), 2);
    app.pass(16);
    expect(app.host.state.value.orders.wants.nurses).toBe(2);
    expect(bees(app.host.state.value).nurses).toBe(2);
    expect(barOf(row(app, 'nurses')).fill).toBe(Math.round((100 * 2) / room!));
    await slide(at(), room!);
    app.pass(16);
    expect(app.host.state.value.orders.wants.nurses).toBe('all');
  });

  it('gives the workers no number wanted: they are every bee not trained, and past the places those crowding are counted', () => {
    const app = playing(working());
    expect(row(app, 'workers').querySelectorAll('button, input')).toHaveLength(0);
    expect(row(app, 'workers').getAttribute('aria-label')).toMatch(/^Workers · 32 · 4 places · 28 crowding$/);
  });

  it('draws a caste with no room, its building not raised, at rest: 0 of 0 and nothing to set', () => {
    const app = playing();
    for (const caste of TRAINED.filter((c) => c !== 'chandlers' && c !== 'melissae')) {
      expect(row(app, caste).getAttribute('aria-label')?.toLowerCase(), caste).toBe(`${caste} · 0 · room 0 · wanted all`);
      expect([...row(app, caste).querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')].every((b) => b.disabled), caste).toBe(true);
    }
  });
});

describe('the training queue on the rows (spec 09, The training queue)', () => {
  const queue = (app: Playing) => app.host.state.value.orders.queue;

  it('starts empty, and the arrow up adds a caste at its end, then moves it up', () => {
    const app = playing(working());
    expect([place(app, 'nursery'), place(app, 'armoury')]).toEqual(['Training queue · nurses · not in it', 'Training queue · soldiers · not in it']);
    app.click(app.button('Add the nurses to the training queue'));
    app.click(app.button('Add the soldiers to the training queue'));
    expect(queue(app)).toEqual(['nurses', 'soldiers']);
    expect([place(app, 'nursery'), place(app, 'armoury')]).toEqual(['Training queue · nurses · 1st', 'Training queue · soldiers · 2nd']);
    app.click(app.button('Move the soldiers up the training queue'));
    expect(queue(app)).toEqual(['soldiers', 'nurses']);
    // First already: no further up.
    expect(app.button('Move the soldiers up the training queue')!.disabled).toBe(true);
  });

  it('moves a caste down with the arrow down, and from last takes it out', () => {
    const app = playing({ ...working(), orders: { ...working().orders, queue: ['nurses', 'builders'] } });
    app.click(app.button('Move the nurses down the training queue'));
    expect(queue(app)).toEqual(['builders', 'nurses']);
    app.click(app.button('Take the nurses out of the training queue'));
    expect(queue(app)).toEqual(['builders']);
    expect(app.button('Take the nurses out of the training queue')!.disabled).toBe(true);
  });

  it('gives the Heart no place: it trains no caste', () => {
    expect(entry(playing(working()), 'heart').querySelector('.queue')).toBeNull();
  });
});

describe('the Buildings group in a session, and on lost ground', () => {
  it('has no control in a session, its numbers live, each wanted number a tick on its bar', () => {
    const state = { ...working(), orders: { ...working().orders, queue: ['soldiers' as const] } };
    const app = inFocus(state);
    expect(group(app).querySelectorAll('button, input, select')).toHaveLength(0);
    expect([...group(app).querySelectorAll('.lever')]).toHaveLength(4);
    expect(textOf(entry(app, 'armoury').querySelector('.lever-price'))).toMatch(/\d/);
    expect(place(app, 'armoury')).toBe('Training queue · soldiers · 1st');
    expect(row(app, 'soldiers').querySelector('.bar .tick')).not.toBeNull();
    const had = bees(app.host.state.value).soldiers;
    app.pass(5 * MIN);
    expect(bees(app.host.state.value).soldiers).toBeGreaterThan(had);
    expect(row(app, 'soldiers').getAttribute('aria-label')).toContain(`Soldiers · ${bees(app.host.state.value).soldiers} · `);
  });

  it('says a building is stopped while she holds its cell, its level and its bees kept', () => {
    const s = advanceTo(working(), 0);
    const cell = s.buildings.armoury.cell!;
    const app = playing({ ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' } } } });
    expect(entry(app, 'armoury').hasAttribute('data-stopped')).toBe(true);
    expect(gains(app, 'armoury')).toBe('stopped · she holds its cell');
    expect(level(app, 'armoury')).toBe('2');
    expect(bees(app.host.state.value).soldiers).toBe(4);
    expect(entry(app, 'nursery').hasAttribute('data-stopped')).toBe(false);
  });
});

describe('places and the builders’ priority in the panel (spec 09, Cells)', () => {
  it('counts the workers against the places on the ground, and past them reads the places apart, beside a full bar', () => {
    const few = playing({ ...opened(), hive: { ...opened().hive, brood: 12 } });
    expect(row(few, 'workers').getAttribute('aria-label')).toBe('Workers · 12 · 16 places');
    expect(textOf(row(few, 'workers').querySelector('.count'))).toBe('12 / 16');
    expect(row(few, 'workers').querySelector('.places')).toBeNull();
    const many = playing(working());
    expect(textOf(row(many, 'workers').querySelector('.count'))).toBe('32');
    expect(textOf(row(many, 'workers').querySelector('.places'))).toBe('4 places');
    expect(barOf(row(many, 'workers'))).toMatchObject({ fill: 100 });
  });

  it('sets which cells the builders raise first by one word of three, under their own row, refused the one set', () => {
    const app = playing(working());
    const choice = () => entry(app, 'lodge').querySelector('.choice')!;
    const pressed = () => [...choice().querySelectorAll('button')].map((b) => [textOf(b), b.getAttribute('aria-pressed')]);
    expect(choice().getAttribute('aria-label')).toBe('Priority · under the buildings');
    expect(pressed()).toEqual([['deposits', 'false'], ['front', 'false'], ['buildings', 'true']]);
    choice().querySelectorAll('button')[0]!.click();
    app.pass(16);
    expect(app.host.state.value.orders.priority).toBe('deposits');
    expect(choice().getAttribute('aria-label')).toBe('Priority · deposits');
    expect(pressed()).toEqual([['deposits', 'true'], ['front', 'false'], ['buildings', 'false']]);
  });

  it('reads the priority in a session as the one word set', () => {
    const app = inFocus(working());
    const choice = entry(app, 'lodge').querySelector('.choice')!;
    expect([textOf(choice), choice.getAttribute('aria-label')]).toEqual(['buildings', 'Priority · under the buildings']);
  });
});
