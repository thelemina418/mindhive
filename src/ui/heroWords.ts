/** The Heroes in words (spec 09, Heroes): who each is, its passive, and what each Hero ability does in each form, by the numbers it plays by. Pure. */
import { FORMS, heroesWon, relicsOwed, leadsOther, servesHere, TUNING, type Form, type GameState, type HeroAbilityId, type HeroId, type SlotReadout } from '../engine/engine';
import { timer, wholeMinutes } from './format';
import { capitalise, word } from './words';

const T = TUNING.heroes;

export const HERO_NAMES: Readonly<Record<HeroId, string>> = { warrior: 'Warrior', architect: 'Architect', matriarch: 'Matriarch' };

/** The relic that brings each Hero. */
export const HERO_RELICS: Readonly<Record<HeroId, string>> = { warrior: 'the Broken Sting', architect: 'the First Cell', matriarch: 'the Cradle' };

/** How a Hero stands with the player: `leads this hive`, `leads the next hive`, both, or the other hive, or whether it is won. */
export function standing(state: GameState, hero: HeroId): string {
  const [here, next] = [state.hero?.id === hero, state.heroes.next?.id === hero];
  if ((here || next) && !leadsOther(state, hero)) return here && next ? 'leads this hive and the next' : here ? 'leads this hive' : 'leads the next hive';
  if (leadsOther(state, hero)) return 'leads the other hive';
  return heroesWon(state).includes(hero) ? 'won' : relicsOwed(state) > 0 ? 'may be picked' : 'not found yet';
}

/** Each Hero's story, the author's, told by the Hero *(2026-12-29)*. */
export const HERO_STORIES: Readonly<Record<HeroId, string>> = {
  warrior: 'I was the last guard standing when the old hive fell. I pulled the sting from the gate and walked out with it. I have defended nothing since.',
  architect: 'The old queen asked me for a hive, and I drew her a city. She laughed. So I left at night with the plans, and everyone who had read them came too.',
  matriarch: 'I never raised a sting. I raised nine hundred daughters through a winter that should have killed them. Any one of them would fly into the dark if I asked.',
};

/** What each Hero gives a hive always. */
export const PASSIVE_LINES: Readonly<Record<HeroId, string>> = {
  warrior: `Each cell taken cuts ${word(T.warrior)} minutes off every cooldown`,
  architect: `The hive may have ${word(T.architect)} Works more`,
  matriarch: 'The hive begins with half as many bees again',
};

export const ABILITY_NAMES: Readonly<Record<HeroAbilityId, string>> = {
  warCry: 'War cry',
  quarry: 'Quarry',
  charge: 'Charge',
  breach: 'Breach',
  riposte: 'Riposte',
  movingDay: 'Moving day',
  sanctuary: 'Sanctuary',
  keystone: 'Keystone',
  footings: 'Footings',
  buttress: 'Buttress',
  highSummer: 'High summer',
  callToArms: 'Call to arms',
  stillness: 'Stillness',
  honeyflow: 'Honeyflow',
  lullaby: 'Lullaby',
};

