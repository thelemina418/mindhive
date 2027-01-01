// @vitest-environment happy-dom
/** The Hero in the tending panel, its sheet, and the cells its abilities act on (spec 09, Heroes; #537), drawn through the App. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { acted } from '../engine/cadence.test-helper';
import { allWon } from '../engine/heroes.test-helper';
import { NO_HEROES } from '../engine/state';
import { alsoHeld } from '../engine/ground.test-helper';
import { demonsOf, FORMS, HERO_ABILITIES, HERO_IDS, shellOf, STORIES, turnsAny, type Form, type GameState, type HeroAbilityId, type HeroId, type ShellId } from '../engine/engine';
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

/** Lilith, the gate passed, what each hollow tells told, every Hero won and grown in full. */
const hive = (): GameState => {
  const s = opened('lilith');
  return { ...allWon(s), told: STORIES, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } };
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

/** The name read beside the cells and how it stands, without what it does under them. */
const reads = (app: Playing) => [...group(app)!.querySelectorAll('.hero-reads > :not(.hero-does)')].map(textOf).join(' ');
/** The mouse on a slot of the panel's. */
const over = (app: Playing, el: Element) => {
  el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  app.pass(16);
};
/** A cell of the page, by its name. */
const cellNamed = (app: Playing, name: string) => sheet(app)!.querySelector<HTMLButtonElement>(`.hex-cell[aria-label="${name}"]`);
const inSlots = (app: Playing) => [...sheet(app)!.querySelectorAll('.hero-figure [data-ability]')].map((b) => b.getAttribute('data-ability'));

