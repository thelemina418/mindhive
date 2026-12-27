// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { depositReadout, honeyReadout, TUNING, type GameState } from '../engine/engine';
import { broodOf } from '../engine/ground.test-helper';
import { figure, figures, signed } from './figures';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';
import { cellsOf, rowsOn } from './pointing';
import { Rising } from './Rising';

/** Lilith opened, with two ×4 deposits and a ×8 held, and `brood` workers. */
function deposits(brood = 120): GameState {
  const s = opened('lilith');
  const cell = (key: string, y: 4 | 8) => ({ [key]: { ...s.map.cells[key]!, side: 'hive' as const, yield: y } });
  return { ...s, map: { ...s.map, cells: { ...s.map.cells, ...cell('1,0', 4), ...cell('0,1', 4), ...cell('1,-1', 8) } }, hive: { ...s.hive, ...broodOf(brood) } };
}

const group = (app: Playing) => app.root.querySelector('.panel > [aria-label="Honey"]')!;
const row = (app: Playing, y: 4 | 8) => group(app).querySelector(`[data-yield="${y}"]`)!;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Honey group (spec 09, Honey; The panel; #477)', () => {
  it('shows the honey whole: one bar of what is kept and what goes to wax, the numbers under it, and who crowds', () => {
    const app = playing(deposits());
    const h = honeyReadout(app.host.state.value);
    const bar = group(app).querySelector('.honey-bar')!;
    expect(bar.getAttribute('aria-label')).toBe(`Honey · ${figure(h.made)}/s · kept ${figure(h.kept)}/s · to wax ${figure(h.wax)}/s · with the ground full ${figure(h.ground)}/s · ${h.crowd} crowding`);
    expect(textOf(group(app).querySelector('.honey-line'))).toBe(`kept ${figure(h.kept)}/s wax ${figure(h.wax)}/s ground full ${figure(h.ground)}/s`.replace(/\/s (?=\w)/g, '/s'));
    expect(textOf(group(app).querySelector('.honey-places'))).toBe(`${h.crowd} crowding`);
    // More than every place makes: the bar's end is what is made, with a tick where the places' part ends.
    expect(bar.querySelector('.tick')).not.toBeNull();
    // On Propylaia, whose heart sends no husks, no word of wax.
    expect(group(playing(opened()))!.textContent).not.toContain('wax');
  });

  it('has a row a yield, with the comb that gains most next, raised for its workers at once', () => {
    const app = playing(deposits());
    const [eight, four] = depositReadout(app.host.state.value);
    expect(textOf(row(app, 8).querySelector('.staff'))).toBe('1 held');
    expect(textOf(row(app, 4).querySelector('.staff'))).toBe('2 heldeach');
    expect(textOf(row(app, 8).querySelector('.title'))).toBe('Deposits ×8 · comb 0');
    expect(textOf(row(app, 8).querySelector('.gain'))).toBe(`${signed(eight!.best.gain)}/s`);
    expect(textOf(row(app, 4).querySelector('.makes'))).toBe(`ground full ${signed(four!.best.full)}/s`);
    // Filled as an upgrade is while it gains; one that would lose for now is outlined alone.
    expect(row(app, 8).querySelector('.buy')!.hasAttribute('data-loses')).toBe(eight!.best.gain < 0);
    const roomy = playing(deposits(8));
    expect(depositReadout(roomy.host.state.value)[1]!.best.gain).toBeLessThan(0);
    expect(row(roomy, 4).querySelector('.buy')!.hasAttribute('data-loses')).toBe(true);
    app.click(row(app, 8).querySelector('.buy'));
    expect(app.host.state.value.combs).toEqual({ '1,-1': 1 });
    expect(textOf(row(app, 8).querySelector('.title'))).toBe('Deposits ×8 · comb 1');
  });

  it('opens every deposit of a yield with Each, each with its own comb and button', () => {
    const app = playing(deposits());
    expect(row(app, 8).querySelector('button.each')).toBeNull();
    const each = row(app, 4).querySelector('button.each')!;
    expect(row(app, 4).querySelector('.each-deposit')).toBeNull();
    app.click(each);
    expect(each.getAttribute('aria-expanded')).toBe('true');
    const rows = [...row(app, 4).querySelectorAll('.each-deposit > li')];
    expect(rows).toHaveLength(2);
    app.click(rows[1]!.querySelector('.buy'));
    expect(Object.keys(app.host.state.value.combs)).toEqual([depositReadout(deposits())[1]!.deposits[1]!.key]);
    // It stays open into a session, where the prices are read and nothing is pressed.
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: app.at() });
    app.pass(16);
    expect(row(app, 4).querySelectorAll('.each-deposit > li')).toHaveLength(2);
    expect(group(app).querySelectorAll('button')).toHaveLength(0);
  });

  it('says how many workers the ground has room for, and points at the cells with room (#512)', () => {
    const s = deposits(8);
    const app = playing(s);
    const held = Object.keys(s.map.cells).filter((key) => s.map.cells[key]!.side === 'hive');
    expect(textOf(group(app).querySelector('.honey-places'))).toBe(`room for ${held.length * TUNING.places.workers - 8} workers`);
    expect(group(app).querySelector('.honey-places')!.getAttribute('data-row')).toBe('room');
    // Eight workers fill two cells, and every other cell held has room.
    expect(cellsOf(s, 'room')).toHaveLength(held.length - 2);
    // Crowded ground has none.
    expect(cellsOf(deposits(), 'room')).toEqual([]);
  });

  it('points at its deposits on the map, and they at it', () => {
    const s = deposits();
    expect(cellsOf(s, 'deposits:4')).toEqual(['0,1', '1,0']);
    expect(cellsOf(s, 'deposit:1,0')).toEqual(['1,0']);
    expect(rowsOn(s, '1,-1')).toContain('deposits:8');
    expect(rowsOn(s, '1,-1')).not.toContain('deposits:4');
  });
});

