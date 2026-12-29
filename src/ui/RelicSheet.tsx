/**
 * The choice of a Hero (spec 09, Heroes), a sheet on the reports' scrim and
 * card: the relics that may be taken, each drawn large in a cell with its
 * name, and under them the Hero that the one pointed out brings, by its
 * portrait and in its own words, with what it always gives and the abilities
 * it begins with. What its tree sells later is left to its own page
 * (`HeroSheet.tsx`). It opens by itself once, as the report of the session
 * that brought a relic is closed; put off, `Choose a Hero` opens it again.
 * Taking a relic where no Hero leads or is to lead makes its Hero lead.
 */
import { useSignal, type Signal } from '@preact/signals';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cooldownOf, HERO_IDS, heroesWon, leadsNext, permits, relicsOwed, startsWith, type Action, type GameState, type HeroId } from '../engine/engine';
import { AbilityMark, Face } from './abilityArt';
import { EmblemMark, Portrait } from './heroArt';
import { slotsAtFirst } from './heroSlots';
import { abilityLine, ABILITY_NAMES, HERO_NAMES, HERO_RELICS, HERO_STORIES, PASSIVE_LINES } from './heroWords';
import { Modal } from './Modal';
import { capitalise } from './words';

/** Whether the choice is open: opened as a report is closed with more relics waiting than it was last opened for. UI state, never saved. */
export function useRelics(s: GameState): Signal<boolean> {
  const open = useSignal(false);
  const reported = useRef(false);
  const offered = useRef(0);
  const reports = s.report !== null || s.honesty !== null;
  const owed = relicsOwed(s);
  useLayoutEffect(() => {
    if (reported.current && !reports && owed > offered.current && s.session.mode === 'tending') {
      open.value = true;
      offered.current = owed;
    }
    if (owed === 0) offered.current = 0;
    reported.current = reports;
  }, [reports, owed]);
  return open;
}

export interface RelicSheetProps {
  state: GameState;
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export const RelicSheet = (props: RelicSheetProps) => (props.open.value && relicsOwed(props.state) > 0 ? <Sheet {...props} /> : null);

function Sheet({ state: s, open, dispatch, now }: RelicSheetProps) {
  const left = HERO_IDS.filter((id) => !heroesWon(s).includes(id));
  const [shown, show] = useState<HeroId>(left[0]!);
  const close = () => (open.value = false);
  const first = left.length === HERO_IDS.length;
  // With no Hero to lead this hive or the next, the one taken does.
  const leads = leadsNext(s) === null;
  const take = () => {
    const at = now();
    dispatch({ type: 'pickRelic', hero: shown, at });
    if (leads) dispatch({ type: 'lead', hero: shown, slots: slotsAtFirst(s, shown), at });
    close();
  };
  return (
    <Modal class="report-modal" card="report relic-sheet" label="Choose a Hero" kind="relic" onDismiss={close} opensOn=".relics [aria-pressed=true]">
      <h2>Choose a Hero</h2>
      <p class="relic-lead">{first ? 'Three relics lie past the Gate, each with its Hero. Take one; the others are found further on.' : 'A reliquary held these relics, each with its Hero. Take one; the other is found further on.'}</p>
      <div class="relics" role="group" aria-label="Relics">
        {left.map((id) => (
          <button key={id} type="button" class="relic" aria-pressed={id === shown} aria-label={`${capitalise(HERO_RELICS[id])}, ${HERO_NAMES[id]}`} onClick={() => show(id)}>
            <span class="hex-cell">
              <Face>
                <g transform="scale(.74)">
                  <EmblemMark hero={id} />
                </g>
              </Face>
            </span>
            {capitalise(HERO_RELICS[id])}
          </button>
        ))}
      </div>
      <div class="relic-hero" aria-live="polite">
        <Portrait hero={shown} id="relic" />
        <div>
          <h3>{HERO_NAMES[shown]}</h3>
          <blockquote class="hero-story">{HERO_STORIES[shown]}</blockquote>
          <p class="hero-passive">{PASSIVE_LINES[shown]}.</p>
        </div>
      </div>
      <ul class="hero-abilities" aria-label={`Abilities of the ${HERO_NAMES[shown]}`}>
        {startsWith(shown).map((ability) => (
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
        <p>{leads ? `The ${HERO_NAMES[shown]} then leads this hive and the next.` : `The ${HERO_NAMES[shown]} may then be chosen to lead the next hive.`}</p>
        <button type="button" onClick={close}>
          Later
        </button>
        <button type="button" class="hero-lead" disabled={permits(s, { type: 'pickRelic', hero: shown }) !== true} onClick={take}>
          Take {HERO_RELICS[shown]}
        </button>
      </div>
    </Modal>
  );
}
