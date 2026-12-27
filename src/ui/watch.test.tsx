// @vitest-environment happy-dom
/** The line over the map (#504): the hive's two views, and the front and the shell's unrest at a glance. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { falling, moverWords } from './Watch';
import { unrestReadout, advanceTo, distance, fallsIn, heartOf, initialState, shellOf, strikePlanOf, unstall, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld, army, broodOf, lastCell, raised } from '../engine/ground.test-helper';
import { D, fmt } from '../engine/num';
import { fallSpan, timer } from './format';

const MIN = 60_000;
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const seen = (s: GameState): GameState => acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 });

function draw(state: GameState, view = signal<View>('hive')) {
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(<App state={signal(state)} dispatch={() => {}} now={() => 0} view={view} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  redraw();
  const click = async (name: string) => {
    [...root.querySelectorAll('button')].find((b) => text(b) === name)!.click();
    await new Promise((done) => setTimeout(done));
    redraw();
  };
  return { root, view, click };
}

/** Lilith fallen in a session just ended, the hive tending on Gamaliel. */
const fell = (): GameState =>
  acted(advanceTo(acted(seen(lastCell()), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN }, { type: 'dismiss', at: 10 * MIN });

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the front over the map (#504)', () => {
  it('reads the front’s word alone while nothing is falling, on a shell that sends no surges', () => {
    const s = seen(initialState(5));
    expect(falling(s)).toBeNull();
    expect(text(draw(s).root.querySelector('.watch .stands'))).toBe('Holding');
  });

  it('counts the cells falling, with the time to the first of them', () => {
    const start = seen(initialState(3));
    const s = army({ ...start, hive: { ...start.hive, ...broodOf(40) } });
    const times = strikePlanOf(s).front.filter((c) => c.strike > c.recovery).map((c) => fallsIn(s.map.cells[c.key]!.hold.toNumber(), c.strike, c.recovery)!);
    expect(times.length).toBeGreaterThan(0);
    expect(falling(s)).toEqual({ n: times.length, next: Math.min(...times) });
    expect(text(draw(s).root.querySelector('.watch [data-slot="front"]'))).toContain(`${times.length} falling · next ${fallSpan(Math.min(...times))}`);
  });

  it('says what would move it once it is stalled, and not before (#525)', () => {
    const start = seen(initialState(5));
    const still = (s: GameState): GameState => ({ ...s, hive: { ...s.hive, played: 600 } });
    const read = (s: GameState) => text(draw(s).root.querySelector('.watch [data-slot="front"]'));
    expect(moverWords(start)).toBeNull();
    expect(read(still(start))).toBe('Stalled · raise the Armoury');
    const armed = raised({ ...start, hive: { ...start.hive, ...broodOf(40) } }, { armoury: 1 });
    const n = (unstall(armed) as { more: number }).more;
    expect(read(still(armed))).toBe(`Stalled · ${n} more soldiers`);
    expect(read(still({ ...armed, hive: { ...armed.hive, trained: { ...armed.hive.trained, soldiers: n - 1 } } }))).toBe('Stalled · 1 more soldier');
    // A cell falling, however slowly: its count and its time, as ever.
    expect(read(still({ ...armed, hive: { ...armed.hive, trained: { ...armed.hive.trained, soldiers: n } } }))).toMatch(/^Stalled · 1 falling · next /);
  });

  it('says the shell’s unrest, how many husks come and when, where it sends surges', () => {
    const s = seen(initialState(0, 'lilith'));
    const unrest = unrestReadout(s)!;
    expect(text(draw(s).root.querySelector('.watch [data-slot="unrest"]'))).toBe(`Unrest ${unrest.unrest} · a husk in ${timer(unrest.due)}, ${fmt(D(unrest.takes))} wax`);
  });
});

describe('the order to stop at the thorns (#563)', () => {
  it('is offered where the shell sends surges, and says the hive stands at them', () => {
    const plain = draw(seen(initialState(5)));
    expect(plain.root.querySelector('.watch .halt')).toBeNull();
    // A new hive has ground beside it as far from the heart as it has come, and may take that.
    const app = draw(seen(initialState(0, 'lilith')));
    const halt = () => app.root.querySelector('.watch .halt');
    expect(halt()?.getAttribute('aria-pressed')).toBe('false');
    const s = initialState(0, 'lilith');
    const shell = shellOf(s);
    const reached = Math.min(...Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').map((k) => distance(shell, k, heartOf(shell))));
    const all = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && distance(shell, k, heartOf(shell)) >= reached);
    const stopped = alsoHeld({ ...s, orders: { ...s.orders, halt: true } }, ...all);
    const there = draw(seen(stopped)).root;
    expect(text(there.querySelector('.watch [data-slot="front"]'))).toBe('At the thorns');
    expect(there.querySelector('.watch .halt')?.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('the hive’s two views (#504)', () => {
  it('offers no Tree before a shell has fallen, here or among the screens', () => {
    const { root } = draw(seen(initialState(5)));
    expect(root.querySelector('.watch .choice')).toBeNull();
  });

  it('puts the Tree in the map’s place with the panel and the line kept, and the map back again', async () => {
    const app = draw(fell());
    const pressed = () => [...app.root.querySelectorAll('.watch .choice button[aria-pressed="true"]')].map(text);
    expect([...app.root.querySelectorAll('.views button')].map(text)).not.toContain('Tree');
    expect(pressed()).toEqual(['Map']);
    const stands = text(app.root.querySelector('.watch .stands'));
    await app.click('Tree');
    expect(pressed()).toEqual(['Tree']);
    expect(app.root.querySelector('main.hive .shell-tree')).not.toBeNull();
    expect(app.root.querySelector('svg.map')).toBeNull();
    expect(app.root.querySelector('.column .panel')).not.toBeNull();
    expect(text(app.root.querySelector('.watch .stands'))).toBe(stands);
    // The hive is still the screen the strip marks.
    expect([...app.root.querySelectorAll('.views button[aria-pressed="true"]')].map(text)).toEqual(['Hive']);
    await app.click('Map');
    expect(app.root.querySelector('svg.map')).not.toBeNull();
    expect(app.root.querySelector('.shell-tree')).toBeNull();
  });
});
