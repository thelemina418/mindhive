// @vitest-environment happy-dom
/** The hive by keyboard (spec 02, Keys; #524), drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { beelineReadout, buildingsHere, demonReadings, depthOf, HEART, heartOf, shellOf, strikePlanOf, type GameState } from '../engine/engine';
import { untimedSession } from '../engine/climb.test-helper';
import { D } from '../engine/num';
import { nextStop, readKey, stopsOf, type Pressed } from './hiveKeys';
import { toward } from './panelKeys';
import { opened, playing as drawn, type Playing } from './panel-play.test-helper';
import { busy } from './pointing.test-helper';

/** The App drawn, and taken down after the test: its keys are the document's. */
const up: Playing[] = [];
const playing = (state: GameState): Playing => {
  const app = drawn(state);
  up.push(app);
  return app;
};
const settle = () => new Promise((r) => setTimeout(r, 0));
/** A key pressed where focus is, as a browser sends it, and whether it was used. */
async function press(app: Playing, key: string, more: KeyboardEventInit = {}): Promise<boolean> {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
  (document.activeElement ?? document.body).dispatchEvent(e);
  await settle();
  app.pass(16);
  return e.defaultPrevented;
}
const at = () => document.activeElement?.getAttribute('data-cell') ?? null;
const map = (app: Playing) => app.root.querySelector('svg.map')!;
const width = (app: Playing) => Number(map(app).getAttribute('viewBox')!.split(' ')[2]);
const sheet = () => document.querySelector('.keys');
const beeline = (app: Playing) => app.host.state.value.orders.beeline?.cells ?? [];
const levels = (app: Playing) => buildingsHere(app.host.state.value).map((b) => app.host.state.value.buildings[b].level);
/** Lilith's ground with honey for whatever is asked of it, no arms at work. */
const rich = (): GameState => ({ ...busy(), honey: D(1e9) });
const focusing = (): Playing => {
  const app = playing({ ...rich(), habits: opened().habits });
  app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: app.at() });
  app.pass(16);
  return app;
};

afterEach(async () => {
  for (const app of up.splice(0)) render(null, app.root);
  document.body.innerHTML = '';
  // An app's last effects, and the focus a dialog gives back, run after its frame: before the next test's.
  await new Promise((r) => setTimeout(r, 60));
});

describe('reading a key', () => {
  const key = (k: string, more: Partial<Pressed> = {}): Pressed => ({ key: k, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, repeat: false, ...more });

  it('leaves the browser every key held with Ctrl, Alt or Meta', () => {
    for (const held of ['ctrlKey', 'altKey', 'metaKey'] as const) for (const k of ['ArrowLeft', 'h', 'f', 'd', '+', '-', '0', 'b', '1', '?']) expect(readKey(key(k, { [held]: true }), true), `${held} ${k}`).toBeNull();
  });

  it('reads the arrows alone with the single keys off', () => {
    expect(readKey(key('ArrowUp'), false)).toEqual({ act: 'walk', arrow: 'ArrowUp' });
    for (const k of ['h', 'f', 'd', '+', '-', '0', 'b', '1', '?']) expect(readKey(key(k), false), k).toBeNull();
  });

  it('held down, walks, zooms and jumps on, and never raises, draws or opens again', () => {
    for (const k of ['ArrowUp', '+', '-', 'd']) expect(readKey(key(k, { repeat: true }), true), k).not.toBeNull();
    for (const k of ['b', '1', '?']) expect(readKey(key(k, { repeat: true }), true), k).toBeNull();
  });

  it('goes round its stops either way, from the first or the last when on none', () => {
    const stops = ['a', 'b', 'c'];
    expect([nextStop(stops, null, false), nextStop(stops, 'a', false), nextStop(stops, 'c', false)]).toEqual(['a', 'b', 'a']);
    expect([nextStop(stops, null, true), nextStop(stops, 'a', true), nextStop(stops, 'c', true)]).toEqual(['c', 'c', 'b']);
    expect(nextStop([], 'a', false)).toBeNull();
  });
});

