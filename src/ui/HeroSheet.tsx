/**
 * The sheet of the Hero (spec 09, Heroes; #537), on the reports' scrim and
 * card. While the hive may still take one (`picksHero`) it is where the Hero
 * is chosen: the three by name, the one shown with its story and what it
 * always gives, and its Hero abilities, as many of them taken as it has
 * slots, each in one of its forms. Once one leads the hive for good, the
 * sheet reads it. Every control asks `permits`.
 */
import { useState } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { FORMS, HERO_ABILITIES, HERO_IDS, permits, picksHero, showsHeroes, TUNING, waitsFor, type Action, type Form, type GameState, type HeroAbilityId, type HeroId, type HeroSlot, type Intent } from '../engine/engine';
import { Modal } from './Modal';
import { sender } from './send';
import { abilityLine, ABILITY_NAMES, FORM_WORDS, HERO_ITEMS, HERO_NAMES, HERO_STORIES, PASSIVE_LINES } from './heroWords';
import { word } from './words';

export interface HeroSheetProps {
  state: GameState;
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function HeroSheet(props: HeroSheetProps) {
  return props.open.value && showsHeroes(props.state) ? <Sheet {...props} /> : null;
}

const SLOTS = TUNING.heroes.slots;
/** A Hero's slots before the player has chosen: its first abilities, as they start. */
const first = (hero: HeroId): readonly HeroSlot[] => HERO_ABILITIES[hero].slice(0, SLOTS).map((ability) => ({ ability, form: 'plain' }));

function Sheet({ state: s, open, dispatch, now }: HeroSheetProps) {
  const picks = picksHero(s) && waitsFor(s, 'lead') === null;
  const [hero, setHero] = useState<HeroId>(s.hero?.id ?? 'warrior');
  const [slots, setSlots] = useState<readonly HeroSlot[]>(s.hero?.slots ?? first(hero));
  // The forms last chosen, those of the ability in no slot among them.
  const [forms, setForms] = useState<Partial<Record<HeroAbilityId, Form>>>({});
  const close = () => (open.value = false);
  const formOf = (ability: HeroAbilityId): Form => slots.find((t) => t.ability === ability)?.form ?? forms[ability] ?? 'plain';
  const show = (id: HeroId) => {
    setHero(id);
    setSlots(s.hero?.id === id ? s.hero.slots : first(id));
  };
  // With every slot filled, the one taken first gives its place.
  const toggle = (ability: HeroAbilityId) => setSlots(slots.some((t) => t.ability === ability) ? slots.filter((t) => t.ability !== ability) : [...slots.slice(slots.length >= SLOTS ? 1 : 0), { ability, form: formOf(ability) }]);
  const shape = (ability: HeroAbilityId, form: Form) => {
    setForms({ ...forms, [ability]: form });
    setSlots(slots.map((t) => (t.ability === ability ? { ...t, form } : t)));
  };
  const lead: Intent = { type: 'lead', hero, slots };
  return (
    <Modal class="report-modal" card="report hero-sheet" label="Hero" kind="hero" onDismiss={close} opensOn=".hero-close">
      <h2>{picks ? 'Who leads this hive' : HERO_NAMES[hero]}</h2>
      {picks && (
        <div class="choice hero-choice" role="group" aria-label="Hero">
          {HERO_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === hero} onClick={() => show(id)}>
              {HERO_NAMES[id]}
            </button>
          ))}
        </div>
      )}
      <p class="hero-item">{HERO_ITEMS[hero]}</p>
      <p class="hero-story">{HERO_STORIES[hero]}</p>
      <p class="hero-passive">{PASSIVE_LINES[hero]}.</p>
      <ul class="hero-abilities">
        {HERO_ABILITIES[hero].map((ability) => {
          const taken = slots.some((t) => t.ability === ability);
          if (!picks && !taken) return null;
          return (
            <li key={ability} data-taken={taken || undefined}>
              {picks ? (
                <button type="button" class="hero-take" aria-pressed={taken} onClick={() => toggle(ability)}>
                  {ABILITY_NAMES[ability]}
                </button>
              ) : (
                <b class="hero-take">{ABILITY_NAMES[ability]}</b>
              )}
              <p class="hero-does">{abilityLine(ability, formOf(ability))}.</p>
              {picks && (
                <div class="choice hero-forms" role="group" aria-label={`${ABILITY_NAMES[ability]}, its form`}>
                  {FORMS.map((form, i) => (
                    <button key={form} type="button" aria-pressed={formOf(ability) === form} onClick={() => shape(ability, form)}>
                      {FORM_WORDS[ability][i]}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div class="hero-foot">
        <p>{picks ? `Takes ${word(SLOTS)} of the three. Set off in tending; ${TUNING.heroes.cooldown.cell} or ${TUNING.heroes.cooldown.other} minutes of focus ready one again.` : 'It leads this hive to its swarm.'}</p>
        <button type="button" class="hero-close" onClick={close}>
          Close
        </button>
        {picks && (
          <button
            type="button"
            class="hero-lead"
            disabled={permits(s, lead) !== true}
            onClick={() => {
              sender(s, dispatch, now)(lead);
              close();
            }}
          >
            {`Lead as the ${HERO_NAMES[hero]}`}
          </button>
        )}
      </div>
    </Modal>
  );
}