describe('a click on the map (spec 09, The panel; #477)', () => {
  it('selects, and never spends or places: on a deposit, a building, a free cell or one of the shell’s', () => {
    const app = playing({ ...deposits(), honey: deposits().honey.add(1e9) });
    const dispatch = vi.spyOn(app.host, 'dispatch');
    const before = app.host.state.value;
    for (const key of ['0,0', '1,0', '1,-1', '2,0', '2,-1']) {
      app.click(app.root.querySelector(`svg.map [data-cell="${key}"]`));
      expect(app.selected.value, key).toBe(key);
    }
    expect(dispatch).not.toHaveBeenCalled();
    const { honey, buildings, combs, orders, hive } = app.host.state.value;
    expect({ honey, buildings, combs, orders, trained: hive.trained }).toEqual({ honey: before.honey, buildings: before.buildings, combs: before.combs, orders: before.orders, trained: before.hive.trained });
  });
});

describe('a number that rises (spec 09, The panel; #477)', () => {
  it('is written up once when it goes up in tending; not when it falls, nor in a session', () => {
    const root = document.createElement('div');
    const draw = (of: number, live = true) => {
      render(<Rising of={of} live={live}>{of}</Rising>, root);
      return root.querySelector('b')!;
    };
    const first = draw(2);
    expect(first.className).toBe('');
    expect(draw(1)).toBe(first);
    const up = draw(3);
    expect(up.className).toBe('rising');
    expect(up).not.toBe(first);
    // Drawn again unmoved, it is the same mark, so nothing plays twice.
    expect(draw(3)).toBe(up);
    expect(draw(9, false)).toBe(up);
  });

  it('writes amounts to three figures, more where two would read alike, and signs a gain', () => {
    expect([figure(4.271), figure(0.9333), figure(1204), figure(1.234e6)]).toEqual(['4.27', '0.933', '1\u2009204', '1.23e6']);
    expect(figures(10.01, 10.02)).toEqual(['10.01', '10.02']);
    expect([signed(0.83), signed(-0.3), signed(0)]).toEqual(['+0.83', '−0.3', '+0']);
  });
});