describe('winning, growing and choosing a Hero', () => {
  /** The gate passed, no Hero met, and a shell banished for every Hero for each of `shells`. */
  const fresh = (...shells: ShellId[]): GameState => {
    const s = hive();
    return { ...s, heroes: NO_HEROES, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, ...shells.map((shell) => ({ shell, vow: 0, credited: 0, hero: 'every' as const }))] } };
  };
  const architect = (...shells: ShellId[]): Playing => {
    const s = fresh(...shells);
    // As many met as the hollows freed have brought.
    const app = playing({ ...s, heroes: { ...NO_HEROES, picked: (['architect', 'warrior', 'matriarch'] as const).slice(0, 1 + shells.length) } });
    app.click(group(app)!.querySelector('button'));
    return app;
  };

  const card = (app: Playing) => app.root.querySelector('.joined');
  const button = (app: Playing, name: string) => [...app.root.querySelectorAll('button')].find((b) => textOf(b) === name) ?? null;

  it('is met once the gate is passed, not before: the story, then a card with what it does, leading at once', () => {
    expect(group(playing(opened('propylaia')))).toBeNull();
    const app = playing(fresh());
    expect([...app.root.querySelectorAll('.plate-says[data-shown] .plate-line')].map(textOf)).toEqual(['Warrior That’s close enough. Nobody gets past me.', 'Hekate There’s been nobody to get past you for years.', 'Warrior There’s you.', 'Hekate It’s only me. Put the sting down.', 'Warrior …Since when do you have a snake?']);
    app.click(button(app, 'Next'));
    app.click(button(app, 'Continue'));
    app.pass(16);
    expect(app.root.querySelector('.story')).toBeNull();
    expect(textOf(card(app)!.querySelector('h2'))).toBe('The Warrior can now lead a hive');
    // What it begins with, and nothing its tree sells later.
    expect([...card(app)!.querySelectorAll('.hero-abilities b')].map(textOf)).toEqual(['War cry', 'Quarry']);
    expect(card(app)!.textContent).not.toMatch(/renown|slot|not had yet/);
    expect(textOf(card(app)!.querySelector('.joined-how'))).toBe('The Warrior leads this hive already. Who leads the next is picked at the crossroads, before you swarm.');
    app.click(button(app, 'Continue'));
    expect(card(app)).toBeNull();
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'warCry', form: 'plain' }, { ability: 'quarry', form: 'plain' }]);
    expect(reads(app)).toBe('Always ');
    expect([...group(app)!.querySelectorAll('.hero-slot')].map((b) => (b as HTMLElement).dataset.state)).toEqual(['ready', 'ready']);
  });

  it('says what a Hero does where its meeting is skipped, and leaves who leads as it is where one does', () => {
    const s = fresh();
    const app = playing(acted({ ...s, heroes: { ...NO_HEROES, picked: ['warrior'] }, ladder: { ...s.ladder, reliquaries: { lilith: [0] } } }, { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }, { ability: 'quarry', form: 'plain' }], at: 0 }));
    expect(textOf(app.root.querySelector('.plate-says[data-shown] .plate-line'))).toBe('Hekate There you are. The whole Oak has come down, you know.');
    app.click(button(app, 'Skip'));
    app.pass(16);
    expect(textOf(card(app)!.querySelector('.joined-how'))).toBe('To have it lead your next hive, pick it at the crossroads before you swarm.');
    app.click(button(app, 'Continue'));
    expect(app.host.state.value.heroes.picked).toEqual(['warrior', 'architect']);
    expect([app.host.state.value.hero!.id, app.host.state.value.heroes.next]).toEqual(['warrior', null]);
  });

  it('says what each does before the next is met, where two were found at once', () => {
    const app = playing(fresh('lilith'));
    app.click(button(app, 'Skip'));
    app.pass(16);
    expect(textOf(card(app)!.querySelector('h2'))).toBe('The Warrior can now lead a hive');
    app.click(button(app, 'Continue'));
    app.click(button(app, 'Skip'));
    app.pass(16);
    expect(textOf(card(app)!.querySelector('h2'))).toBe('The Architect can now lead a hive');
  });

  it('shows a Hero not met with what it begins with alone', () => {
    const app = architect();
    app.click(inSheet(app, 'Matriarch'));
    expect(inSlots(app)).toHaveLength(2);
    expect(sheet(app)!.querySelectorAll('.hero-rest, .hero-upgrades, [aria-label*="not had yet"]')).toHaveLength(0);
    expect(textOf(sheet(app)!.querySelector('.hero-foot p'))).toBe('The next to join is met as a hollow’s first reliquary is taken, or as the hollow is freed.');
    expect(sheet(app)!.querySelector('.hero-lead')).toBeNull();
  });

  it('shows the Hero and its slots as cells, those in no slot under them, and tells the one chosen', () => {
    const app = architect('lilith');
    expect(inSlots(app)).toEqual(['movingDay', 'sanctuary']);
    expect([...sheet(app)!.querySelectorAll('.hero-rest .hex-cell')].map((b) => b.getAttribute('aria-label'))).toEqual(['Keystone, not had yet', 'Footings, not had yet', 'Buttress, not had yet']);
    expect(textOf(sheet(app)!.querySelector('h2'))).toBe('Architect 2 renown');
    app.click(cellNamed(app, 'Sanctuary'));
    expect(textOf(sheet(app)!.querySelector('h2'))).toBe('Sanctuary 2 renown');
    expect(textOf(sheet(app)!.querySelector('.hero-item'))).toBe('Aimed at a cell · 50 min of focus to come back');
  });

  it('says what each upgrade does, sells it by itself for renown and picks it', () => {
    const app = architect('lilith', 'gamaliel');
    app.click(cellNamed(app, 'Sanctuary'));
    const rows = () => [...sheet(app)!.querySelectorAll('.hero-upgrades li')].map(textOf);
    expect(rows()).toEqual(['Keeps the cells beside it too2 renown', 'Acts for 50 minutes2 renown']);
    app.click(sheet(app)!.querySelector('[aria-label^="Sanctuary: Acts for 50"]'));
    expect(textOf(sheet(app)!.querySelector('h2 span'))).toBe('2 renown');
    expect(rows()[1]).toBe('Acts for 50 minutesPicked');
    // For all of its cooldown it would never be off: it waits twice as long.
    expect(textOf(sheet(app)!.querySelector('.hero-item'))).toBe('Aimed at a cell · 100 min of focus to come back');
    app.click(sheet(app)!.querySelector('[aria-label^="Sanctuary: Keeps"]'));
    expect(rows()).toEqual(['Keeps the cells beside it tooPicked', 'Acts for 50 minutesPick']);
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toEqual([{ ability: 'movingDay', form: 'plain' }, { ability: 'sanctuary', form: 'first' }]);
  });

  it('buys a third ability, whose upgrades come after it, and puts it in place of another', () => {
    const app = architect('lilith', 'gamaliel');
    app.click(cellNamed(app, 'Keystone, not had yet'));
    expect(sheet(app)!.querySelectorAll('.hero-upgrades button')).toHaveLength(0);
    app.click(sheet(app)!.querySelector('[aria-label="Keystone, 3 renown"]'));
    expect(textOf(sheet(app)!.querySelector('h2 span'))).toBe('1 renown');
    expect(sheet(app)!.querySelectorAll('.hero-upgrades button')).toHaveLength(2);
    expect(inSlots(app)).toEqual(['movingDay', 'sanctuary']);
    app.click(inSheet(app, 'In place of Moving day'));
    expect(inSlots(app)).toEqual(['keystone', 'sanctuary']);
    expect(cellNamed(app, 'Moving day')!.closest('.hero-rest')).not.toBeNull();
    // The next asks one more.
    app.click(cellNamed(app, 'Footings, not had yet'));
    expect(sheet(app)!.querySelector('[aria-label="Footings, 4 renown"]')).not.toBeNull();
  });

  it('sells the third slot once there is a third ability for it, and the ability goes in', () => {
    const app = architect('lilith', 'gamaliel', 'samael');
    app.click(cellNamed(app, 'Third slot, not had yet'));
    const slotPrice = () => sheet(app)!.querySelector<HTMLButtonElement>('[aria-label="Third slot, 4 renown"]');
    expect(slotPrice()!.disabled).toBe(true);
    app.click(cellNamed(app, 'Keystone, not had yet'));
    app.click(sheet(app)!.querySelector('[aria-label="Keystone, 3 renown"]'));
    app.click(cellNamed(app, 'Third slot, not had yet'));
    app.click(slotPrice());
    app.click(cellNamed(app, 'Keystone'));
    app.click(inSheet(app, 'Put in the empty slot'));
    expect(inSlots(app)).toEqual(['movingDay', 'sanctuary', 'keystone']);
    app.click(inSheet(app, 'Lead as the Architect'));
    expect(app.host.state.value.hero!.slots).toHaveLength(3);
  });

  it('once the hive has played, chooses for the next, from the crossroads too', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    app.host.dispatch(focus);
    app.pass(15 * 60_000);
    app.host.dispatch({ type: 'endFocus', at: app.at() });
    app.host.dispatch({ type: 'dismiss', at: app.at() });
    app.pass(16);
    app.click([...app.root.querySelectorAll('.watch button, .hive button')].find((b) => b.getAttribute('aria-label') === 'Crossroads'));
    app.click([...app.root.querySelectorAll('.crossroads-page button')].find((b) => b.textContent === 'Abilities'));
    app.click(inSheet(app, 'Matriarch'));
    app.click(inSheet(app, 'Lead the next hive'));
    expect(app.host.state.value.hero!.id).toBe('warrior');
    expect(app.host.state.value.heroes.next!.id).toBe('matriarch');
  });

  it('is only read in a session', () => {
    const app = playing(acted(led('warrior', 'warCry', 'charge'), focus));
    app.click(group(app)!.querySelector('.hero-name'));
    const acts: HTMLButtonElement[] = [];
    for (const name of ['War cry', 'Quarry', 'Charge']) {
      app.click(cellNamed(app, name));
      acts.push(...sheet(app)!.querySelectorAll<HTMLButtonElement>('.hero-told button, .hero-lead'));
    }
    expect(acts.length).toBeGreaterThan(6);
    expect(acts.every((b) => b.disabled)).toBe(true);
  });
});

