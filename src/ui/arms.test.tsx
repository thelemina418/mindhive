// @vitest-environment happy-dom
import { signal } from '@preact/signals';
import { render } from 'preact';
import { afterEach, describe, expect, it } from 'vitest';
import { CLASSES, classOf, fullShellHold, grimoireEntries, heartOf, isOpen, leverReadout, magics, neighbours, shellById, shellOf, strikePlanOf, strikes, TUNING, type GameState, type ShellId } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld, broodOf, raised, trained } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { Marks } from './GrimoireMarks';
import { inspection, inspectorLines } from './inspect';
import { planetInspection } from './inspectPlanet';
import { closedBy, readMap, spoken } from './mapReading';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';
import { PlannedPlanet } from './PlannedPlanet';
import { cellsOf, rowsOn } from './pointing';
import { motionOf, workOf } from './work';

/** The Grimoire's pages listed. */
const listedPages = (s: GameState): string[] => grimoireEntries(s).map((e) => e.concept);

/** The planner's lines for the Moon, on `shell` with `hours` of it practised. */
const planned = (state: GameState, hours: number): string => {
  const el = document.createElement('div');
  render(<PlannedPlanet state={{ ...state, planetTime: { Moon: hours * 3600 } }} planet="Moon" minutes={25} writing={signal<string | null>(null)} onOwn={() => {}} />, el);
  return textOf(el)!;
};

/** The two arms on screen (spec 09, The two arms; #482): the Shrine's row, the shell's classes of ground, magic on a cell and a cell worn open. */

const GAMALIEL = shellById('gamaliel');
const SHELL_HEART = heartOf(GAMALIEL);
/** Ground on Gamaliel up to its Veiled above and its Stone ground below. */
const RIM = ['2,-1', '2,-2', '1,1', '0,2', '3,-2', '3,-3', '1,2', '0,3', '1,3', '0,4', '4,-3', '4,-4'];

/** Gamaliel with its rim held, the Shrine at level 2 and the bees of both arms, set by hand. */
const armed = (arms: { soldiers?: number; melissae?: number } = { soldiers: 6, melissae: 12 }): GameState => {
  const s = opened('gamaliel');
  // The two powers of a hive that beats the shell's cells: each arm × 9.
  return { ...trained(raised(alsoHeld({ ...s, hive: { ...s.hive, ...broodOf(120) } }, ...RIM), { shrine: 2, armoury: 2 }), arms), queen: { ...s.queen, Mars: 2, Moon: 2 } };
};
const holding = (s: GameState, key: string, hold: number): GameState => ({ ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(hold) } } } });
/** A cell of the shell's one past the front. */
const deeper = (s: GameState): string => strikePlanOf(s).deep[0]!.key;
const cell = (app: Playing, key: string) => app.root.querySelector(`svg.map [data-cell="${key}"]`)!;
const entry = (app: Playing) => app.root.querySelector('.panel [data-building="shrine"]');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Shrine in the panel', () => {
  it('has its row from Gamaliel on, last of the buildings, and none before it', () => {
    for (const shell of ['propylaia', 'lilith'] as ShellId[]) {
      const app = playing(opened(shell));
      expect(entry(app), shell).toBeNull();
      expect(app.root.querySelectorAll('svg.map [data-grain], svg.map [data-class]'), shell).toHaveLength(0);
      document.body.innerHTML = '';
    }
    const app = playing(opened('gamaliel'));
    expect([...app.root.querySelectorAll('.panel .lever')].at(-1)).toBe(entry(app));
    expect(textOf(entry(app)!.querySelector('.lever-row .name'))).toBe('Shrine');
  });

  it('reads the magic made, takes a want and a bee in the queue, and says how many `All` is where that is fewer than its room', () => {
    const s = armed();
    const app = playing(s);
    const r = leverReadout(s).find((x) => x.kind === 'shrine')!;
    expect(textOf(entry(app)!.querySelector('.makes'))).toMatch(/^magic [\d.]+\/s$/);
    expect(entry(app)!.querySelector('.staff')!.getAttribute('aria-label')).toBe(`Melissae · 12 · room ${r.room} · wanted All`);
    app.click(entry(app)!.querySelector('button.staff'));
    expect(entry(app)!.querySelector('[aria-label="All the melissae there is room for"]')).not.toBeNull();
    app.click(app.button('Add a melissa to the training queue'));
    expect(app.host.state.value.orders.queue).toEqual(['melissae']);
    app.click(app.button('Want fewer melissae'));
    expect(app.host.state.value.orders.wants.melissae).toBe(r.room! - 1);
    // One cell of the shell's on the front: `All` is two for it, and more room adds none.
    const few = { ...armed(), hive: { ...armed().hive, brood: 40 } };
    const wide = playing(raised(few, { shrine: 12 }));
    const front = strikePlanOf(few).front.length;
    wide.click(entry(wide)!.querySelector('button.staff'));
    expect(textOf(entry(wide)!.querySelector('.caste-notes'))).toContain(`All is ${TUNING.magic.all * front} now, as the front has work for. Set a number to have more`);
    // Leaving `All` for a number sends no bee back: twelve there, where the front has work for fewer (#514).
    expect(wide.host.state.value.hive.trained.melissae).toBe(12);
    wide.click(entry(wide)!.querySelector('[aria-label="All the melissae the front has work for"]'));
    expect([wide.host.state.value.orders.wants.melissae, wide.host.state.value.hive.trained.melissae]).toEqual([12, 12]);
  });
});

