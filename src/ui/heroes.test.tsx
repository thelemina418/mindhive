// @vitest-environment happy-dom
/** The Hero in the tending panel, its sheet, and the cells its abilities act on (spec 09, Heroes; #537), drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { acted } from '../engine/cadence.test-helper';
import { allWon } from '../engine/heroes.test-helper';
import { D } from '../engine/num';
import { NO_HEROES } from '../engine/state';
import { alsoHeld } from '../engine/ground.test-helper';
import { FORMS, HERO_ABILITIES, HERO_IDS, type Form, type GameState, type HeroAbilityId, type HeroId } from '../engine/engine';
import { ABILITY_NAMES, abilityLine, HERO_STORIES, upgradeLine } from './heroWords';
import { opened, playing as drawn, textOf, type Playing } from './panel-play.test-helper';

const up: Playing[] = [];
const playing = (state: GameState): Playing => {
  const app = drawn(state);
  up.push(app);
  return app;
};
afterEach(async () => {
  for (const app of up.splice(0)) render(null, app.root);
  document.body.innerHTML = '';
  await new Promise((r) => setTimeout(r, 60));
});

/** Lilith, the gate passed, every Hero won and grown in full. */
const hive = (): GameState => {
  const s = opened('lilith');
  return { ...allWon(s), ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } };
};
const led = (hero: HeroId, a: HeroAbilityId, b: HeroAbilityId, form: Form = 'plain'): GameState => acted(hive(), { type: 'lead', hero, slots: [{ ability: a, form }, { ability: b, form: 'plain' }], at: 0 });
const group = (app: Playing) => app.root.querySelector('.panel .group.hero');
const slot = (app: Playing, ability: HeroAbilityId) => group(app)!.querySelector<HTMLElement>(`[data-ability=${ability}]`)!;
const sheet = (app: Playing) => app.root.querySelector('.hero-sheet');
const inSheet = (app: Playing, name: string) => [...sheet(app)!.querySelectorAll('button')].find((b) => textOf(b) === name) ?? null;
const pick = (app: Playing, cell: string) => {
  app.selected.value = cell;
  app.pass(16);
};
const marked = (app: Playing) => app.root.querySelectorAll('.map .acted').length;
const focus = { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 50, at: 0 } as const;

describe('winning, growing and choosing a Hero', () => {
  /** The gate passed with `jelly`, no item picked. */
  const fresh = (jelly: number): GameState => ({ ...hive(), heroes: NO_HEROES, jelly: D(jelly) });

  it('is met once the gate is passed, not before, and picks one item of three', () => {
    expect(group(playing(opened('propylaia')))).toBeNull();
    const app = playing(fresh(0));
    app.click(group(app)!.querySelector('button'));
    expect(textOf(sheet(app)!.querySelector('.hero-story'))).toBe(HERO_STORIES.warrior);
    app.click(inSheet(app, 'Architect'));
    app.click(inSheet(app, 'Take the First Cell'));
    expect(app.host.state.value.heroes.picked).toEqual(['architect']);
    // It may lead at once, with the two abilities it starts with.
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'raisingDay', form: 'plain' }, { ability: 'sanctuary', form: 'plain' }]);
    expect(textOf(group(app)!.querySelector('.hero-name'))).toBe('Architect');
    expect(group(app)!.querySelector('[data-state=empty]')).toBeNull();
  });

  it('says what each upgrade does, sells it by itself and picks it', () => {
    const app = playing({ ...fresh(16), heroes: { ...NO_HEROES, picked: ['architect'] } });
    app.click(group(app)!.querySelector('button'));
    const rows = () => [...sheet(app)!.querySelectorAll('.hero-upgrades li')].map(textOf);
    expect(rows().slice(0, 4)).toEqual([
      'The cells beside it gain half as much5 jelly',
      'The Work ordered there stands at the end, and the Lodge doesn’t count it5 jelly',
      'Keeps the cells beside it too5 jelly',
      'Acts for 50 minutes5 jelly',
    ]);
    app.click(sheet(app)!.querySelector('[aria-label^="Sanctuary: Acts for 50"]'));
    expect(textOf(sheet(app)!.querySelector('h2 span'))).toBe('11 royal jelly');
    expect(rows()[3]).toBe('Acts for 50 minutesPicked');
    app.click(sheet(app)!.querySelector('[aria-label^="Sanctuary: Keeps"]'));
    expect(rows().slice(2, 4)).toEqual(['Keeps the cells beside it tooPicked', 'Acts for 50 minutesPick']);
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'raisingDay', form: 'plain' }, { ability: 'sanctuary', form: 'first' }]);
  });

  it('buys a third ability to choose from, whose upgrades come after it', () => {
    const app = playing({ ...fresh(16), heroes: { ...NO_HEROES, picked: ['architect'] } });
    app.click(group(app)!.querySelector('button'));
    expect(sheet(app)!.querySelector('[aria-label^="Keystone: "]')).toBeNull();
    app.click(sheet(app)!.querySelector('[aria-label^="Keystone, 10"]'));
    expect(textOf(sheet(app)!.querySelector('h2 span'))).toBe('6 royal jelly');
    expect(sheet(app)!.querySelectorAll('[aria-label^="Keystone: "]')).toHaveLength(2);
    app.click(inSheet(app, 'Keystone'));
    expect([...sheet(app)!.querySelectorAll('.hero-take[aria-pressed=true]')].map(textOf)).toEqual(['Sanctuary', 'Keystone']);
  });

  it('gives a third ability the place of the first taken, while there are two slots', () => {
    const app = playing(hive());
    app.click(group(app)!.querySelector('button'));
    app.click(inSheet(app, 'Matriarch'));
    app.click(inSheet(app, 'Stillness'));
    expect([...sheet(app)!.querySelectorAll('.hero-take[aria-pressed=true]')].map(textOf)).toEqual(['Call to arms', 'Stillness']);
  });

  it('once the hive has played, chooses for the next, with the Tree open too', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    app.host.dispatch(focus);
    app.pass(15 * 60_000);
    app.host.dispatch({ type: 'endFocus', at: app.at() });
    app.host.dispatch({ type: 'dismiss', at: app.at() });
    app.pass(16);
    app.click([...app.root.querySelectorAll('.watch button, .hive button')].find((b) => textOf(b) === 'Tree'));
    // The panel beside it is the one way in: the Tree has no list of its own.
    expect(app.root.querySelector('.tree-page [aria-label=Heroes]')).toBeNull();
    app.click(group(app)!.querySelector('.hero-name'));
    app.click(inSheet(app, 'Matriarch'));
    app.click(inSheet(app, 'Lead the next hive'));
    expect(app.host.state.value.hero!.id).toBe('warrior');
    expect(app.host.state.value.heroes.next!.id).toBe('matriarch');
  });

  it('is only read in a session', () => {
    const app = playing(acted(led('warrior', 'warCry', 'charge'), focus));
    app.click(group(app)!.querySelector('.hero-name'));
    const acts = [...sheet(app)!.querySelectorAll('.hero-abilities button, .hero-lead')] as HTMLButtonElement[];
    expect(acts.length).toBeGreaterThan(3);
    expect(acts.every((b) => b.disabled)).toBe(true);
  });
});

