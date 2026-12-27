/**
 * The page of the Heroes (spec 09, Heroes; #537, #538, #555), a sheet on the
 * reports' scrim and card, opened from the Hero at the panel's head, the one
 * place for them. The three stand by their emblems at its top. The one shown
 * is a figure of large cells that share their edges: its portrait, and its
 * three slots round it, each with the icon of the ability it holds. Under
 * them stand the abilities in no slot, those not had yet with a lock. One
 * cell is chosen at a time, and what it is stands beside the figure: the
 * Hero's story and what it always gives; an ability, what it does, its
 * cooldown and its two upgrades, to buy or change; a slot and its price. A
 * Hero not won is read, and picked here while an item waits. All that grows is
 * paid in its own renown. Slots are filled for this hive while it may still
 * take a Hero or is only given more (`addsTo`), else for the next. Every
 * control asks `permits`.
 */
import { useState } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import {
  abilitiesOf, addsTo, asGrown, cooldownOf, growsNext, growthPrice, hasForm, HERO_ABILITIES, HERO_IDS, heroesWon, isAimed, itemsOwed, leadsNext, permits, picksHero, renown, renownFrom, shellOf, showsHeroes, slotsOf, waitsFor,
  type Action, type GameState, type Growth, type HeroAbilityId, type HeroId, type HeroSlot, type Intent,
} from '../engine/engine';
import { AbilityMark, Face, Lock } from './abilityArt';
import { Emblem, PortraitMark } from './heroArt';
import { Modal } from './Modal';
import { sender } from './send';
import { abilityLine, ABILITY_NAMES, HERO_ITEMS, HERO_NAMES, HERO_STORIES, PASSIVE_LINES, standing, upgradeLine } from './heroWords';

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

/** Where the three slots stand, round the portrait's right. */
const PLACES = ['ne', 'e', 'se'] as const;