describe('the Moon’s practice in the session planner', () => {
  it('waits before the Shrine is met, and names it once it is: its levels, and what the session strengthens', () => {
    for (const shell of ['propylaia', 'lilith'] as ShellId[]) {
      expect(planned(opened(shell), 4.5), shell).toContain('3 free levels wait');
      expect(planned(opened(shell), 4.5), shell).toContain('nothing yet: its building comes on a later shell');
      expect(planned(opened(shell), 4.5), shell).not.toMatch(/shrine/i);
    }
    const s = opened('gamaliel');
    expect(planned(s, 4.5)).toContain('Shrine 0 + 3');
    expect(planned(s, 4.5)).toContain('magic, once the Shrine is raised');
    expect(planned(raised(s, { shrine: 2 }), 4.5)).toMatch(/magic: the Shrine works at 2 \+ 4/);
  });

  it('is on the planet’s card as levels of the Shrine, from Gamaliel on', () => {
    const at = (shell: ShellId) => planetInspection({ ...opened(shell), planetTime: { Moon: 4.5 * 3600 } }, 'Moon').facts;
    expect(at('lilith')).toEqual([]);
    expect(at('gamaliel')).toEqual([{ label: 'Free levels', value: 'Shrine + 3' }]);
  });
});

describe('the shell’s classes of ground on the map', () => {
  it('are a grain in the shell’s ground on every cell of the shell’s but the Plain, under every mark, and gone from a cell once it is the hive’s', () => {
    const s = armed();
    const app = playing(s);
    const grains = [...app.root.querySelectorAll('svg.map [data-grain]')].map((g) => g.getAttribute('data-grain'));
    const classed = Object.entries(s.map.cells).filter(([, c]) => c.side === 'shell').map(([key]) => classOf(GAMALIEL, key));
    expect(grains.sort()).toEqual(classed.filter((c) => c !== 'plain').sort());
    // In the grounds, which are drawn before the cells' marks.
    expect(app.root.querySelectorAll('svg.map .grounds [data-grain]')).toHaveLength(grains.length);
    for (const [key, c] of Object.entries(s.map.cells)) expect(cell(app, key).getAttribute('data-class'), key).toBe(c.side === 'shell' ? classOf(GAMALIEL, key) : null);
  });

  it('are said in a cell’s name and on its card: `Veiled · turns 90% of strike, none of magic`', () => {
    const s = armed();
    expect(inspection(s, '7,-5').ground).toBe('Veiled · turns 90% of strike, none of magic');
    expect(inspection(s, '3,5').ground).toBe('Stone · turns none of strike, 90% of magic');
    expect(inspection(s, SHELL_HEART).ground).toBe('Guarded · turns 50% of both');
    expect(inspection(s, '0,0').ground).toBeUndefined();
    expect(spoken(s, readMap(s), '7,-5')).toContain(' · veiled, turns 90% of strike, none of magic');
    const lilith = opened('lilith');
    expect(inspection(lilith, heartOf(shellById('lilith'))).ground).toBeUndefined();
    const app = playing(s);
    app.click(cell(app, '7,-5'));
    expect(textOf(app.root.querySelector('.inspector-ground'))).toBe('Veiled · turns 90% of strike, none of magic');
  });

  it('are explained in the Grimoire once met: a mark and what it turns for each class, and on the Shrine’s page the crescent, magic’s dashes and a cell worn open', () => {
    const pageOf = (page: 'Class' | 'Shrine', s: GameState) => {
      const el = document.createElement('div');
      render(<Marks page={page} state={s} />, el);
      return el;
    };
    for (const shell of ['propylaia', 'lilith'] as ShellId[]) expect(listedPages(opened(shell)), shell).not.toContain('Class');
    const s = opened('gamaliel');
    expect(listedPages(s)).toEqual(expect.arrayContaining(['Class', 'Shrine']));
    expect([...pageOf('Class', s).querySelectorAll('.entry-mark .name')].map(textOf)).toEqual(CLASSES.map((c) => c[0]!.toUpperCase() + c.slice(1)));
    expect([...pageOf('Class', s).querySelectorAll('[data-grain]')].map((g) => g.getAttribute('data-grain'))).toEqual(CLASSES.filter((c) => c !== 'plain'));
    // No two classes are drawn alike.
    expect(new Set([...pageOf('Class', s).querySelectorAll('.entry-mark svg')].map((g) => g.innerHTML)).size).toBe(CLASSES.length);
    for (const mark of ['.bee.melissa', '.crosshair', '.opened']) expect(pageOf('Shrine', s).querySelector(mark), mark).not.toBeNull();
  });
});