describe('setting a Hero ability off', () => {
  it('fills the button and counts it down in the session, where it is read', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    expect(textOf(slot(app, 'warCry'))).toBe('War cryset off');
    app.click(slot(app, 'warCry'));
    expect(slot(app, 'warCry').dataset.state).toBe('acting');
    app.host.dispatch(focus);
    app.pass(4 * 60_000);
    expect(slot(app, 'warCry').tagName).toBe('SPAN');
    expect(textOf(slot(app, 'warCry').querySelector('.hero-stands'))).toMatch(/^acts [56]:\d\d$/);
    expect(textOf(slot(app, 'charge').querySelector('.hero-stands'))).toBe('ready');
    app.pass(8 * 60_000);
    expect(slot(app, 'warCry').dataset.state).toBe('waiting');
    expect(textOf(slot(app, 'warCry').querySelector('.hero-stands'))).toBe('88 min of focus');
    expect(slot(app, 'warCry').querySelector<HTMLElement>('.saved')!.style.width).toBe('12.0%');
  });

  it('that is aimed asks for a cell, and goes to the selected one only by its button', () => {
    const app = playing(alsoHeld(led('architect', 'sanctuary', 'raisingDay', 'first'), '2,0'));
    const button = () => slot(app, 'sanctuary') as HTMLButtonElement;
    expect(button().disabled).toBe(true);
    expect(textOf(button().querySelector('.hero-stands'))).toBe('pick a held cell');
    // Beside the Heart no husk strikes.
    pick(app, '1,0');
    expect(textOf(button().querySelector('.hero-stands'))).toBe('no husk strikes here');
    pick(app, '2,0');
    expect(app.host.state.value.hero!.uses).toEqual({});
    expect(textOf(button().querySelector('.hero-stands'))).toBe('set off here');
    app.click(button());
    expect(app.host.state.value.hero!.uses.sanctuary!.cells).toEqual(['2,0']);
    // The cell and the held ones beside it: marked, spoken and on the card.
    expect(marked(app)).toBeGreaterThan(1);
    expect(app.root.querySelector('.map [aria-label*="Sanctuary acts on it"]')).not.toBeNull();
    expect(textOf(app.root.querySelector('.inspector'))).toContain('Sanctuary acts 25:00');
  });

  it('marks nothing on the map for one that isn’t aimed', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    app.click(slot(app, 'warCry'));
    expect(marked(app)).toBe(0);
  });
});

describe('the words', () => {
  it('say each ability in each form, no two forms alike', () => {
    for (const hero of HERO_IDS)
      for (const ability of HERO_ABILITIES[hero]) {
        const lines = FORMS.map((form) => abilityLine(ability, form));
        expect(new Set(lines).size, ABILITY_NAMES[ability]).toBe(3);
        expect(lines.join(' '), ABILITY_NAMES[ability]).not.toMatch(/undefined|NaN/);
        expect(upgradeLine(ability, 'first'), ABILITY_NAMES[ability]).not.toBe(upgradeLine(ability, 'second'));
      }
  });

  it('tell each Hero’s story in the third person', () => {
    for (const hero of HERO_IDS) expect(HERO_STORIES[hero]).not.toMatch(/\byou/i);
  });

  it('agree with the numbers played where an upgrade is named by its minutes', () => {
    for (const ability of Object.values(HERO_ABILITIES).flat())
      (['first', 'second'] as const).forEach((form) => {
        const minutes = upgradeLine(ability, form).match(/(\d+) min/)?.[1];
        if (minutes !== undefined) expect(abilityLine(ability, form), ABILITY_NAMES[ability]).toContain(`for ${minutes} minutes`);
      });
  });
});
