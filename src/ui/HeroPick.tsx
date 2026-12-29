/**
 * Who leads, on the Tree (spec 09, Heroes; #577, #579): the three Heroes as
 * cells that share their edges, each by its emblem, the one chosen filled
 * with ink; and beside them one Hero, by its portrait and its name, with what
 * it always gives, and under both a row for each of its abilities, with what
 * it does and its cooldown (#584). Pressing a cell shows its Hero, and chooses
 * one won for the next hive, in a session too (#589), or in tending for this
 * one while it has played nothing. The one shown and not chosen, not won yet, has a heavy line round its cell, and says why. `Abilities` opens its
 * page. `permits` answers for each.
 */
import { useRef, useState } from 'preact/hooks';
import { abilitiesOf, asGrown, cooldownOf, heroesWon, relicsOwed, leadsNext, leadsOther, permits, picksHero, showsHeroes, type GameState, type HeroId, type HeroSlot, type Intent } from '../engine/engine';
import { AbilityMark, Face, Lock } from './abilityArt';
import { EmblemMark, Portrait } from './heroArt';
import { inSession } from './MarkRow';
import { abilityLine, ABILITY_NAMES, HERO_NAMES, PASSIVE_LINES } from './heroWords';
import { slotsAtFirst } from './heroSlots';

/** The Heroes in the cells' order: two side by side and one under both. */
const PLACES: readonly (readonly [HeroId, string])[] = [
  ['warrior', 'nw'],
  ['architect', 'ne'],
  ['matriarch', 's'],
];

export interface HeroPickProps {
  state: GameState;
  send: (intent: Intent) => void;
  /** Opens the Heroes' page, or with a relic waiting and the Hero not won, the choice of one. */
  onHero?: ((hero: HeroId) => void) | undefined;
  /** Whether it is for the second hive, not begun yet (#605). */
  second?: boolean;
}

export function HeroPick({ state: s, send, onHero, second = false }: HeroPickProps) {
  // The slots each was last chosen with while the Tree is open: looking at another and coming back loses none.
  const kept = useRef<Partial<Record<HeroId, readonly HeroSlot[]>>>({});
  // The Hero looked at, until one is chosen; the one chosen when none is.
  const [looked, look] = useState<HeroId | null>(null);
  if (!showsHeroes(s)) return null;
  // This hive's while it may still be chosen; in a session, as always after, the next one's (#589).
  const here = !second && picksHero(s) && !inSession(s);
  const chosen = here ? s.hero : leadsNext(s);
  if (chosen !== null) kept.current[chosen.id] = chosen.slots;
  const won = heroesWon(s);
  const hive = here ? 'this hive' : second ? 'the second hive' : 'the next hive';
  const shown = looked ?? chosen?.id ?? won.find((id) => !leadsOther(s, id)) ?? won[0] ?? 'warrior';
  const slots = (id: HeroId) => asGrown(s.heroes.trees[id], id, kept.current[id] ?? slotsAtFirst(s, id));
  const stands = !won.includes(shown)
    ? relicsOwed(s) > 0
      ? 'Not won yet: a relic waits to be chosen'
      : 'Not won yet: a reliquary holds its relic'
    : leadsOther(s, shown)
      ? 'Leads the other hive'
    : chosen === null
      ? `Choose who leads ${hive}`
      : null;
  const abilities: readonly HeroSlot[] = won.includes(shown) ? slots(shown) : abilitiesOf(s.heroes.trees[shown], shown).map((ability) => ({ ability, form: 'plain' }));
  return (
    <section class="tree-group hero-chosen" aria-label="Hero">
      <div class="tree-head">
        <h2 class="label">Hero</h2>
        {here && <span>for this hive</span>}
      </div>
      <div class="hero-pair">
        <div class="hero-cells" role="group" aria-label={`Who leads ${hive}`}>
          {PLACES.map(([id, place]) => {
            const has = won.includes(id);
            const on = chosen?.id === id;
            return (
              <button
                key={id}
                type="button"
                class="hex-cell"
                data-place={place}
                data-won={has || undefined}
                data-shown={id === shown || undefined}
                aria-pressed={has ? on : undefined}
                aria-label={has ? HERO_NAMES[id] : `${HERO_NAMES[id]}, not won yet`}
                onClick={() => {
                  const intent: Intent = { type: here ? 'lead' : 'planHero', hero: id, slots: slots(id) };
                  const may = has && !on && permits(s, intent) === true;
                  look(may ? null : id);
                  if (may) send(intent);
                }}
              >
                <Face>
                  <g transform={has ? 'scale(.72)' : 'translate(0 -6) scale(.56)'}>
                    <EmblemMark hero={id} />
                  </g>
                  {!has && <Lock />}
                </Face>
              </button>
            );
          })}
        </div>
        <Portrait hero={shown} id="shown" />
        <div class="hero-chose" aria-live="polite">
          <p class="hero-who">{HERO_NAMES[shown]}</p>
          <button type="button" aria-haspopup="dialog" onClick={() => onHero?.(shown)}>
            {relicsOwed(s) > 0 && !won.includes(shown) ? 'Choose a relic' : 'Abilities'}
          </button>
          <p class="hero-gives">{PASSIVE_LINES[shown]}.</p>
          {stands !== null && <p class="hero-stand">{stands}</p>}
        </div>
      </div>
      <ul class="hero-abilities" aria-label={`Abilities of the ${HERO_NAMES[shown]}`}>
        {abilities.map(({ ability, form }) => (
          <li key={ability}>
            <span class="hex-cell">
              <Face>
                <AbilityMark ability={ability} />
              </Face>
            </span>
            <span>
              <b>{ABILITY_NAMES[ability]}</b> <span class="back">back in {cooldownOf(ability, form) / 60} min</span> <span class="does">{abilityLine(ability, form)}.</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
