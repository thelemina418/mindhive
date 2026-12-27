/**
 * Who leads, on the Tree (spec 09, Heroes; #577): the three Heroes as cells
 * that share their edges, each by its emblem, the one chosen filled with ink;
 * and beside them the one chosen, by name, with what it always gives and the
 * abilities in its slots. Pressing a Hero won chooses it for the next hive,
 * or for this one while it has played nothing. One not won has a lock and opens its page, where
 * its story is, as `Abilities` does for the one chosen. `permits` answers for each.
 */
import { useRef } from 'preact/hooks';
import { asGrown, heroesWon, itemsOwed, leadsNext, permits, picksHero, showsHeroes, type GameState, type HeroId, type HeroSlot, type Intent } from '../engine/engine';
import { AbilityMark, Face, Lock } from './abilityArt';
import { EmblemMark } from './heroArt';
import { ABILITY_NAMES, HERO_NAMES, PASSIVE_LINES } from './heroWords';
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
  /** Opens the Heroes' page. */
  onHero?: ((hero: HeroId) => void) | undefined;
}

export function HeroPick({ state: s, send, onHero }: HeroPickProps) {
  // The slots each was last chosen with while the Tree is open: looking at another and coming back loses none.
  const kept = useRef<Partial<Record<HeroId, readonly HeroSlot[]>>>({});
  if (!showsHeroes(s)) return null;
  const here = picksHero(s);
  const chosen = here ? s.hero : leadsNext(s);
  if (chosen !== null) kept.current[chosen.id] = chosen.slots;
  const won = heroesWon(s);
  const hive = here ? 'this hive' : 'the next hive';
  return (
    <section class="tree-group hero-chosen" aria-label="Hero">
      <div class="tree-head">
        <h2 class="label">Hero</h2>
        <span>for {hive}</span>
      </div>
      <div class="hero-pair">
        <div class="hero-cells" role="group" aria-label={`Who leads ${hive}`}>
          {PLACES.map(([id, place]) => {
            const has = won.includes(id);
            const on = chosen?.id === id;
            const intent: Intent = { type: here ? 'lead' : 'planHero', hero: id, slots: asGrown(s.heroes.trees[id], id, kept.current[id] ?? slotsAtFirst(s, id)) };
            const may = !has || (!on && permits(s, intent) === true);
            return (
              <button
                key={id}
                type="button"
                class="hex-cell"
                data-place={place}
                data-won={has || undefined}
                aria-pressed={has ? on : undefined}
                aria-disabled={!may}
                aria-haspopup={has ? undefined : 'dialog'}
                aria-label={has ? HERO_NAMES[id] : `${HERO_NAMES[id]}, not won yet`}
                onClick={() => (!has ? onHero?.(id) : may && send(intent))}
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
        <div class="hero-chose" aria-live="polite">
          <p class="hero-who">{chosen === null ? 'No Hero yet' : HERO_NAMES[chosen.id]}</p>
          <p class="hero-gives">{chosen === null ? (won.length > 0 ? `Choose who leads ${hive}.` : itemsOwed(s) > 0 ? 'An item to pick, one of three.' : 'A reliquary holds the item that brings one.') : `${PASSIVE_LINES[chosen.id]}.`}</p>
          <ul>
            {(chosen?.slots ?? []).map(({ ability }) => (
              <li key={ability}>
                <svg viewBox="-34 -34 68 68" aria-hidden="true" focusable="false">
                  <AbilityMark ability={ability} />
                </svg>
                {ABILITY_NAMES[ability]}
              </li>
            ))}
          </ul>
          <button type="button" aria-haspopup="dialog" onClick={() => onHero?.(chosen?.id ?? won[0] ?? 'warrior')}>
            {chosen === null && itemsOwed(s) > 0 ? 'Pick an item' : 'Abilities'}
          </button>
        </div>
      </div>
    </section>
  );
}
