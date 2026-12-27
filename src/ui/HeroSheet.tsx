/**
 * The page of the Heroes (spec 09, Heroes; #537, #538), a sheet on the
 * reports' scrim and card, opened from the panel's Hero group, the one place
 * for them. The three stand by their emblems at its head; the one shown is told
 * under them, its emblem leading and its portrait beside it. One not won is
 * read, and picked here while an item waits. One that is won is grown here
 * for royal jelly (a third ability, two upgrades for each and a third slot,
 * each priced where it stands), and its slots are filled, for this hive while
 * it may still take a Hero or is only given more (`addsTo`), else for the
 * next. Under each ability stand both its upgrades, what each does and a
 * button: its price until it is bought, then whether it is picked. Every
 * control asks `permits`.
 */
import { useState } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import {
  abilitiesOf, addsTo, asGrown, growsNext, growthPrice, hasForm, HERO_ABILITIES, HERO_IDS, heroesWon, itemsOwed, leadsNext, permits, picksHero, showsHeroes, slotsOf, TUNING, waitsFor,
  type Action, type Form, type GameState, type Growth, type HeroAbilityId, type HeroId, type HeroSlot, type Intent,
} from '../engine/engine';
import { fmt } from '../engine/num';
import { Emblem, Portrait } from './heroArt';
import { Modal } from './Modal';
import { sender } from './send';
import { abilityLine, ABILITY_NAMES, HERO_ITEMS, HERO_NAMES, HERO_STORIES, PASSIVE_LINES, standing, upgradeLine } from './heroWords';
import { word } from './words';

