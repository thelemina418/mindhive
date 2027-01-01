// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { crafted, raised, trained } from '../engine/ground.test-helper';
import { acted, habited } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { advanceTo, type BuildingKind, type GameState, type ShellId } from '../engine/engine';
import { opened, playing, textOf, type Playing } from './panel-play.test-helper';

/** The Research screen and the ways into it from the Buildings (spec 09, Research; #716). */

/** A hive on `shell` in tending, the Armoury at level 5, the Lodge at 4, with `pollen`. */
const hive = (pollen: number, shell: ShellId = 'samael'): GameState => {
  const s = { ...opened(), ...crafted({}, 60, shell), openingSeen: true, clock: 0, habits: habited().habits, pollen: D(pollen) };
  const on = trained(s, { soldiers: 4, builders: 1, scouts: 2 });
  return raised(on, { armoury: 5 - on.buildings.armoury.level, lodge: 4 - on.buildings.lodge.level });
};
const row = (app: Playing, kind: BuildingKind) => app.root.querySelector(`.panel [data-building="${kind}"]`)!;
const cell = (app: Playing, kind: BuildingKind) => row(app, kind).querySelector<HTMLButtonElement>('.ability-cell')!;
const way = (app: Playing) => app.root.querySelector<HTMLButtonElement>('.research-way');
const sheet = (app: Playing) => app.root.querySelector('.research-sheet');
const studies = (app: Playing, kind: BuildingKind) => [...sheet(app)!.querySelectorAll<HTMLElement>(`[data-building="${kind}"] .study`)];
const stands = (app: Playing, kind: BuildingKind) => studies(app, kind).map((e) => e.dataset.stands);
const press = (app: Playing, key: string) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  app.pass(16);
};
const begun = (app: Playing) => {
  app.host.dispatch({ type: 'beginFocus', planet: 'Mars', habit: 'h2', minutes: 50, at: app.at() });
  app.pass(1000);
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('research in the Buildings', () => {
  it('is there from Acherontia on and nowhere before, each cell saying how it stands', () => {
    const before = playing(hive(50, 'gamaliel'));
    expect([way(before), before.root.querySelector('.ability-cell')]).toEqual([null, null]);
    press(before, 'r');
    expect(sheet(before)).toBeNull();
    const app = playing(hive(0));
    expect([cell(app, 'lodge'), cell(app, 'armoury')].map((c) => c.dataset.stands)).toEqual(['ahead', 'ready']);
    expect(cell(app, 'armoury').getAttribute('aria-label')).toBe('Armoury, research: one may be studied');
    expect(cell(app, 'lodge').getAttribute('aria-label')).toBe('Lodge, research: offered at level 5');
    expect(textOf(way(app))).toMatch(/^Choose research/);
  });

  it('is announced by the level that brings it, on its button', () => {
    const app = playing(hive(0));
    const button = (kind: BuildingKind) => row(app, kind).querySelector('button.lever-price')!;
    expect([button('lodge'), button('armoury')].map((b) => b.querySelector('.gain .pollen-mark') !== null)).toEqual([true, false]);
    expect(button('lodge').getAttribute('aria-label')).toMatch(/, and something to study$/);
  });

  it('opens by its line, by a building’s cell and by its key', () => {
    const app = playing(hive(0));
    app.click(way(app));
    expect(sheet(app)!.querySelector('[data-at]')).toBeNull();
    app.click(sheet(app)!.querySelector('.research-close'));
    expect(sheet(app)).toBeNull();
    app.click(cell(app, 'armoury'));
    expect(sheet(app)!.querySelector('[data-at]')!.getAttribute('data-building')).toBe('armoury');
    app.click(sheet(app)!.querySelector('.research-close'));
    press(app, 'r');
    expect(sheet(app)).not.toBeNull();
  });
});

describe('the Research screen', () => {
  it('shows each building its pair and its endless one, and what those not open wait for', () => {
    const app = playing(hive(0));
    app.click(way(app));
    expect(studies(app, 'armoury').map((e) => textOf(e.querySelector('b')))).toEqual(['Spearhead', 'Rams', 'Sharper stings']);
    expect(stands(app, 'armoury')).toEqual(['open', 'open', 'ahead']);
    expect(stands(app, 'lodge')).toEqual(['ahead', 'ahead', 'ahead']);
    expect(textOf(studies(app, 'lodge')[0])).toContain('At level 5');
    expect(textOf(studies(app, 'armoury')[2])).toContain('After an ability');
  });

  it('queues what is pressed in the order it is pressed, one of a pair, and takes out what is pressed again', () => {
    const app = playing(raised(hive(0), { lodge: 1 }));
    const queue = () => app.host.state.value.research.queue;
    app.click(way(app));
    app.click(studies(app, 'armoury')[1]);
    app.click(studies(app, 'lodge')[0]);
    const lodge = queue()[1]!;
    expect(queue()).toEqual(['rams', lodge]);
    expect(studies(app, 'armoury').map((e) => e.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    // The other of a pair takes its place.
    app.click(studies(app, 'armoury')[0]);
    expect([...queue()].sort()).toEqual(['spearhead', lodge].sort());
    app.click(studies(app, 'lodge')[0]);
    expect(queue()).toEqual(['spearhead']);
  });

  it('studies one first, or takes it out, from the queue', () => {
    const app = playing(raised(hive(0), { lodge: 1 }));
    app.click(way(app));
    app.click(studies(app, 'armoury')[1]);
    app.click(studies(app, 'lodge')[0]);
    const lodge = app.host.state.value.research.queue[1]!;
    const next = () => sheet(app)!.querySelector('.research-queue li');
    app.click(next()!.querySelector('button'));
    expect(app.host.state.value.research.queue).toEqual([lodge, 'rams']);
    app.click(next()!.querySelector('button.out'));
    expect(app.host.state.value.research.queue).toEqual([lodge]);
  });

  it('is read and not set in a session, and says what the scouts do', () => {
    const app = playing({ ...hive(5000), research: { ...hive(0).research, queue: ['rams'] } });
    begun(app);
    expect(textOf(way(app))).toMatch(/^Rams/);
    app.click(way(app));
    expect(sheet(app)!.querySelectorAll('button.study, .research-queue button')).toHaveLength(0);
    expect(textOf(sheet(app)!.querySelector('.research-studied'))).toMatch(/^Rams/);
    expect(textOf(sheet(app)!.querySelector('.research-scouts'))).toMatch(/studying/);
  });

  it('shows at the Buildings’ head how far the one studied has come, and no bar with nothing studied', () => {
    const bar = (app: Playing) => way(app)!.querySelector<HTMLElement>('.research-come');
    expect(bar(playing(hive(0)))).toBeNull();
    const base = hive(0);
    const app = playing({ ...base, research: { ...base.research, queue: ['rams'], spent: { rams: 1 } } });
    const at = Number(textOf(way(app))?.match(/(\d+)% studied/)?.[1]);
    expect(at).toBeGreaterThan(0);
    expect(bar(app)!.style.width).toBe(`${at}%`);
  });

  it('says of one finished that it is done, and why the other is not to be had', () => {
    const app = playing({ ...hive(0), abilities: ['rams'] });
    app.click(way(app));
    expect(stands(app, 'armoury')).toEqual(['shut', 'done', 'open']);
    expect(textOf(studies(app, 'armoury')[0])).toContain('The other was chosen');
    expect(cell(app, 'armoury').dataset.stands).toBe('taken');
    expect(cell(app, 'armoury').getAttribute('aria-label')).toMatch(/^Armoury, research: Rams/);
  });

  it('is told of in the return report, by name', () => {
    const at = 10 * 60_000;
    const begun = acted({ ...hive(5000), research: { ...hive(0).research, queue: ['rams'] } }, { type: 'beginFocus', planet: 'Mars', habit: 'h2', minutes: 10, at: 0 });
    const app = playing(acted(advanceTo(begun, at), { type: 'endFocus', at }), at);
    expect(app.host.state.value.abilities).toEqual(['rams']);
    expect(textOf(app.root.querySelector('.report'))).toMatch(/Researched ?·? ?Rams/);
  });

  it('offers the last hive’s order to a hive with nothing queued', () => {
    const s = hive(0);
    const app = playing({ ...s, research: { ...s.research, last: ['rams', 'armoury'] } });
    app.click(way(app));
    app.click(sheet(app)!.querySelector('.research-again'));
    expect(app.host.state.value.research.queue).toEqual(['rams', 'armoury']);
    expect(sheet(app)!.querySelector('.research-again')).toBeNull();
  });
});