/** The cell chosen: the Hero, one of its abilities, or a slot with none. */
type Chosen = 'hero' | 'slot' | HeroAbilityId;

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
  const [chosen, choose] = useState<Chosen>('hero');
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
    choose('hero');
  };
  /** Puts `ability` in the slot at `i`, or in the first empty one. */
  const put = (ability: HeroAbilityId, i = slots.length) => setSlots([...slots.slice(0, i), { ability, form: 'plain' }, ...slots.slice(i + 1)]);
  const shape = (ability: HeroAbilityId, form: HeroSlot['form']) => setSlots(slots.map((t) => (t.ability === ability ? { ...t, form } : t)));
  /** Buys `grows`: an ability goes into a slot that is empty, an upgrade of one in a slot is picked. */
  const grow = (grows: Growth) => {
    send({ type: 'growHero', hero, grows });
    if (grows.kind === 'ability' && slots.length < places) put(grows.ability);
    if (grows.kind === 'upgrade') shape(grows.ability, grows.form);
  };
  const priced = (grows: Growth, what: string) => (
    <button type="button" class="hero-grow" aria-label={`${what}, ${growthPrice(tree, grows)} renown`} disabled={permits(s, { type: 'growHero', hero, grows }) !== true} onClick={() => grow(grows)}>
      {growthPrice(tree, grows)} renown
    </button>
  );
  const thisHive = picksHero(s) || addsTo(s, hero, slots);
  const lead: Intent = { type: thisHive ? 'lead' : 'planHero', hero, slots };
  const pick: Intent = { type: 'pickItem', hero };
  const resting = HERO_ABILITIES[hero].filter((a) => !slots.some((t) => t.ability === a));
  const cellOf = (ability: HeroAbilityId) => {
    const had = !won || has.includes(ability);
    return (
      <button key={ability} type="button" class="hex-cell" data-ability={ability} data-had={had || undefined} aria-pressed={chosen === ability} aria-label={`${ABILITY_NAMES[ability]}${had ? '' : ', not had yet'}`} onClick={() => choose(ability)}>
        <Face>
          <g transform={had ? undefined : 'translate(0 -5) scale(.86)'}>
            <AbilityMark ability={ability} />
          </g>
          {!had && <Lock />}
        </Face>
      </button>
    );
  };
  return (
    <Modal class="report-modal" card="report hero-sheet" label="Heroes" kind="hero" onDismiss={close} opensOn=".hero-choice [aria-pressed=true]">
      <div class="choice hero-choice" role="group" aria-label="Hero">
        {HERO_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === hero} data-won={heroesWon(s).includes(id) || undefined} onClick={() => show(id)}>
            <Emblem hero={id} />
            {HERO_NAMES[id]}
          </button>
        ))}
      </div>
      <div class="hero-body">
        <div class="hero-figure" role="group" aria-label={`${HERO_NAMES[hero]}, its slots`}>
          <button type="button" class="hex-cell" data-place="hero" aria-pressed={chosen === 'hero'} aria-label={HERO_NAMES[hero]} onClick={() => choose('hero')}>
            <Face>
              <PortraitMark hero={hero} id={`portrait-${hero}`} />
            </Face>
          </button>
          {PLACES.map((place, i) => {
            const slot = slots[i];
            return (
              <div key={place} class="hero-place" data-place={place}>
                {slot !== undefined ? (
                  cellOf(slot.ability)
                ) : (
                  <button type="button" class="hex-cell" aria-pressed={chosen === 'slot'} aria-label={i < places ? 'Empty slot' : 'Third slot, not had yet'} onClick={() => choose('slot')}>
                    <Face>{i >= places && <Lock />}</Face>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div class="hero-told">
          {chosen === 'hero' ? (
            <>
              <h2>
                {HERO_NAMES[hero]} {won && <span class="hero-renown">{renown(s, hero)} renown</span>}
              </h2>
              <p class="hero-item">
                {HERO_ITEMS[hero]} · {standing(s, hero)}
              </p>
              <p class="hero-story">{HERO_STORIES[hero]}</p>
              <p class="hero-passive">{PASSIVE_LINES[hero]}.</p>
              {won && <p class="hero-item">{earns(s, hero)}</p>}
            </>
          ) : chosen === 'slot' ? (
            <>
              <h2>
                {slots.length < places ? 'Empty slot' : 'Third slot'} {won && <span class="hero-renown">{renown(s, hero)} renown</span>}
              </h2>
              <p class="hero-does">{slots.length < places ? 'Choose an ability below to put here.' : 'A hive takes three abilities, not two.'}</p>
              {won && !tree.slot && slots.length >= places && (
                <div class="hero-acts">
                  {priced({ kind: 'slot' }, 'Third slot')}
                  {has.length <= places && <span>once it has a third ability</span>}
                </div>
              )}
            </>
          ) : (
            <Told s={s} hero={hero} ability={chosen} won={won} slots={slots} places={places} waits={waits} put={put} shape={shape} priced={priced} />
          )}
        </div>
      </div>
      <div class="hero-rest" role="group" aria-label="In no slot">
        {resting.map(cellOf)}
        <p>{resting.length === 0 ? 'Every ability is in a slot.' : 'In no slot'}</p>
      </div>
      <div class="hero-foot">
        <p>{won ? (thisHive ? 'For this hive, to its swarm.' : 'For the next hive: this one plays on as it is.') : itemsOwed(s) > 0 ? 'One item to pick. The others are still to be found.' : 'A reliquary holds its item, the first taken on each shell past the gate.'}</p>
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

/** What banishing the shell attempted would earn `hero`: `Earns 2 renown as its hive banishes Gamaliel.` */
function earns(s: GameState, hero: HeroId): string {
  const { id, name } = shellOf(s);
  const more = renownFrom(s, hero, id);
  return more === 0 ? `Has banished ${name}, which gives no more renown. Each shell gives it once.` : `Earns ${more} renown as a hive it leads banishes ${name}, once.`;
}

/** An ability chosen: what it does in the form it has, its cooldown, its place in the slots, and its two upgrades. */
function Told({ s, hero, ability, won, slots, places, waits, put, shape, priced }: { s: GameState; hero: HeroId; ability: HeroAbilityId; won: boolean; slots: readonly HeroSlot[]; places: number; waits: boolean; put: (ability: HeroAbilityId, i?: number) => void; shape: (ability: HeroAbilityId, form: HeroSlot['form']) => void; priced: (grows: Growth, what: string) => preact.JSX.Element }) {
  const tree = s.heroes.trees[hero];
  const slot = slots.find((t) => t.ability === ability);
  const mine = won && abilitiesOf(tree, hero).includes(ability);
  const form = slot?.form ?? 'plain';
  const name = ABILITY_NAMES[ability];
  return (
    <>
      <h2>
        {name} {won && <span class="hero-renown">{renown(s, hero)} renown</span>}
      </h2>
      <p class="hero-does">{abilityLine(ability, form)}.</p>
      <p class="hero-item">
        {isAimed(ability) ? 'Aimed at a cell' : 'For the whole hive'} · {cooldownOf(ability, form) / 60} min of focus to come back
      </p>
      {won && slot === undefined && (
        <div class="hero-acts">
          {!mine && growsNext(tree, hero, { kind: 'ability', ability }) && (
            <>
              <span>Not had yet</span>
              {priced({ kind: 'ability', ability }, name)}
            </>
          )}
          {mine && slots.length < places && (
            <button type="button" disabled={waits} onClick={() => put(ability)}>
              Put in the empty slot
            </button>
          )}
          {mine &&
            slots.length >= places &&
            slots.map((t, i) => (
              <button key={t.ability} type="button" disabled={waits} onClick={() => put(ability, i)}>
                In place of {ABILITY_NAMES[t.ability]}
              </button>
            ))}
        </div>
      )}
      <ul class="hero-upgrades" aria-label={`${name}, its upgrades`} data-had={mine || undefined}>
        {UPGRADES.map((up) => {
          const what = upgradeLine(ability, up);
          const on = mine && slot?.form === up;
          return (
            <li key={up} data-picked={on || undefined}>
              <span>{what}</span>
              {mine &&
                (hasForm(tree, ability, up) ? (
                  <button type="button" class="hero-grow" aria-pressed={on} aria-label={`${name}: ${what}`} disabled={waits || slot === undefined} onClick={() => shape(ability, on ? 'plain' : up)}>
                    {on ? 'Picked' : 'Pick'}
                  </button>
                ) : (
                  priced({ kind: 'upgrade', ability, form: up }, `${name}: ${what}`)
                ))}
            </li>
          );
        })}
      </ul>
    </>
  );
}
