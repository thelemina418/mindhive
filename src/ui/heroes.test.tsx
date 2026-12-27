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
import { ABILITY_NAMES, abilityLine, FORM_WORDS, HERO_STORIES } from './heroWords';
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
    // It may lead at once, with the one ability it starts with.
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'raisingDay', form: 'plain' }]);
    expect(textOf(group(app)!.querySelector('.hero-name'))).toBe('Architect');
    expect(textOf(group(app)!.querySelector('[data-state=empty]'))).toBe('Empty slotgrow an ability');
  });

  it('buys an ability where it stands, puts it in the empty slot, and forks one', () => {
    const app = playing({ ...fresh(16), heroes: { ...NO_HEROES, picked: ['architect'] } });
    app.click(group(app)!.querySelector('button'));
    expect(inSheet(app, 'Third slot')).toBeNull();
    app.click(sheet(app)!.querySelector('[aria-label^="Keystone, 5"]'));
    expect(textOf(sheet(app)!.querySelector('h2 span'))).toBe('11 royal jelly');
    expect([...sheet(app)!.querySelectorAll('.hero-take[aria-pressed=true]')].map(textOf)).toEqual(['Raising day', 'Keystone']);
    expect(inSheet(app, 'two Works')!.disabled).toBe(true);
    app.click(sheet(app)!.querySelector('[aria-label^="Keystone, its fork, 10"]'));
    app.click(inSheet(app, 'two Works'));
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'raisingDay', form: 'plain' }, { ability: 'keystone', form: 'first' }]);
  });

  it('gives a third ability the place of the first taken, while there are two slots', () => {
    const app = playing(hive());
    app.click(group(app)!.querySelector('button'));
    app.click(inSheet(app, 'Matriarch'));
    app.click(inSheet(app, 'Stillness'));
    expect([...sheet(app)!.querySelectorAll('.hero-take[aria-pressed=true]')].map(textOf)).toEqual(['Call to arms', 'Stillness']);
  });

  it('once the hive has played, chooses for the next, from the Tree too', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    app.host.dispatch(focus);
    app.pass(15 * 60_000);
    app.host.dispatch({ type: 'endFocus', at: app.at() });
    app.host.dispatch({ type: 'dismiss', at: app.at() });
    app.pass(16);
    app.click([...app.root.querySelectorAll('.watch button, .hive button')].find((b) => textOf(b) === 'Tree'));
    app.click(app.root.querySelector('[aria-label="Matriarch, its page"]'));
    app.click(inSheet(app, 'Lead the next hive'));
    expect(app.host.state.value.hero!.id).toBe('warrior');
    expect(app.host.state.value.heroes.next!.id).toBe('matriarch');
    expect(textOf(app.root.querySelector('.tree-page [aria-label=Heroes] li:last-child .value'))).toBe('leads the next hive');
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
        expect(new Set(FORM_WORDS[ability]).size, ABILITY_NAMES[ability]).toBe(3);
      }
  });

  it('agree with the numbers played where a form is named by its minutes', () => {
    for (const ability of Object.values(HERO_ABILITIES).flat())
      FORMS.forEach((form, i) => {
        const minutes = FORM_WORDS[ability][i]!.match(/(\d+) min/)?.[1];
        if (minutes !== undefined) expect(abilityLine(ability, form), ABILITY_NAMES[ability]).toContain(`for ${minutes} minutes`);
      });
  });
});