describe('setting a Hero ability off', () => {
  it('fills its cell and counts it down in the session, where it is read', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    over(app, slot(app, 'warCry'));
    expect(reads(app)).toBe('War cry set off');
    expect(textOf(group(app)!.querySelector('.hero-does'))).toBe('Soldiers strike twice as hard for 10 minutes.');
    app.click(slot(app, 'warCry'));
    expect(slot(app, 'warCry').dataset.state).toBe('acting');
    app.host.dispatch(focus);
    app.pass(4 * 60_000);
    expect(slot(app, 'warCry').tagName).toBe('SPAN');
    expect(textOf(slot(app, 'warCry'))).toMatch(/^[56]:\d\d$/);
    expect(slot(app, 'charge').dataset.state).toBe('ready');
    app.pass(8 * 60_000);
    expect(slot(app, 'warCry').dataset.state).toBe('waiting');
    expect(textOf(slot(app, 'warCry'))).toBe('88m');
    expect(slot(app, 'warCry').getAttribute('aria-label')).toBe('War cry · ready in 88 min of focus');
    // Filled from its foot as far as the focus has brought it: 12 of 100.
    expect(slot(app, 'warCry').querySelector('clipPath rect')!.getAttribute('y')).toBe('38.0');
  });

  it('that is aimed asks for a cell, and goes to the selected one only by its own cell', () => {
    const app = playing(alsoHeld(led('architect', 'sanctuary', 'movingDay', 'first'), '2,0'));
    const button = () => slot(app, 'sanctuary');
    const may = () => button().getAttribute('aria-disabled') === 'false';
    over(app, button());
    expect([may(), reads(app)]).toEqual([false, 'Sanctuary pick a held cell']);
    app.click(button());
    expect(app.host.state.value.hero!.uses).toEqual({});
    // Beside the Heart no husk strikes.
    pick(app, '1,0');
    expect([may(), reads(app)]).toEqual([false, 'Sanctuary no husk strikes here']);
    pick(app, '2,0');
    expect(app.host.state.value.hero!.uses).toEqual({});
    expect([may(), reads(app)]).toEqual([true, 'Sanctuary set off here']);
    app.click(button());
    expect(app.host.state.value.hero!.uses.sanctuary!.cells).toEqual(['2,0']);
    // The cell and the held ones beside it: marked, spoken and on the card.
    expect(marked(app)).toBeGreaterThan(1);
    expect(app.root.querySelector('.map [aria-label*="Sanctuary acts on it"]')).not.toBeNull();
    expect(textOf(app.root.querySelector('.inspector'))).toContain('Sanctuary acts 25:00');
  });

  it('is read by a first touch, and set off by the second', () => {
    const app = playing(led('warrior', 'warCry', 'charge'));
    const tap = () => {
      slot(app, 'warCry').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
      slot(app, 'warCry').focus();
      app.click(slot(app, 'warCry'));
    };
    tap();
    expect(app.host.state.value.hero!.uses).toEqual({});
    expect(reads(app)).toBe('War cry set off');
    tap();
    expect(app.host.state.value.hero!.uses.warCry).toBeDefined();
  });

  it('says why a Breach or a Lullaby goes nowhere, and what they have done where they went', () => {
    const at = (ability: HeroAbilityId, other: HeroAbilityId, hero: HeroId, shell: ShellId) => {
      const s = opened(shell);
      return playing(acted({ ...allWon(s), told: STORIES, ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } }, { type: 'lead', hero, slots: [{ ability, form: 'plain' }, { ability: other, form: 'plain' }], at: 0 }));
    };
    const says = (app: Playing, ability: HeroAbilityId) => {
      over(app, slot(app, ability));
      return reads(app);
    };
    expect(says(at('breach', 'warCry', 'warrior', 'lilith'), 'breach')).toBe('Breach no cell here blocks anything');
    const breach = at('breach', 'warCry', 'warrior', 'gamaliel');
    expect(says(breach, 'breach')).toBe('Breach pick a cell of the hollow’s');
    const shell = shellOf(breach.host.state.value);
    const cells = Object.keys(breach.host.state.value.map.cells).filter((k) => breach.host.state.value.map.cells[k]!.side === 'shell');
    pick(breach, cells.find((k) => !turnsAny(shell, k))!);
    expect(reads(breach)).toBe('Breach this cell blocks nothing');
    const demon = Object.keys(demonsOf(shell))[0]!;
    pick(breach, demon);
    breach.click(slot(breach, 'breach'));
    expect(marked(breach)).toBe(1);
    expect(textOf(breach.root.querySelector('.inspector'))).toMatch(/, breached · blocks nothing/);
    const lullaby = at('lullaby', 'highSummer', 'matriarch', 'gamaliel');
    expect(says(lullaby, 'lullaby')).toBe('Lullaby pick a demon');
    pick(lullaby, demon);
    lullaby.click(slot(lullaby, 'lullaby'));
    expect(textOf(lullaby.root.querySelector('.inspector'))).toMatch(/asleep.*Lullaby acts 25:00/);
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

  it('tell each Hero’s story as the Hero tells it, to no one in particular', () => {
    for (const hero of HERO_IDS) {
      expect(HERO_STORIES[hero]).toMatch(/\bI\b/);
      expect(HERO_STORIES[hero]).not.toMatch(/\byou/i);
    }
  });

  it('agree with the numbers played where an upgrade is named by its minutes', () => {
    for (const ability of Object.values(HERO_ABILITIES).flat())
      (['first', 'second'] as const).forEach((form) => {
        const minutes = upgradeLine(ability, form).match(/(\d+) min/)?.[1];
        if (minutes !== undefined) expect(abilityLine(ability, form), ABILITY_NAMES[ability]).toMatch(new RegExp(`for ${minutes} minutes`, 'i'));
      });
  });
});