describe('the keys of the hive screen', () => {
  it('an arrow walks the map from its stop, though focus is on no cell', async () => {
    const app = playing(rich());
    expect(await press(app, 'ArrowRight')).toBe(true);
    expect(at()).toBe('1,0');
  });

  it('h goes to the Heart, then the shell’s', async () => {
    const app = playing(rich());
    await press(app, 'h');
    expect(at()).toBe(HEART);
    await press(app, 'h');
    expect(at()).toBe(heartOf(shellOf(rich())));
  });

  it('f goes along the front in the aim’s order, and Shift f back', async () => {
    const app = playing(rich());
    const front = strikePlanOf(app.host.state.value).front.map((c) => c.key);
    expect(front.length).toBeGreaterThan(1);
    await press(app, 'f');
    expect(at()).toBe(front[0]);
    await press(app, 'f');
    expect(at()).toBe(front[1]);
    await press(app, 'F', { shiftKey: true });
    expect(at()).toBe(front[0]);
  });

  it('d goes to the shell’s next demon standing, the shallowest first', async () => {
    const app = playing(rich());
    const s = app.host.state.value;
    const stops = stopsOf(s, 'demon');
    expect(new Set(stops)).toEqual(new Set(demonReadings(s).map((d) => d.key)));
    const depths = stops.map((k) => depthOf(shellOf(s), k));
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
    await press(app, 'd');
    expect(at()).toBe(stops[0]);
    expect(app.root.querySelector('.inspector')?.textContent).toContain('demon');
  });

  it('+ and - bring the map closer and further, and 0 shows the whole of it', async () => {
    const app = playing(rich());
    const whole = width(app);
    const settled = async () => {
      for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 10));
      app.pass(16);
    };
    await press(app, '+');
    await settled();
    const close = width(app);
    expect(close).toBeLessThan(whole);
    await press(app, '+');
    await press(app, '-');
    await settled();
    expect(width(app)).toBeCloseTo(close, 0);
    await press(app, '0');
    await settled();
    expect(width(app)).toBeCloseTo(whole, 0);
  });

  it('b draws the beeline to the cell the Inspector reads, and clears it', async () => {
    const app = playing(rich());
    expect(await press(app, 'b')).toBe(true);
    expect(beeline(app)).toEqual([]);
    await press(app, 'd');
    await press(app, 'b');
    expect(beeline(app).at(-1)).toBe(at());
    expect(beelineReadout(app.host.state.value)).not.toBeNull();
    await press(app, 'b');
    expect(beeline(app)).toEqual([]);
  });

  it('a digit raises that building of the panel', async () => {
    const app = playing(rich());
    const was = levels(app);
    await press(app, '2');
    expect(levels(app)).toEqual(was.map((l, i) => (i === 1 ? l + 1 : l)));
    expect(await press(app, '9')).toBe(false);
  });

  it('? opens the sheet that lists them, as the map’s Keys does, and Escape closes it', async () => {
    const app = playing(rich());
    await press(app, '?');
    expect(sheet()?.querySelector('h2')?.textContent).toBe('Keys');
    const raise = [...sheet()!.querySelectorAll('dl > div')].find((d) => d.textContent?.includes('Raise'))!;
    expect([...raise.querySelectorAll('kbd')].map((k) => k.textContent)).toEqual(buildingsHere(app.host.state.value).map((_, i) => String(i + 1)));
    await press(app, 'Escape');
    expect(sheet()).toBeNull();
    app.click([...app.root.querySelectorAll('.map-tools button')].find((b) => b.textContent?.trim() === 'Keys'));
    await settle();
    expect(sheet()).not.toBeNull();
  });
});

