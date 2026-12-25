// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { advanceTo, bees, buildingsHere, leverReadout, TRAINED, type BuildingKind, type GameState } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { broodOf, raised, trained } from '../engine/ground.test-helper';
import { gainLine, nextLine, nowLine } from './Buildings';
import { barOf, rowReads, slide } from './mark-rows.test-helper';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';

/** The Buildings group of the tending panel (spec 09, The panel; ADR 0033). */

const MIN = 60_000;

/** The buildings Propylaia's panel lists: every one but the Chandlery, which trains nobody where no raids come (spec 09, Push back). */
const HERE = buildingsHere(opened());

const group = (app: Playing) => app.root.querySelector('.panel > [aria-label="Buildings"]')!;
const entry = (app: Playing, kind: BuildingKind) => group(app).querySelector(`[data-building="${kind}"]`)!;
const staff = (app: Playing, caste: string) => group(app).querySelector<HTMLElement>(`.staff[data-row="${caste}"]`)!;
const HOME: Readonly<Record<string, BuildingKind>> = { nurses: 'nursery', builders: 'lodge', soldiers: 'armoury' };
/** Opens `caste`'s settings under its building, if they are not. */
const set = (app: Playing, caste: string): Element => {
  const at = () => entry(app, HOME[caste]!).querySelector('.caste-set');
  if (at() === null) app.click(staff(app, caste));
  return at()!;
};
const level = (app: Playing, kind: BuildingKind) => textOf(entry(app, kind).querySelector('.level'));
const gains = (app: Playing, kind: BuildingKind) => textOf(entry(app, kind).querySelector('.makes'));
const place = (app: Playing, caste: string) => set(app, caste).querySelector('.queue')?.getAttribute('aria-label');
const raise = (app: Playing, kind: BuildingKind) => entry(app, kind).querySelector<HTMLButtonElement>('button.lever-price');
const slider = (app: Playing, caste: string) => set(app, caste).querySelector<HTMLInputElement>('input[type="range"]');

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
    expect(rowReads(group(app)).map((r) => r?.split(' · ')[0])).toEqual(['Workers', 'Nurses', 'Builders', 'Soldiers']);
    // And its caste's count by the caste's map shape.
    expect([...group(app).querySelectorAll('.staff .caste-mark')].map((e) => e.getAttribute('data-caste'))).toEqual(['worker', 'nurse', 'builder', 'soldier']);
  });

  it('reads what the engine reads: each level, what the caste makes now and with the next level, its room, and the price', () => {
    const state = working();
    const app = playing(state);
    for (const r of leverReadout(state)) {
      expect(gains(app, r.kind), r.kind).toBe(nowLine(r));
      expect(textOf(raise(app, r.kind)!.querySelector('.gain')), r.kind).toBe(gainLine(r));
      expect(nextLine(r).includes('room +'), r.kind).toBe(r.room !== null);
      expect(raise(app, r.kind)!.getAttribute('aria-label')).toMatch(new RegExp(`^Raise the ${r.kind[0]!.toUpperCase()}${r.kind.slice(1)} a level, .+ honey · `));
      expect(raise(app, r.kind)!.getAttribute('aria-label')).toContain(nextLine(r));
    }
    expect(level(app, 'nursery')).toBe('2');
    expect(gains(app, 'nursery')).toMatch(/^hatching [\d.]+\/h$/);
    set(app, 'nurses');
    expect(textOf(entry(app, 'nursery').querySelector('.caste-notes'))).toMatch(/^Next level: hatching [\d.]+\/h with \d+ nurses, room \+3$/);
    expect(staff(app, 'soldiers').getAttribute('aria-label')).toMatch(/^Soldiers · 4 · room \d+ · wanted All$/);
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

  it('fills what the honey covers, and draws a line of the honey saved along the foot of what it doesn’t yet, in a session too', () => {
    const price = toNumber(leverReadout(opened())[0]!.price);
    const app = playing({ ...opened(), honey: D(price / 4) });
    const saved = () => entry(app, 'heart').querySelector<HTMLElement>('.lever-price .saved')!.style.width;
    expect(parseFloat(saved())).toBeCloseTo(25, 0);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(5000);
    expect(parseFloat(saved())).toBeGreaterThan(26);
    expect(entry(app, 'heart').querySelector('.lever-price')!.hasAttribute('data-ready')).toBe(false);
    document.body.innerHTML = '';
    expect(entry(inFocus(rich()), 'heart').querySelector('.lever-price')!.hasAttribute('data-ready')).toBe(true);
  });

  it('draws a level the honey doesn’t cover disabled, its price still read', () => {
    const app = playing({ ...opened(), honey: D(0) });
    for (const kind of HERE) {
      expect(raise(app, kind)!.disabled, kind).toBe(true);
      expect(textOf(raise(app, kind)), kind).toMatch(/\d/);
    }
  });

  it('says a first level waits for a cell to stand on where the hive has none free, not for honey', () => {
    const lilith = { ...opened('lilith'), honey: D(1e6) };
    const app = playing(lilith);
    const kinds = buildingsHere(lilith).filter((k) => k !== 'heart');
    for (const kind of kinds.slice(0, -1)) app.click(raise(app, kind));
    const last = raise(app, kinds.at(-1)!)!;
    expect([last.disabled, textOf(last.querySelector('.gain')), last.getAttribute('aria-label')?.endsWith('no free cell to stand on')]).toEqual([true, 'no free cell', true]);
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
    set(app, 'soldiers');
    const tag = () => app.button('All the soldiers there is room for')!;
    expect(tag().getAttribute('aria-pressed')).toBe('true');
    expect(textOf(tag())).toBe('All');
    app.click(app.button('Want fewer soldiers'));
    expect(app.host.state.value.orders.wants.soldiers).toBe(room! - 1);
    expect(textOf(tag())).toBe(String(room! - 1));
    // What is set of it shows at rest, in its name's place.
    expect(textOf(staff(app, 'soldiers').querySelector('.of-caste'))).toBe([app.host.state.value.orders.wants.soldiers, 'wanted'].join(' '));
    expect(tag().getAttribute('aria-pressed')).toBe('false');
    app.click(tag());
    expect(app.host.state.value.orders.wants.soldiers).toBe('all');
  });

  it('turns the bees past a lower number back to workers at once', () => {
    const app = playing(working());
    const before = bees(app.host.state.value);
    app.host.dispatch({ type: 'setWant', caste: 'soldiers', want: 4, at: 0 });
    app.pass(16);
    set(app, 'soldiers');
    app.click(app.button('Want fewer soldiers'));
    expect(bees(app.host.state.value)).toMatchObject({ soldiers: 3, workers: before.workers + 1 });
    expect(staff(app, 'soldiers').getAttribute('aria-label')).toMatch(/^Soldiers · 3 · room \d+ · wanted 3$/);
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
    expect(barOf(set(app, 'nurses')).fill).toBe(Math.round((100 * 2) / room!));
    await slide(at(), room!);
    app.pass(16);
    expect(app.host.state.value.orders.wants.nurses).toBe('all');
  });

  it('gives the workers no number wanted: they are every bee not trained, and past the places those crowding are counted', () => {
    const app = playing(working());
    expect(staff(app, 'workers').matches('button')).toBe(false);
    expect(staff(app, 'workers').getAttribute('aria-label')).toMatch(/^Workers · 32 · 4 places · 28 crowding$/);
  });

  it('draws a caste with no room, its building not raised, at rest: 0 of 0 and nothing to set', () => {
    const app = playing();
    for (const caste of TRAINED.filter((c) => c !== 'chandlers' && c !== 'melissae')) {
      expect(staff(app, caste).getAttribute('aria-label')?.toLowerCase(), caste).toBe(`${caste} · 0 · room 0 · wanted all`);
      expect([...set(app, caste).querySelector('.mark-row')!.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')].every((b) => b.disabled), caste).toBe(true);
    }
  });
});

describe('the training queue in a caste’s settings (spec 09, The training queue)', () => {
  const queue = (app: Playing) => app.host.state.value.orders.queue;

  it('starts empty, and the arrow up adds a caste at its end, then moves it up', () => {
    const app = playing(working());
    expect([place(app, 'nurses'), place(app, 'soldiers')]).toEqual(['Training queue · nurses · not in it', 'Training queue · soldiers · not in it']);
    set(app, 'nurses');
    app.click(app.button('Add the nurses to the training queue'));
    set(app, 'soldiers');
    app.click(app.button('Add the soldiers to the training queue'));
    expect(queue(app)).toEqual(['nurses', 'soldiers']);
    expect([place(app, 'nurses'), place(app, 'soldiers')]).toEqual(['Training queue · nurses · 1st', 'Training queue · soldiers · 2nd']);
    // And at rest, after the caste's name.
    expect(textOf(staff(app, 'soldiers').querySelector('.of-caste'))).toBe('soldiers2nd');
    expect(staff(app, 'soldiers').getAttribute('aria-label')).toContain(' · 2nd in the training queue');
    app.click(app.button('Move the soldiers up the training queue'));
    expect(queue(app)).toEqual(['soldiers', 'nurses']);
    // First already: no further up.
    expect(app.button('Move the soldiers up the training queue')!.disabled).toBe(true);
  });

  it('moves a caste down with the arrow down, and from last takes it out', () => {
    const app = playing({ ...working(), orders: { ...working().orders, queue: ['nurses', 'builders'] } });
    set(app, 'nurses');
    app.click(app.button('Move the nurses down the training queue'));
    expect(queue(app)).toEqual(['builders', 'nurses']);
    app.click(app.button('Take the nurses out of the training queue'));
    expect(queue(app)).toEqual(['builders']);
    expect(app.button('Take the nurses out of the training queue')!.disabled).toBe(true);
  });

  it('gives the Heart no place: it trains no caste', () => {
    expect(entry(playing(working()), 'heart').querySelector('.queue, button.staff')).toBeNull();
  });
});

describe('a caste’s settings (#500)', () => {
  it('open under their building by its caste’s count, one caste’s at a time, and close the same way', () => {
    const app = playing(working());
    const open = () => [...group(app).querySelectorAll('.caste-set')].map((el) => el.closest('.lever')!.getAttribute('data-building'));
    expect(open()).toEqual([]);
    app.click(staff(app, 'nurses'));
    expect([open(), staff(app, 'nurses').getAttribute('aria-expanded')]).toEqual([['nursery'], 'true']);
    app.click(staff(app, 'soldiers'));
    expect([open(), staff(app, 'nurses').getAttribute('aria-expanded')]).toEqual([['armoury'], 'false']);
    app.click(staff(app, 'soldiers'));
    expect(open()).toEqual([]);
  });

  it('stay open into a session, their controls gone and their room kept', () => {
    const app = playing(working());
    set(app, 'soldiers');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(1000);
    const at = entry(app, 'armoury').querySelector('.caste-set')!;
    expect(at.querySelectorAll('button, input')).toHaveLength(0);
    expect(at.querySelector('.bar .tick')).not.toBeNull();
    expect([...at.querySelectorAll('.stand-in')].map((el) => el.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
  });
});

describe('the Buildings group in a session, and on lost ground', () => {
  it('has no control in a session, its numbers live', () => {
    const state = { ...working(), orders: { ...working().orders, queue: ['soldiers' as const] } };
    const app = inFocus(state);
    expect(group(app).querySelectorAll('button, input, select')).toHaveLength(0);
    expect([...group(app).querySelectorAll('.lever')]).toHaveLength(4);
    expect(textOf(entry(app, 'armoury').querySelector('.lever-price'))).toMatch(/\d/);
    expect(staff(app, 'soldiers').getAttribute('aria-label')).toContain('1st in the training queue');
    const had = bees(app.host.state.value).soldiers;
    app.pass(5 * MIN);
    expect(bees(app.host.state.value).soldiers).toBeGreaterThan(had);
    expect(staff(app, 'soldiers').getAttribute('aria-label')).toContain(`Soldiers · ${bees(app.host.state.value).soldiers} · `);
  });

  it('says a building is stopped while she holds its cell, its level and its bees kept', () => {
    const s = advanceTo(working(), 0);
    const cell = s.buildings.armoury.cell!;
    const app = playing({ ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' } } } });
    expect(entry(app, 'armoury').hasAttribute('data-stopped')).toBe(true);
    expect(gains(app, 'armoury')).toBe('she holds its cell');
    expect(level(app, 'armoury')).toBe('2');
    expect(bees(app.host.state.value).soldiers).toBe(4);
    expect(entry(app, 'nursery').hasAttribute('data-stopped')).toBe(false);
  });
});

describe('places and the builders’ priority in the panel (spec 09, Cells)', () => {
  it('counts the workers against the places on the ground, and past them the same, its name counting who crowds', () => {
    const few = playing({ ...opened(), hive: { ...opened().hive, brood: 12 } });
    expect(staff(few, 'workers').getAttribute('aria-label')).toBe('Workers · 12 · 16 places');
    expect(textOf(staff(few, 'workers').querySelector('.count'))).toBe('12 / 16');
    const many = playing(working());
    expect(textOf(staff(many, 'workers').querySelector('.count'))).toBe('32 / 4');
    // Two numbers too long for one line beside a building's name: the places stand under the count.
    const crowd = playing({ ...opened(), hive: { ...opened().hive, brood: 123456 } });
    expect([textOf(staff(crowd, 'workers').querySelector('.count')), textOf(staff(crowd, 'workers').querySelector('.of-caste'))]).toEqual(['123 456', 'of 16']);
  });

  it('sets which cells the builders raise first by one word of three, in their settings, refused the one set, and says on their row what is not the default', () => {
    const app = playing(working());
    const choice = () => set(app, 'builders').querySelector('.aim-row .choice')!;
    const atRest = () => textOf(staff(app, 'builders').querySelector('.of-caste'));
    const pressed = () => [...choice().querySelectorAll('button')].map((b) => [textOf(b), b.getAttribute('aria-pressed')]);
    expect(atRest()).toBe('builders');
    expect(choice().getAttribute('aria-label')).toBe('Priority · under the buildings');
    expect(pressed()).toEqual([['deposits', 'false'], ['front', 'false'], ['buildings', 'true']]);
    for (const [i, priority, word] of [[1, 'front', 'to the front'], [0, 'deposits', 'to deposits']] as const) {
      choice().querySelectorAll('button')[i]!.click();
      app.pass(16);
      expect(app.host.state.value.orders.priority).toBe(priority);
      expect(atRest()).toBe(word);
      expect(staff(app, 'builders').getAttribute('aria-label')).toContain(` · ${word}`);
    }
    expect(choice().getAttribute('aria-label')).toBe('Priority · deposits');
    expect(pressed()).toEqual([['deposits', 'true'], ['front', 'false'], ['buildings', 'false']]);
  });

  it('reads the priority in a session as the one word set', () => {
    const app = playing({ ...working(), orders: { ...working().orders, priority: 'front' } });
    set(app, 'builders');
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(16);
    const choice = entry(app, 'lodge').querySelector('.aim-row .choice')!;
    expect([textOf(choice), choice.getAttribute('aria-label')]).toEqual(['front', 'Priority · the front']);
  });
});