/** What a Breach takes off the cells it isn't aimed at: `a fifth`. */
const LESS = `a ${['whole', 'half', 'third', 'quarter', 'fifth'][Math.round(1 / T.breach) - 1]}`;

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
      return `One cell of the hollow’s takes ${TIMES[T.quarry]} as much ${time}${form === 'first' ? ', and recovers nothing' : second ? '; when it falls, the next one does' : ''}`;
    case 'charge':
      return `${second ? 'Soldiers and melissae' : 'Soldiers'} crowding work in full ${time}`;
    case 'movingDay':
      return `${capitalise(time)}, the Works at the front move up as cells beside them are taken${second ? ', and each leaves one like it behind' : ''}`;
    case 'sanctuary':
      return `No husk can take one of the hive’s cells${form === 'first' ? ', or those beside it,' : ''} ${time}`;
    case 'keystone':
      return `${form === 'first' ? 'Two Works add' : 'One Work adds'} ${TIMES[T.keystone[at]!]} as much ${time}`;
    case 'highSummer':
      return `Bees hatch${second ? ' and train' : ''} ${TIMES[T.highSummer]} as fast ${time}`;
    case 'callToArms':
      return `A quarter of the workers crowding the honey ${second ? 'lay wax' : 'strike at the front'} ${time}`;
    case 'stillness':
      return `The hollow sends no husk ${time}${second ? ', and its cells recover nothing' : ''}`;
    case 'breach':
      return `One cell of the hollow’s turns no strike or magic away ${time}${form === 'first' ? `, and those beside it ${LESS} less` : second ? `; when it falls, the next one turns ${LESS} less` : ''}`;
    case 'riposte':
      return `${capitalise(time)}, each husk that dies on wax costs the front a minute of strike${second ? ' and cuts a minute off every cooldown' : ''}`;
    case 'footings':
      return `${capitalise(time)}, a cell taken starts at the level of the best beside it${form === 'first' ? `, with ${word(T.footings[at]!)} walls` : second ? ', with a free Work' : ''}`;
    case 'buttress':
      return `Wax is laid ${TIMES[T.buttress.faster]} as fast ${time}${form === 'first' ? ', and costs no honey' : second ? ', and every cell holds one more wall' : ''}`;
    case 'honeyflow':
      return `Workers crowding the honey work in full ${time}${second ? ', and deposits give double' : ''}`;
    case 'lullaby':
      return `${form === 'first' ? 'Every demon of one kind' : 'One demon'} sleeps ${time}${second ? ', and its cell recovers nothing' : ''}`;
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
    case 'movingDay':
      return first ? acts : 'Each leaves one like it behind, which the Lodge doesn’t count';
    case 'sanctuary':
      return first ? 'Keeps the cells beside it too' : acts;
    case 'keystone':
      return first ? 'Goes to two Works' : `The Work adds ${TIMES[T.keystone[at]!]} as much`;
    case 'highSummer':
      return first ? acts : 'Bees train as much faster too';
    case 'callToArms':
      return first ? acts : 'The workers lay wax instead';
    case 'stillness':
      return first ? acts : 'The hollow’s cells recover nothing';
    case 'breach':
      return first ? `The cells beside it turn ${LESS} less away` : `When the cell falls, it moves on: the next turns ${LESS} less away`;
    case 'riposte':
      return first ? acts : 'Each also cuts a minute off every cooldown';
    case 'footings':
      return first ? `Each starts with ${word(T.footings[at]!)} walls` : 'Each comes with a Work the Lodge doesn’t count: a Granary on a deposit, else a Gatehouse';
    case 'buttress':
      return first ? 'The wax costs no honey' : 'Every cell holds one more wall';
    case 'honeyflow':
      return first ? acts : 'Deposits give double';
    case 'lullaby':
      return first ? 'Every demon of its kind sleeps' : 'Its cell recovers nothing';
  }
}

/** Where a Hero ability that is aimed goes, as its button asks for it. */
const AIM_WORDS: Readonly<Partial<Record<HeroAbilityId, string>>> = { quarry: 'pick a cell of the hollow’s', sanctuary: 'pick a held cell', keystone: 'pick a Work', breach: 'pick a cell of the hollow’s', lullaby: 'pick a demon' };

/** What the button of `ability` says where it can't be set off on `cell`: that it does nothing on this shell, the cell it asks for, or why this one won't do. */
export function asksFor(state: GameState, ability: HeroAbilityId, cell: string | null): string {
  const side = cell === null ? null : state.map.cells[cell]?.side;
  if (ability === 'lullaby' && state.hero !== null && !servesHere(state, state.hero, ability)) return 'no demon stands here';
  if (ability === 'breach' && (side === 'shell' || (state.hero !== null && !servesHere(state, state.hero, ability)))) return side === 'shell' ? 'this cell turns nothing away' : 'no cell here turns anything away';
  if (ability === 'sanctuary' && side === 'hive') return 'no husk strikes here';
  return AIM_WORDS[ability] ?? 'nothing to do here';
}

/** A cooldown's focus time left, to the minute: `43 min of focus`. */
export const waitWords = (seconds: number): string => `${Math.max(1, wholeMinutes(seconds))} min of focus`;

/** How a slot stands, in words: `acts 8:12`, `ready in 43 min of focus`, `ready`. `ahead` turns the hive's seconds into real ones. */
export const slotWords = (slot: SlotReadout, ahead: (seconds: number) => number): string => (slot.acts > 0 ? `acts ${timer(ahead(slot.acts))}` : slot.ready ? 'ready' : `ready in ${waitWords(slot.wait)}`);