describe('the panel and the Tree by keyboard (#556)', () => {
  const box = (left: number, top: number, width = 10, height = 10) => ({ left, top, right: left + width, bottom: top + height });
  const inPanel = () => document.activeElement?.closest('.panel') !== null && document.activeElement !== document.body;

  it('an arrow goes to the nearest control that way, one in line before a nearer one aside, and nowhere past the last', () => {
    const boxes = [box(0, 0), box(100, 0), box(100, 20), box(80, 24)];
    expect(toward(boxes, box(100, 0), 'ArrowDown')).toBe(2);
    expect(toward(boxes, box(0, 0), 'ArrowRight')).toBe(1);
    expect(toward(boxes, box(100, 20), 'ArrowUp')).toBe(1);
    expect(toward(boxes, box(100, 0), 'ArrowRight')).toBe(-1);
  });

  it('p goes to the panel and back to the cell it left, and Escape leaves it too', async () => {
    const app = playing(rich());
    await press(app, 'd');
    const was = at();
    await press(app, 'p');
    expect(inPanel()).toBe(true);
    const control = document.activeElement;
    await press(app, 'p');
    expect(at()).toBe(was);
    // Back to the control it left.
    await press(app, 'p');
    expect(document.activeElement).toBe(control);
    await press(app, 'Escape');
    await new Promise((r) => setTimeout(r, 40));
    expect(at()).toBe(was);
    expect(await press(app, 'Escape')).toBe(false);
  });

  it('c opens the crossroads on its first control, and m goes back to the map; before the first shell falls there is none', async () => {
    const early = playing(rich());
    expect(await press(early, 'c')).toBe(false);
    render(null, early.root);
    const s = rich();
    const app = playing({ ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } });
    // A session ended, as one is before any shell falls: the first brings the other screens.
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: null, minutes: 10, at: app.at() });
    app.pass(10 * 60_000);
    app.host.dispatch({ type: 'endFocus', at: app.at() });
    app.host.dispatch({ type: 'dismiss', at: app.at() });
    app.pass(16);
    await press(app, 'c');
    await new Promise((r) => setTimeout(r, 40));
    expect(document.activeElement).toBe(app.root.querySelector('.crossroads-page button'));
    await press(app, 'm');
    await new Promise((r) => setTimeout(r, 40));
    expect(app.root.querySelector('.crossroads-page')).toBeNull();
    expect(at()).not.toBeNull();
  });
});

describe('the keys that go somewhere (#650)', () => {
  /** A shell passed and a session in the history: the crossroads, the Almanac and the Grimoire all there. */
  const after = (): GameState => {
    const s = rich();
    return { ...s, history: untimedSession(s, 0, 10 * 60_000).history, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } };
  };
  const fell = () => playing(after());
  const go = async (app: Playing, ...keys: readonly (readonly [string, KeyboardEventInit?])[]) => {
    const seen: string[] = [];
    for (const [key, more] of keys) {
      await press(app, key, more);
      await new Promise((r) => setTimeout(r, 40));
      seen.push(app.view.value);
    }
    return seen;
  };
  const back: KeyboardEventInit = { shiftKey: true };

  it('e goes round the screens, from any of them, and Shift the other way', async () => {
    const app = fell();
    expect(await go(app, ['e'], ['e'], ['e'], ['E', back], ['E', back])).toEqual(['almanac', 'grimoire', 'hive', 'grimoire', 'almanac']);
    expect(document.activeElement?.textContent).toBe('Almanac');
    expect(await go(app, ['m'])).toEqual(['hive']);
    expect(at()).not.toBeNull();
  });

  it('q goes round the crossroads and the hive, and c to the crossroads from any screen', async () => {
    const app = fell();
    expect(await go(app, ['q'], ['q'], ['e'], ['c'], ['c'], ['e'], ['q'])).toEqual(['crossroads', 'hive', 'almanac', 'crossroads', 'hive', 'almanac', 'crossroads']);
    expect(document.activeElement).toBe(app.root.querySelector('.crossroads-page button'));
  });

  it('a comma opens the Settings, and ? the keys, on any screen', async () => {
    const app = fell();
    await go(app, ['e'], [',']);
    expect(document.querySelector('.settings')).not.toBeNull();
    // Behind an open sheet no key goes anywhere.
    expect(await go(app, ['e'])).toEqual(['almanac']);
    await press(app, 'Escape');
    await press(app, '?');
    expect(sheet()!.textContent).toMatch(/Round the crossroads and the hives/);
  });

  it('none goes to what is not disclosed, and none of them draws or raises', async () => {
    const app = playing(rich());
    await press(app, 'd');
    for (const k of ['q', 'e', 'c']) expect(await press(app, k), k).toBe(false);
    expect([app.view.value, beeline(app)]).toEqual(['hive', []]);
    await press(app, '?');
    expect(sheet()!.textContent).not.toMatch(/crossroads and the hives|Grimoire/);
  });

  it('at the crossroads a digit raises nothing and p goes nowhere: the panel is not there', async () => {
    const app = fell();
    await go(app, ['c']);
    const was = levels(app);
    expect([await press(app, '1'), await press(app, 'p')]).toEqual([false, false]);
    expect(levels(app)).toEqual(was);
  });
});

