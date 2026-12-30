// @vitest-environment happy-dom
/** The line over the map (#504): the hive's two views, and the front and the shell's unrest at a glance. */
import { BEGUN } from './panel-play.test-helper';
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { falling, moverWords } from './Watch';
import { unrestReadout, unrestTop, advanceTo, distance, fallsIn, heartOf, initialState, shellOf, strikePlanOf, unstall, type GameState, type Limit } from '../engine/engine';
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
    [...root.querySelectorAll('button')].find((b) => text(b) === name || b.getAttribute('aria-label') === name)!.click();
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
    const still = (s: GameState): GameState => ({ ...s, history: BEGUN, hive: { ...s.hive, played: 600 } });
    const read = (s: GameState) => text(draw(s).root.querySelector('.watch [data-slot="front"]'));
    expect(moverWords(start)).toBeNull();
    expect(read(still(start))).toBe('Stalled · raise the Armoury');
    // Not in a new game's first session, before there is a panel to raise it in (#668).
    expect(read({ ...still(start), history: [] })).toBe('Stalled');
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
    const line = draw(s).root.querySelector('.watch [data-slot="unrest"]')!;
    expect(text(line.querySelector('.visually-hidden'))).toBe(`Unrest ${unrest.unrest} · a husk in ${timer(unrest.due)}, ${fmt(D(unrest.takes))} wax`);
    // Seen, it is three marks, each with its number: the unrest, the time to the surge, and what a husk takes with how many come.
    expect([...line.querySelectorAll('.marks > *')].map(text)).toEqual([String(unrest.unrest), timer(unrest.due), `${fmt(D(unrest.takes))} ×${unrest.size}`]);
    expect(line.querySelectorAll('.marks svg')).toHaveLength(3);
  });

  it('fills the ring as the surge comes nearer', () => {
    const through = (next: number): number => {
      const s = seen(initialState(0, 'lilith'));
      const root = draw({ ...s, husks: { ...s.husks, next } }).root;
      return Number(root.querySelector('.surge .come')!.getAttribute('stroke-dasharray')!.split(' ')[0]);
    };
    const { every } = unrestReadout(seen(initialState(0, 'lilith')))!;
    expect(through(every)).toBe(0);
    expect(through(every / 4)).toBeCloseTo(0.75, 2);
  });
});

describe('the limit on unrest (#563, #580)', () => {
  it('is offered where the shell sends surges, and says the hive stands at them', () => {
    const plain = draw(seen(initialState(5)));
    expect(plain.root.querySelector('.watch .limit')).toBeNull();
    // A new hive has ground beside it as far from the heart as it has come, and may take that.
    const app = draw(seen(initialState(0, 'lilith')));
    const halt = () => app.root.querySelector('.watch .limit button');
    expect(halt()?.getAttribute('aria-pressed')).toBe('false');
    const s = initialState(0, 'lilith');
    const shell = shellOf(s);
    const reached = Math.min(...Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').map((k) => distance(shell, k, heartOf(shell))));
    const all = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && distance(shell, k, heartOf(shell)) >= reached);
    const stopped = alsoHeld({ ...s, orders: { ...s.orders, limit: 'thorns' } }, ...all);
    const there = draw(seen(stopped)).root;
    expect(text(there.querySelector('.watch [data-slot="front"]'))).toBe('At the thorns');
    expect(there.querySelector('.watch .limit button')?.getAttribute('aria-pressed')).toBe('true');
    const numbered = draw(seen({ ...stopped, orders: { ...stopped.orders, limit: 0 } })).root;
    expect(text(numbered.querySelector('.watch [data-slot="front"]'))).toBe('At the limit');
  });

  it('takes a number from the unrest now to the most there can be, and always reads the limit set', () => {
    const s = seen(initialState(0, 'lilith'));
    const choice = (limit: Limit) => {
      const select = draw({ ...s, orders: { ...s.orders, limit } }).root.querySelector<HTMLSelectElement>('.watch .limit select')!;
      return { options: [...select.options].map(text), reads: text(select.selectedOptions[0]) };
    };
    const top = unrestTop(s);
    expect(choice(null).options).toEqual(['any unrest', ...Array.from({ length: top + 1 }, (_, n) => `unrest to ${n}`)]);
    expect([choice(null).reads, choice('thorns').reads, choice(3).reads, choice(top + 4).reads]).toEqual(['any unrest', 'unrest at 0', 'unrest to 3', `unrest to ${top + 4}`]);
    // A session reads it after the aim.
    const session = (limit: Limit) => text(draw(acted({ ...s, orders: { ...s.orders, limit } }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 })).root.querySelector('.watch .aim b'));
    expect([session(null), session('thorns'), session(3)]).toEqual(['wide', 'wide, stops at thorns', 'wide, unrest to 3']);
  });
});

describe('the places on the line over the map (#504, #648)', () => {
  it('offers no crossroads before a shell has fallen, here or among the screens', () => {
    const { root } = draw(seen(initialState(5)));
    expect(root.querySelector('.watch .hive-slots')).toBeNull();
  });

  it('puts the crossroads in the map’s place and the panel’s, the line kept, and the map back again', async () => {
    const app = draw(fell());
    const pressed = () => [...app.root.querySelectorAll('.watch .slot[aria-pressed="true"]')].map((b) => b.getAttribute('aria-label'));
    expect([...app.root.querySelectorAll('.views button')].map(text)).not.toContain('Crossroads');
    expect(pressed()).toEqual(['The hive at Galleria, playing']);
    const stands = text(app.root.querySelector('.watch .stands'));
    await app.click('Crossroads');
    expect(pressed()).toEqual(['Crossroads']);
    expect(app.root.querySelector('main.hive .crossroads-shell')).not.toBeNull();
    expect(app.root.querySelector('svg.map')).toBeNull();
    expect(app.root.querySelector('.column')).toBeNull(); // The page may be about the other hive (#650).
    // The line there is the page's title: what is about the map is gone from it (#591), and back with the map.
    expect(text(app.root.querySelector('.watch'))).toBe('Crossroads');
    // The hive is still the screen the strip marks.
    expect([...app.root.querySelectorAll('.views button[aria-pressed="true"]')].map(text)).toEqual(['Hive']);
    await app.click('The hive at Galleria, playing');
    expect(text(app.root.querySelector('.watch .stands'))).toBe(stands);
    expect(app.root.querySelector('svg.map')).not.toBeNull();
    expect(app.root.querySelector('.column .panel')).not.toBeNull();
    expect(app.root.querySelector('.crossroads-shell')).toBeNull();
  });
});
