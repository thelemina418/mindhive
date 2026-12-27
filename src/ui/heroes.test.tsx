// @vitest-environment happy-dom
/** The Hero in the tending panel, its sheet, and the cells its abilities act on (spec 09, Heroes; #537), drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld } from '../engine/ground.test-helper';
import { FORMS, HERO_ABILITIES, HERO_IDS, type Form, type GameState, type HeroAbilityId, type HeroId } from '../engine/engine';
import { ABILITY_NAMES, abilityLine, FORM_WORDS } from './heroWords';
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

/** Lilith, the gate passed. */
const hive = (): GameState => {
  const s = opened('lilith');
  return { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }] } };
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

describe('choosing who leads the hive', () => {
  it('is met once the gate is passed, not before', () => {
    expect(group(playing(opened('propylaia')))).toBeNull();
    expect(textOf(group(playing(hive()))!.querySelector('button'))).toBe('Choose who leads this hive');
  });

  it('takes two of the three abilities, each in the form chosen', () => {
    const app = playing(hive());
    app.click(group(app)!.querySelector('button'));
    app.click(inSheet(app, 'Architect'));
    expect(textOf(sheet(app)!.querySelector('.hero-passive'))).toBe('Works are built twice as fast.');
    // A third taken: the first gives its place.
    app.click(inSheet(app, 'Keystone'));
    expect([...sheet(app)!.querySelectorAll('.hero-take[aria-pressed=true]')].map(textOf)).toEqual(['Sanctuary', 'Keystone']);
    app.click(inSheet(app, 'two Works'));
    // One given up: not to be led by until the slot is filled.
    app.click(inSheet(app, 'Sanctuary'));
    expect(inSheet(app, 'Lead as the Architect')!.disabled).toBe(true);
    app.click(inSheet(app, 'Raising day'));
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(sheet(app)).toBeNull();
    expect(app.host.state.value.hero).toEqual({ id: 'architect', slots: [{ ability: 'keystone', form: 'first' }, { ability: 'raisingDay', form: 'plain' }], uses: {}, own: null });
    expect(textOf(group(app)!.querySelector('.hero-name'))).toBe('Architect');
  });

  it('is read, not chosen, once the hive has played, and in a session', () => {
    const app = playing(acted(led('warrior', 'warCry', 'charge'), focus));
    app.click(group(app)!.querySelector('.hero-name'));
    expect(textOf(sheet(app)!.querySelector('h2'))).toBe('Warrior');
    expect([...sheet(app)!.querySelectorAll('b.hero-take')].map(textOf)).toEqual(['War cry', 'Charge']);
    expect([...sheet(app)!.querySelectorAll('button')].map(textOf)).toEqual(['Close']);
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