export interface HeroSheetProps {
  state: GameState;
  /** The Hero it opens on, or null while it is closed. */
  open: Signal<HeroId | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function HeroSheet(props: HeroSheetProps) {
  return props.open.value !== null && showsHeroes(props.state) ? <Sheet {...props} at={props.open.value} /> : null;
}

/** A Hero ability's two upgrades, as they are listed. */
const UPGRADES = ['first', 'second'] as const;

/** The slots a Hero's page opens with: this hive's while it leads it and may be changed, has a slot empty or has nothing else planned, else as it would lead the next, else its first abilities. */
function slotsAtFirst(s: GameState, hero: HeroId): readonly HeroSlot[] {
  const tree = s.heroes.trees[hero];
  if (s.hero?.id === hero && (picksHero(s) || s.hero.slots.length < slotsOf(tree) || s.heroes.next === null)) return picksHero(s) ? asGrown(tree, hero, s.hero.slots) : s.hero.slots;
  const next = leadsNext(s);
  if (next?.id === hero) return next.slots;
  return abilitiesOf(tree, hero)
    .slice(0, slotsOf(tree))
    .map((ability) => ({ ability, form: 'plain' }));
}

function Sheet({ state: s, open, at, dispatch, now }: HeroSheetProps & { at: HeroId }) {
  const [hero, setHero] = useState<HeroId>(at);
  const [slots, setSlots] = useState(() => slotsAtFirst(s, at));
  const close = () => (open.value = null);
  const send = sender(s, dispatch, now);
  const waits = waitsFor(s, 'lead') !== null;
  const tree = s.heroes.trees[hero];
  const won = heroesWon(s).includes(hero);
  const has = abilitiesOf(tree, hero);
  const places = slotsOf(tree);
  const show = (id: HeroId) => {
    setHero(id);
    setSlots(slotsAtFirst(s, id));
  };
  // With every slot filled, the one taken first gives its place.
  const toggle = (ability: HeroAbilityId) => setSlots(slots.some((t) => t.ability === ability) ? slots.filter((t) => t.ability !== ability) : [...slots.slice(slots.length >= places ? 1 : 0), { ability, form: 'plain' }]);
  /** Picks `form` of `ability`, which takes a slot if it has none. */
  const shape = (ability: HeroAbilityId, form: Form) =>
    setSlots(slots.some((t) => t.ability === ability) ? slots.map((t) => (t.ability === ability ? { ...t, form } : t)) : [...slots.slice(slots.length >= places ? 1 : 0), { ability, form }]);
  /** Buys `grows`: an ability goes into a slot that is empty, an upgrade of one in a slot is picked. */
  const grow = (grows: Growth) => {
    send({ type: 'growHero', hero, grows });
    if (grows.kind === 'ability' && slots.length < places) setSlots([...slots, { ability: grows.ability, form: 'plain' }]);
    if (grows.kind === 'upgrade' && slots.some((t) => t.ability === grows.ability)) shape(grows.ability, grows.form);
  };
  const priced = (grows: Growth, what: string) => {
    const price = growthPrice(grows);
    return (
      <button type="button" class="hero-grow" aria-label={`${what}, ${price} royal jelly`} disabled={permits(s, { type: 'growHero', hero, grows }) !== true} onClick={() => grow(grows)}>
        {price} jelly
      </button>
    );
  };
  const thisHive = picksHero(s) || addsTo(s, hero, slots);
  const lead: Intent = { type: thisHive ? 'lead' : 'planHero', hero, slots };
  const pick: Intent = { type: 'pickItem', hero };
  const third: Growth = { kind: 'slot' };
  return (
    <Modal class="report-modal" card="report hero-sheet" label="Heroes" kind="hero" onDismiss={close} opensOn=".hero-choice [aria-pressed=true]">
      <h2>
        Heroes <span class="works-count">{fmt(s.jelly)} royal jelly</span>
      </h2>
      <div class="choice hero-choice" role="group" aria-label="Hero">
        {HERO_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === hero} data-won={heroesWon(s).includes(id) || undefined} onClick={() => show(id)}>
            <Emblem hero={id} />
            {HERO_NAMES[id]}
          </button>
        ))}
      </div>
      <div class="hero-told">
        <Emblem hero={hero} />
        <Portrait hero={hero} />
        <div>
          <p class="hero-item">
            {HERO_ITEMS[hero]} · {standing(s, hero)}
          </p>
          <p class="hero-story">{HERO_STORIES[hero]}</p>
        </div>
      </div>
      <p class="hero-passive">{PASSIVE_LINES[hero]}.</p>
      <ul class="hero-abilities">
        {HERO_ABILITIES[hero].map((ability) => {
          const slot = slots.find((t) => t.ability === ability);
          const mine = won && has.includes(ability);
          const form = slot?.form ?? 'plain';
          return (
            <li key={ability} data-taken={(won && slot !== undefined) || undefined}>
              {mine ? (
                <button type="button" class="hero-take" aria-pressed={slot !== undefined} disabled={waits} onClick={() => toggle(ability)}>
                  {ABILITY_NAMES[ability]}
                </button>
              ) : (
                <b class="hero-take">{ABILITY_NAMES[ability]}</b>
              )}
              <p class="hero-does">{abilityLine(ability, form)}.</p>
              {won && growsNext(tree, hero, { kind: 'ability', ability }) && priced({ kind: 'ability', ability }, ABILITY_NAMES[ability])}
              <ul class="hero-upgrades" aria-label={`${ABILITY_NAMES[ability]}, its upgrades`}>
                {UPGRADES.map((up) => {
                  const what = upgradeLine(ability, up);
                  return (
                    <li key={up} data-picked={(mine && slot?.form === up) || undefined}>
                      <span>{what}</span>
                      {mine &&
                        (hasForm(tree, ability, up) ? (
                          <button type="button" class="hero-grow" aria-pressed={slot?.form === up} aria-label={`${ABILITY_NAMES[ability]}: ${what}`} disabled={waits} onClick={() => shape(ability, slot?.form === up ? 'plain' : up)}>
                            {slot?.form === up ? 'Picked' : 'Pick'}
                          </button>
                        ) : (
                          priced({ kind: 'upgrade', ability, form: up }, `${ABILITY_NAMES[ability]}: ${what}`)
                        ))}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
        {won && (
          <li data-taken={tree.slot || undefined}>
            <b class="hero-take">Third slot</b>
            <p class="hero-does">{tree.slot ? 'All three go into a hive.' : `A hive takes all three, not ${word(TUNING.heroes.slots)}${has.length > TUNING.heroes.slots ? '' : ', once it has them'}.`}</p>
            {!tree.slot && priced(third, 'Third slot')}
          </li>
        )}
      </ul>
      <div class="hero-foot">
        <p>{won ? `Slots ${slots.length} of ${places}. ${thisHive ? 'For this hive, to its swarm.' : 'For the next hive: this one plays on as it is.'}` : itemsOwed(s) > 0 ? 'One item to pick. The others are still to be found.' : 'A reliquary holds its item, the first taken on each shell past the gate.'}</p>
        <button type="button" class="hero-close" onClick={close}>
          Close
        </button>
        {won ? (
          <button
            type="button"
            class="hero-lead"
            disabled={permits(s, lead) !== true}
            onClick={() => {
              send(lead);
              close();
            }}
          >
            {thisHive ? (s.hero?.id === hero && !picksHero(s) ? 'Add to this hive' : `Lead as the ${HERO_NAMES[hero]}`) : 'Lead the next hive'}
          </button>
        ) : (
          itemsOwed(s) > 0 && (
            <button type="button" class="hero-lead" disabled={permits(s, pick) !== true} onClick={() => send(pick)}>
              {`Take ${HERO_ITEMS[hero]}`}
            </button>
          )
        )}
      </div>
    </Modal>
  );
}
