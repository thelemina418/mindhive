/**
 * What a Hero does, plainly, once the story has told of the meeting with it
 * (spec 09, Heroes; ADR 0043): a card on the reports' scrim, with its
 * portrait and its relic, what it always gives, the abilities it begins with
 * and whom it leads. What its tree sells later is left to its own page
 * (`HeroSheet.tsx`). Shown once; a page reloaded over it has it on that page.
 */
import type { Signal } from '@preact/signals';
import { cooldownOf, leadsNext, startsWith, type GameState, type HeroId } from '../engine/engine';
import { AbilityMark, Face } from './abilityArt';
import { Portrait } from './heroArt';
import { abilityLine, ABILITY_NAMES, HERO_NAMES, HERO_RELICS, PASSIVE_LINES } from './heroWords';
import { Modal } from './Modal';
import { capitalise } from './words';

export function Joined({ state: s, open }: { state: GameState; open: Signal<HeroId | null> }) {
  const hero = open.value;
  if (hero === null) return null;
  const name = HERO_NAMES[hero];
  const leads = s.hero?.id === hero && leadsNext(s)?.id === hero;
  const close = () => (open.value = null);
  return (
    <Modal class="report-modal" card="report joined" label={`The ${name} joins you`} kind="joined" onDismiss={close} opensOn=".hero-lead">
      <div class="joined-who">
        <Portrait hero={hero} id="joined" />
        <div>
          <h2>The {name} joins you</h2>
          <p class="hero-item">{capitalise(HERO_RELICS[hero])}</p>
          <p class="hero-passive">{PASSIVE_LINES[hero]}.</p>
        </div>
      </div>
      <ul class="hero-abilities" aria-label={`Abilities of the ${name}`}>
        {startsWith(hero).map((ability) => (
          <li key={ability}>
            <span class="hex-cell">
              <Face>
                <AbilityMark ability={ability} />
              </Face>
            </span>
            <span>
              <b>{ABILITY_NAMES[ability]}</b> <span class="back">back in {cooldownOf(ability, 'plain') / 60} min</span> <span class="does">{abilityLine(ability, 'plain')}.</span>
            </span>
          </li>
        ))}
      </ul>
      <div class="hero-foot">
        <p>{leads ? `A Hero leads a hive. The ${name} leads this one and the next.` : `The ${name} can lead your next hive: choose who does at the crossroads.`}</p>
        <button type="button" class="hero-lead" onClick={close}>
          Continue
        </button>
      </div>
    </Modal>
  );
}
