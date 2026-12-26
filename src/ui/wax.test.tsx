// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { inspectorLines } from './inspect';
import { rowReads } from './mark-rows.test-helper';
import { FRONT, onFront } from '../engine/laying.test-helper';
import { raised, trained } from '../engine/ground.test-helper';
import { figure } from './figures';
import { advanceTo, alarmReadout, apply, honeyReadout, initialState, leverReadout, type Action, type GameState } from '../engine/engine';

/**
 * Push back in plain form (spec 09, Push back; #479): the alarm row of the
 * tending panel's Front group, the Chandlery's row with the honey its wax
 * takes, each cell of the front's walls on the map, the cells her next raid
 * strikes, and a raid in flight.
 */

/** The App drawn through a host on a fake clock, from `state` (a new game on Lilith unless given), its Opening seen and a Writing habit (h1) made. */
function play(state: GameState = initialState(0, 'lilith')) {
  let t = 0;
  const steps: Action[] = [
    { type: 'seeOpening', at: 0 },
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
  ];
  const host = createHost(steps.reduce(apply, advanceTo(state, 0)), t);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  draw();
  return {
    host,
    root,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const alarmRow = (root: Element) => root.querySelector('[aria-label="Front"] .alarm-row');
const chandlery = (root: Element) => root.querySelector('[aria-label="Buildings"] [data-building="chandlery"]');
const sectionHeads = (root: Element) => [...root.querySelectorAll('.panel .section-head')].map((h) => text(h));
const mapMark = (root: Element, selector: string) => root.querySelector(`svg.map ${selector}`);

afterEach(() => {
  document.body.innerHTML = '';
});

/** Lilith's front held past the Heart's ring, three chandlers at work, and `walls` walls' wax on every cell of it but `bare`. */
const walled = (walls = 3, bare: readonly string[] = []): GameState => {
  const s = onFront(3);
  const { takes } = alarmReadout(s)!;
  return { ...s, wax: Object.fromEntries(FRONT.filter((key) => !bare.includes(key)).map((key) => [key, walls * takes])) };
};

describe('her alarm in the Front group (spec 09, Push back)', () => {
  it('follows the aim on Lilith: her alarm, with when her next raid comes, its husks and what each takes; a cell’s walls are its reading in the Inspector', () => {
    const app = play();
    expect(sectionHeads(app.root)).toEqual(['Bees', 'Honey', 'Buildings', 'Front']);
    expect(rowReads(app.root.querySelector('[aria-label="Front"]')).map((l) => l?.split(' · ')[0])).toEqual(['Aim', 'Alarm']);
    // A new game: alarm 0, her next raid in 90 s, one husk taking 52 wax; no more than one while no cell past the Heart's ring is held.
    expect(alarmRow(app.root)!.getAttribute('aria-label')).toBe('Alarm · 0 · next raid in 90 s · 1 husk, 52 wax each · the next step brings 1 husk every 90 s, 62 wax each');
    expect([...alarmRow(app.root)!.querySelectorAll(':scope > :not(.mark)')].map((e) => text(e))).toEqual(['Alarm', 'raid 90 s · 1 husk, 52 wax', '0']);
    // No cell's walls are listed in the panel: each is that cell's reading, in the Inspector and on the map.
    expect(app.root.querySelector('.panel .front-walls, .panel [data-walls]')).toBeNull();
    expect(inspectorLines(play(walled()).host.state.value, '3,-1')).toContain('Walls · 3/3');
  });

  it('is not drawn on Propylaia, which sends no raids, and nor is the Chandlery', () => {
    const app = play(initialState(0, 'propylaia'));
    expect(alarmRow(app.root)).toBeNull();
    expect(chandlery(app.root)).toBeNull();
    expect(app.root.querySelector('.panel [data-alarm]')).toBeNull();
  });
});

describe('the Chandlery’s row (spec 09, Push back, Wax)', () => {
  /** The chandlers' settings, opened. */
  const settings = (app: ReturnType<typeof play>) => {
    if (chandlery(app.root)!.querySelector('.caste-set') === null) {
      chandlery(app.root)!.querySelector<HTMLButtonElement>('button.staff')!.click();
      app.pass(16);
    }
    return text(chandlery(app.root)!.querySelector('.caste-notes'));
  };

  it('says the honey a second its wax takes, as the honey bar does, and nothing once fewer chandlers are wanted', () => {
    const app = play(walled(1));
    const { wax } = honeyReadout(app.host.state.value);
    expect(wax).toBeGreaterThan(0);
    expect(settings(app)).toContain(`takes ${figure(wax)} honey/s`);
    expect(app.root.querySelector('.honey-bar')!.getAttribute('aria-label')).toContain(`to wax ${figure(wax)}/s`);
    app.host.dispatch({ type: 'setWant', caste: 'chandlers', want: 0, at: 0 });
    app.pass(16);
    expect(honeyReadout(app.host.state.value).wax).toBe(0);
    expect(settings(app)).not.toContain('takes');
    expect(app.root.querySelector('.honey-bar')!.getAttribute('aria-label')).toContain('to wax 0/s');
  });

  it('says how many all of them are where the front has work for fewer than there is room for', () => {
    const wide = raised(walled(1), { chandlery: 9 });
    const { all, room } = leverReadout(wide).find((r) => r.kind === 'chandlery')!;
    expect(all!).toBeLessThan(room!);
    expect(settings(play(wide))).toContain(`All is ${all} now, as the front has work for. Queue them to fill the room`);
    document.body.innerHTML = '';
    // With no more room than that, all is the room, as every other caste's.
    expect(settings(play(walled(1)))).not.toContain('All is');
  });

  it('says why its chandlers rest: every wall stands, or no cell to wall yet', () => {
    expect(text(chandlery(play(walled()).root))).toContain('every wall stands');
    document.body.innerHTML = '';
    expect(text(chandlery(play(trained(initialState(0, 'lilith'), { chandlers: 2 })).root))).toContain('no cell to wall yet');
  });
});

describe('push back on the map (spec 09, Push back)', () => {
  it('inks each cell of the front’s walls on its sides, full of what it can hold, and writes no count', () => {
    const app = play(walled());
    const walls = mapMark(app.root, '[data-cell="3,-1"] .walls');
    expect([walls?.getAttribute('data-full'), walls?.getAttribute('data-holds')]).toEqual(['3', '3']);
    // Three whole walls: three sides inked thick in one path round the corners, none dotted, none being laid.
    expect(walls!.querySelector('.wall')!.getAttribute('data-walls')).toBe('3');
    expect(walls!.querySelectorAll('.room, .laying')).toHaveLength(0);
    expect(text(walls)).toBe('');
    // The Heart and the cells beside it are never struck: they have no walls.
    for (const key of ['0,0', '1,0']) expect(mapMark(app.root, `[data-cell="${key}"] .walls`), key).toBeNull();
    // Her heart carries her alarm in ticks, and the time to her next raid.
    const { alarm: steps } = alarmReadout(app.host.state.value)!;
    const alarm = mapMark(app.root, '[data-alarm]');
    expect(alarm?.getAttribute('data-alarm')).toBe(String(steps));
    expect(alarm!.querySelectorAll('.tick')).toHaveLength(Number(alarm!.getAttribute('data-of')));
    expect(alarm!.querySelectorAll('.tick.reached')).toHaveLength(steps);
    expect(text(mapMark(app.root, '.number.due'))).toMatch(/^\d:\d\d$/);
  });

  it('marks every cell her next raid strikes, with nothing selected, and fills the mark where no wall stands', () => {
    const app = play(walled(3, ['1,1']));
    const bites = [...app.root.querySelectorAll('svg.map .bite')];
    expect(bites).toHaveLength(alarmReadout(app.host.state.value)!.size);
    const falls = bites.filter((b) => b.classList.contains('falls')).map((b) => b.closest('[data-cell]')!.getAttribute('data-cell'));
    expect(falls).toEqual(['1,1']);
    // Hers, once it has struck: the raid takes what the map said it would.
    app.host.dispatch({ type: 'setWant', caste: 'chandlers', want: 0, at: 0 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    const { due, size } = alarmReadout(app.host.state.value)!;
    app.pass(due * 1000);
    expect(app.root.querySelectorAll('svg.map [data-husk] .dart')).toHaveLength(size);
    expect(app.host.state.value.husks.flying.map((h) => h.target)).toContain('1,1');
    app.pass(60_000);
    expect(app.host.state.value.map.cells['1,1']!.side).toBe('shell');
  });

  it('draws a raid in flight as a dart on a dotted path for each husk, and a ring round the cell it flies at', () => {
    const app = play(walled());
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    const { due, size } = alarmReadout(app.host.state.value)!;
    app.pass((Math.ceil(due) + 1) * 1000);
    const husks = [...app.root.querySelectorAll('svg.map [data-husk]')];
    const { flying } = app.host.state.value.husks;
    expect(flying).toHaveLength(size);
    expect(size).toBeGreaterThan(1);
    expect(husks.map((h) => [h.getAttribute('data-husk'), h.getAttribute('data-left')]).sort()).toEqual(flying.map((h) => [h.target, String(h.left)]).sort());
    for (const husk of husks) {
      for (const mark of ['.dart', '.path', '.target']) expect(husk.querySelector(mark), mark).not.toBeNull();
      // No word is written for it.
      expect(text(husk)).toBe('');
    }
    // The time to the one after it is the map's to show in focus too, in her heart; the session's line counts the cells lost, and her alarm stays in the panel.
    expect(text(mapMark(app.root, '.number.due'))).toMatch(/^\d:\d\d$/);
    expect([...app.root.querySelectorAll('.session-line .changes .change')].map((l) => text(l))).toEqual(['0 gained', '0 lost']);
    expect(app.root.querySelector('.column .panel .alarm-row')).not.toBeNull();
  });

  /** The front walled, her next raid due in ten seconds. */
  const soon = (): GameState => ({ ...walled(), husks: { next: 10, flying: [], demons: {} } });

  it('flies each husk in one even motion, from her heart as it leaves to its cell as it lands, held by a pause (#400)', () => {
    const app = play(soon());
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    const husk = () => app.root.querySelector('svg.map [data-husk]');
    const along = () => Number(husk()?.getAttribute('data-along'));
    const dart = () => husk()!.querySelector('.dart')!;
    // Sent in the step that ends at 10 s: it leaves from her heart.
    app.pass(10_000);
    expect(along()).toBe(0);
    const sent = dart();
    // A quarter and three quarters into the next step it has moved on, by as much again: one even glide, not a step a second.
    app.pass(250);
    const quarter = along();
    app.pass(500);
    expect(quarter).toBeGreaterThan(0);
    expect(along()).toBeCloseTo(quarter * 3, 2);
    // The same dart, moved and not drawn anew.
    expect(dart()).toBe(sent);
    // Paused, it holds where it is.
    app.host.dispatch({ type: 'pause', at: 10_750 });
    app.pass(5_000);
    expect(along()).toBeCloseTo(quarter * 3, 2);
    app.host.dispatch({ type: 'resume', at: 15_750 });
    // It is drawn all the way to its cell in the step it lands, then gone.
    // Her raid is of several, each its own way: this one is followed.
    let last = along();
    while (husk() && dart() === sent) {
      expect(along()).toBeGreaterThanOrEqual(last);
      last = along();
      app.pass(100);
    }
    expect(last).toBeGreaterThan(0.95);
  });

  it('places a husk where it stands at its step under reduced motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    try {
      const app = play(soon());
      app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
      app.pass(10_000);
      app.pass(750);
      expect(app.root.querySelector('svg.map [data-husk]')?.getAttribute('data-along')).toBe('0.000');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
