/** The Heroes in words (spec 09, Heroes): who each is, its passive, and what each Hero ability does in each form, by the numbers it plays by. Pure. */
import { FORMS, heroesWon, itemsOwed, TUNING, type Form, type GameState, type HeroAbilityId, type HeroId, type SlotReadout } from '../engine/engine';
import { timer, wholeMinutes } from './format';
import { word } from './words';

const T = TUNING.heroes;

export const HERO_NAMES: Readonly<Record<HeroId, string>> = { warrior: 'Warrior', architect: 'Architect', matriarch: 'Matriarch' };

/** The item that brings each Hero. */
export const HERO_ITEMS: Readonly<Record<HeroId, string>> = { warrior: 'the Broken Sting', architect: 'the First Cell', matriarch: 'the Cradle' };

/** How a Hero stands with the player: `leads this hive`, `leads the next hive`, both, or whether it is won. */
export function standing(state: GameState, hero: HeroId): string {
  const [here, next] = [state.hero?.id === hero, state.heroes.next?.id === hero];
  if (here || next) return here && next ? 'leads this hive and the next' : here ? 'leads this hive' : 'leads the next hive';
  return heroesWon(state).includes(hero) ? 'won' : itemsOwed(state) > 0 ? 'may be picked' : 'not found yet';
}

/** Each Hero's story, the author's. */
export const HERO_STORIES: Readonly<Record<HeroId, string>> = {
  warrior: 'The last guard standing when the old hive fell. Pulled the sting from the gate and walked out with it, and has defended nothing since.',
  architect: 'The old queen asked for a hive and was drawn a city. She laughed, so the plans left at night, and so did everyone who had read them.',
  matriarch: 'Never raised a sting. Raised nine hundred daughters through a winter that should have killed them, and any one of them would fly into the dark if asked.',
};

/** What each Hero gives a hive always. */
export const PASSIVE_LINES: Readonly<Record<HeroId, string>> = {
  warrior: `Each cell taken cuts ${word(T.warrior)} minutes off every cooldown`,
  architect: 'Works are built twice as fast',
  matriarch: 'The hive begins with half as many bees again',
};

export const ABILITY_NAMES: Readonly<Record<HeroAbilityId, string>> = {
  warCry: 'War cry',
  quarry: 'Quarry',
  charge: 'Charge',
  raisingDay: 'Raising day',
  sanctuary: 'Sanctuary',
  keystone: 'Keystone',
  highSummer: 'High summer',
  callToArms: 'Call to arms',
  stillness: 'Stillness',
};

const TIMES = ['', 'once', 'twice', 'three times', 'four times'];

/** What `ability` does in `form`: `Soldiers strike twice as hard for 10 minutes`. */
export function abilityLine(ability: HeroAbilityId, form: Form): string {
  const at = FORMS.indexOf(form);
  const time = `for ${T.minutes[ability][at]} minutes`;
  const second = form === 'second';
  switch (ability) {
    case 'warCry':
      return `Soldiers strike ${TIMES[T.warCry[at]!]} as hard ${time}`;
    case 'quarry':
      return `One cell of the shell’s takes ${TIMES[T.quarry]} as much ${time}${form === 'first' ? ', and recovers nothing' : second ? '; when it falls, the next one does' : ''}`;
    case 'charge':
      return `${second ? 'Soldiers and melissae' : 'Soldiers'} crowding work in full ${time}`;
    case 'raisingDay':
      return `Every builder works on one cell, in full, ${time}${form === 'first' ? '; the cells beside it gain half as much' : second ? '; the Work ordered there then stands, and the Lodge doesn’t count it' : ''}`;
    case 'sanctuary':
      return `No husk can take one of the hive’s cells${form === 'first' ? ', or those beside it,' : ''} ${time}`;
    case 'keystone':
      return `${form === 'first' ? 'Two Works add' : 'One Work adds'} ${TIMES[T.keystone[at]!]} as much ${time}`;
    case 'highSummer':
      return `Bees hatch${second ? ' and train' : ''} ${TIMES[T.highSummer]} as fast ${time}`;
    case 'callToArms':
      return `A quarter of the workers crowding the honey ${second ? 'lay wax' : 'strike at the front'} ${time}`;
    case 'stillness':
      return `The shell sends no husk ${time}${second ? ', and its cells recover nothing' : ''}`;
  }
}

/** What each of `ability`'s two upgrades changes, as it is bought: `Acts for 20 minutes`. */
export function upgradeLine(ability: HeroAbilityId, form: Exclude<Form, 'plain'>): string {
  const at = FORMS.indexOf(form);
  const acts = `Acts for ${T.minutes[ability][at]} minutes`;
  const first = form === 'first';
  switch (ability) {
    case 'warCry':
      return first ? acts : `Strikes ${TIMES[T.warCry[at]!]} as hard, for ${T.minutes.warCry[at]} minutes`;
    case 'quarry':
      return first ? 'The cell recovers nothing' : 'When the cell falls, it moves on to the next';
    case 'charge':
      return first ? acts : 'Melissae work in full too';
    case 'raisingDay':
      return first ? 'The cells beside it gain half as much' : 'The Work ordered there stands at the end, and the Lodge doesn’t count it';
    case 'sanctuary':
      return first ? 'Keeps the cells beside it too' : acts;
    case 'keystone':
      return first ? 'Goes to two Works' : `The Work adds ${TIMES[T.keystone[at]!]} as much`;
    case 'highSummer':
      return first ? acts : 'Bees train as much faster too';
    case 'callToArms':
      return first ? acts : 'The workers lay wax instead';
    case 'stillness':
      return first ? acts : 'The shell’s cells recover nothing';
  }
}

/** Where a Hero ability that is aimed goes, as its button asks for it. */
const AIM_WORDS: Readonly<Partial<Record<HeroAbilityId, string>>> = { quarry: 'pick a cell of the shell’s', raisingDay: 'pick a held cell', sanctuary: 'pick a held cell', keystone: 'pick a Work' };

/** What the button of `ability` says where it can't be set off on `cell`: the cell it asks for, or why this one won't do. */
export const asksFor = (state: GameState, ability: HeroAbilityId, cell: string | null): string =>
  ability === 'sanctuary' && cell !== null && state.map.cells[cell]?.side === 'hive' ? 'no husk strikes here' : (AIM_WORDS[ability] ?? 'nothing to do here');

/** A cooldown's focus time left, to the minute: `43 min of focus`. */
export const waitWords = (seconds: number): string => `${Math.max(1, wholeMinutes(seconds))} min of focus`;

/** How a slot stands, in words: `acts 8:12`, `ready in 43 min of focus`, `ready`. `ahead` turns the hive's seconds into real ones. */
export const slotWords = (slot: SlotReadout, ahead: (seconds: number) => number): string => (slot.acts > 0 ? `acts ${timer(ahead(slot.acts))}` : slot.ready ? 'ready' : `ready in ${waitWords(slot.wait)}`);