describe('magic on a cell of the shell’s', () => {
  it('counts with the strike toward its fall, as far as its crosshair closes', () => {
    const s = armed();
    const map = readMap(s);
    const both = strikePlanOf(s).front.find((c) => c.strike > 0 && c.magic > 0)!;
    const c = map.cells.get(both.key)!;
    expect([c.strike, c.magic]).toEqual([both.strike, both.magic]);
    expect(c.struck!.closed).toBe(closedBy(fullShellHold(shellOf(s), both.key).toNumber(), both.strike + both.magic - both.recovery));
    const app = playing(s);
    expect(cell(app, both.key).querySelector('.traces')!.getAttribute('data-closed')).toBe(String(c.struck!.closed));
    expect(cell(app, both.key).querySelector('.crosshair .hairs')).not.toBeNull();
    expect(cell(app, both.key).getAttribute('data-magic')).toBe('true');
  });

  it('alone closes a crosshair with no soldier beside the cell: a cell past the front is worked on, not struck', () => {
    const s = armed({ melissae: 60 });
    const [only] = Object.keys(magics(s));
    const app = playing(s);
    expect(cell(app, only!).hasAttribute('data-struck')).toBe(false);
    expect(app.root.querySelector(`svg.map .bee.soldier[data-strikes="${only}"]`)).toBeNull();
    expect(cell(app, only!).querySelector('.crosshair')).not.toBeNull();
    expect(spoken(s, readMap(s), only!)).toMatch(/worked on, (holding|falls in .+) · melissae working magic on it 8 of 8/);
  });

  it('is read on the card: the magic beside the strike, and its melissae against their places', () => {
    const s = armed();
    const both = strikePlanOf(s).front.find((c) => c.strike > 0 && c.magic > 0)!;
    const lines = inspectorLines(s, both.key).join('\n');
    expect(lines).toMatch(/^Strike · /m);
    expect(lines).toMatch(/^Magic · /m);
    expect(lines).toMatch(/^Melissae · \d+ of 8(, \d+ crowding)? · edges \d+ of 4/m);
    expect(inspection(s, both.key).facts.length).toBeLessThanOrEqual(4);
  });

  it('is what the melissae’s row points at, and the Shrine’s row at the Heart, where they stand and work', () => {
    const s = armed();
    expect(cellsOf(s, 'melissae')).toEqual(Object.keys(magics(s)).sort());
    expect(cellsOf(s, 'soldiers')).toEqual(Object.keys(strikes(s)).sort());
    expect(cellsOf(s, 'building:shrine')).toEqual(['0,0']);
    expect(rowsOn(s, Object.keys(magics(s))[0]!)).toContain('melissae');
    expect(readMap(s).posts.get('0,0')!.melissa).toBe(12);
    const focus = acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
    const melissa = { caste: 'melissa', edge: null, path: [] };
    expect(motionOf(workOf(focus), { ...melissa, post: '0,0' })).toBe('swell');
    expect(workOf(s)).toBeNull();
  });
});

describe('a cell worn open', () => {
  it('is ringed in honey with no grain and no trace, and says the hive takes it when it touches it', () => {
    const key = deeper(armed());
    const s = holding(armed(), key, 0);
    expect(isOpen(s, key)).toBe(true);
    const app = playing(s);
    expect(cell(app, key).querySelectorAll('.opened')).toHaveLength(1);
    expect(cell(app, key).querySelector('.traces')).toBeNull();
    expect(cell(app, key).hasAttribute('data-open')).toBe(true);
    expect(cell(app, key).hasAttribute('data-class')).toBe(false);
    expect(spoken(s, readMap(s), key)).toContain('open, taken when the hive touches it');
    expect(inspectorLines(s, key).join('\n')).toContain('open · taken when the hive touches it');
    // It neither touches the hive yet, nor is anyone sent to it.
    expect(neighbours(GAMALIEL, key).some((n) => s.map.cells[n]?.side === 'hive')).toBe(false);
    expect(magics(s)[key]).toBeUndefined();
  });
});
