/**
 * A building's abilities on its row (spec 09, Pollen and abilities; #486),
 * from the shell pollen is met on. The building's mark stands in a cell of
 * its own, which says how its pair stands: dotted until the level that
 * offers it, in outline while one may be taken, filled with honey once the
 * pollen covers it, and filled with ink when it has what it may. Pressed, it
 * opens the pair under the row: two names, a line each, side by side, each a
 * control while it may be taken. Read in a session too, and taken in tending
 * alone. Styled in abilities.css.
 */
import { gte } from '../engine/num';
import { offerOf, permits, TUNING, type BuildingKind, type GameState, type Intent, type OfferReadout } from '../engine/engine';
import { About } from './About';
import { ABILITY_LINE, ABILITY_NAME } from './abilityWords';
import { KindMark } from './buildArt';
import { Sign } from './mapArt';
import { inSession } from './MarkRow';
import { PollenMark } from './pollenArt';
import { capitalise } from './words';

/** How a pair stands: not offered yet, offered, offered with the pollen for it, or taken. */
type Stands = 'ahead' | 'waits' | 'ready' | 'taken';

const standsOf = (s: GameState, { reached, open, price }: OfferReadout): Stands => (!reached ? 'ahead' : !open ? 'taken' : gte(s.pollen, price) && !inSession(s) ? 'ready' : 'waits');

/** What a pair's cell says to a screen reader after the building's name. */
function says(offer: OfferReadout, stands: Stands): string {
  const taken = offer.pair.filter((p) => p.taken).map((p) => ABILITY_NAME[p.ability]);
  const next = stands === 'ahead' ? `offered at level ${offer.level}` : stands === 'taken' ? null : stands === 'ready' ? 'one may be taken' : `one costs ${offer.price} pollen`;
  return [...taken, next].filter((x) => x !== null).join(', ');
}

export interface AbilityCellProps {
  s: GameState;
  kind: BuildingKind;
  open: boolean;
  toggle: () => void;
}

/** A building's mark, in its abilities' cell where it has any. */
export function AbilityCell({ s, kind, open, toggle }: AbilityCellProps) {
  const offer = offerOf(s, kind);
  if (offer === null)
    return (
      <span class="mark">
        <KindMark kind={kind} />
      </span>
    );
  const stands = standsOf(s, offer);
  return (
    <button type="button" class="mark ability-cell" data-stands={stands} aria-expanded={open} aria-label={`${capitalise(kind)}, abilities: ${says(offer, stands)}`} onClick={toggle}>
      <svg class="sign-mark" viewBox="-7 -8 14 16" aria-hidden="true">
        <path class="cell" d="M0,-7.4 L6.4,-3.7 V3.7 L0,7.4 L-6.4,3.7 V-3.7Z" />
        <Sign kind={kind} />
      </svg>
    </button>
  );
}

/** The line over an open pair: when it comes, how many of it may be had, and nothing once they are. */
function note({ reached, open, both, level, pair }: OfferReadout): string | null {
  const had = pair.some((p) => p.taken);
  const many = both ? (had ? 'The other may be taken too' : 'Both may be taken') : 'One of the two, for this hive';
  return !reached ? `At level ${level}. ${many}` : open ? many : null;
}

/** A building's pair, opened under its row. */
export function AbilityPair({ s, kind, send }: { s: GameState; kind: BuildingKind; send: (intent: Intent) => void }) {
  const offer = offerOf(s, kind);
  if (offer === null) return null;
  const line = note(offer);
  return (
    <div class="ability-pair" role="group" aria-label={`${capitalise(kind)}’s abilities`}>
      {line !== null && <p>{line}</p>}
      {offer.pair.map(({ ability, taken }) => {
        const inner = (
          <>
            <b>{ABILITY_NAME[ability]}</b>
            <span>{ABILITY_LINE[ability]}</span>
            {taken ? (
              <span class="ability-foot">Taken</span>
            ) : (
              (offer.open || !offer.reached) && (
                <span class="ability-foot goods-amount">
                  {offer.price}
                  <PollenMark />
                  <span class="visually-hidden"> pollen</span>
                </span>
              )
            )}
          </>
        );
        const intent: Intent = { type: 'takeAbility', ability };
        return taken || !offer.open || inSession(s) ? (
          <div key={ability} class="ability-choice" data-taken={taken || undefined}>
            {inner}
          </div>
        ) : (
          <button key={ability} type="button" class="ability-choice" disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
            {inner}
          </button>
        );
      })}
      {!inSession(s) && <About state={s} page="Pollen and abilities" />}
    </div>
  );
}

/** Whether `kind`'s next level brings its offer. */
export const bringsOffer = (s: GameState, kind: BuildingKind): boolean => s.buildings[kind].level === TUNING.abilities.level - 1 && offerOf(s, kind) !== null;

/** How many abilities the pollen in hand would buy now, and the building of the first; null for none, and in a session. */
export function readyNow(s: GameState, kinds: readonly BuildingKind[]): { readonly n: number; readonly first: BuildingKind } | null {
  const ready = kinds.filter((kind) => {
    const offer = offerOf(s, kind);
    return offer !== null && standsOf(s, offer) === 'ready';
  });
  if (ready.length === 0) return null;
  return { n: Math.min(ready.length, Math.floor(s.pollen.toNumber() / TUNING.abilities.price)), first: ready[0]! };
}