describe('when no key acts', () => {
  const quiet = ['ArrowRight', 'h', 'f', 'd', '+', '0', 'b', '1', '2'];

  it('while a dialog is open', async () => {
    const app = playing(rich());
    await press(app, '?');
    const was = [levels(app), width(app)];
    for (const k of quiet) expect(await press(app, k), k).toBe(false);
    expect([levels(app), width(app), at()]).toEqual([...was, null]);
  });

  it('in a field typed into; a slider keeps its arrows alone', async () => {
    const app = playing(rich());
    const field = document.createElement('input');
    document.body.append(field);
    field.focus();
    for (const k of quiet) expect(await press(app, k), k).toBe(false);
    field.type = 'range';
    expect(await press(app, 'ArrowRight')).toBe(false);
    expect(await press(app, 'h')).toBe(true);
    expect(at()).toBe(HEART);
  });

  it('on a key a focused control has used', async () => {
    const app = playing(rich());
    const control = document.createElement('button');
    control.addEventListener('keydown', (e) => e.preventDefault());
    document.body.append(control);
    control.focus();
    await press(app, 'h');
    expect(document.activeElement).toBe(control);
  });

  it('with the single keys turned off, on the sheet: the arrows stay', async () => {
    const app = playing(rich());
    await press(app, '?');
    app.click(sheet()!.querySelector('.keys-foot button'));
    expect(app.host.state.value.keys).toBe(false);
    await press(app, 'Escape');
    for (const k of quiet.slice(1)) expect(await press(app, k), k).toBe(false);
    expect(await press(app, 'ArrowRight')).toBe(true);
    expect(at()).not.toBeNull();
  });

  it('on the hive in a session: the map is still read, and nothing is raised or drawn', async () => {
    const app = focusing();
    expect(app.host.state.value.session.mode).toBe('focus');
    const was = levels(app);
    await press(app, 'd');
    expect(at()).not.toBeNull();
    await press(app, 'b');
    await press(app, '2');
    expect(beeline(app)).toEqual([]);
    expect(levels(app)).toEqual(was);
  });
});

it('from a fresh load finds a demon, draws a beeline to it, raises a building and goes back to the whole map without a pointer', async () => {
  const app = playing(rich());
  const whole = map(app).getAttribute('viewBox');
  const was = levels(app)[0]!;
  for (const k of ['d', 'b', '1', '0']) await press(app, k);
  expect(beeline(app).at(-1)).toBe(stopsOf(app.host.state.value, 'demon')[0]);
  expect(levels(app)[0]).toBe(was + 1);
  expect(map(app).getAttribute('viewBox')).toBe(whole);
});
