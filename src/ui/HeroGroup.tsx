/**
 * The Hero group (spec 09, Heroes; #537), last in the tending panel, from
 * the first shell banished: who leads the hive, whose name opens the Hero's
 * sheet (`HeroSheet.tsx`), and a button for each Hero ability in its slots,
 * the same size in every state. Ready, it is outlined and sets the ability
 * off; one that is aimed is set off on the cell selected on the map, and
 * asks for one until it is one it can go to, so a click on the map alone
 * never spends it. Acting, it is filled with ink and counts down. Cooling
 * down it is dashed, with a line along its foot as far as the focus has
 * brought it. While a session runs the same boxes are read, not pressed.
 * Pointing at one rings the cells it acts on.
 */
import { abilitiesOf, cooldownOf, heroesWon, isAimed, itemsOwed, permits, picksHero, secondsAhead, showsHeroes, slotReadouts, slotsOf, type Action, type GameState, type HeroId, type Intent, type SlotReadout } from '../engine/engine';
import { inSession } from './MarkRow';
import { Emblem } from './heroArt';
import { useRows } from './PanelRows';
import { sender } from './send';
import { abilityLine, ABILITY_NAMES, asksFor, HERO_NAMES, slotWords, waitWords } from './heroWords';
import { timer } from './format';
import { Chevron } from './Upgrade';

export interface HeroGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell selected on the map, or null: where one that is aimed goes. */
  cell: string | null;
  /** Opens the Hero's sheet. */
  onHero?: ((hero: HeroId) => void) | undefined;
}

export function HeroGroup({ state: s, dispatch, now, cell, onHero }: HeroGroupProps) {
  if (!showsHeroes(s)) return null;
  const { hero } = s;
  return (
    <section class="group hero" aria-label="Hero">
      <div class="group-head">
        <h2 class="section-head">Hero</h2>
        {hero !== null && onHero && (
          <button type="button" class="hero-name" aria-haspopup="dialog" data-unseen={itemsOwed(s) > 0 || undefined} onClick={() => onHero(hero.id)}>
            <Emblem hero={hero.id} />
            {HERO_NAMES[hero.id]}
            <Chevron />
          </button>
        )}
      </div>
      <div class="hero-slots">
        {hero === null ? (
          <button type="button" class="hero-pick" aria-haspopup="dialog" disabled={inSession(s) || !picksHero(s)} onClick={() => onHero?.(heroesWon(s)[0] ?? 'warrior')}>
            {heroesWon(s).length === 0 ? 'Pick one item of three' : 'Choose who leads this hive'}
          </button>
        ) : (
          <>
            {slotReadouts(s).map((slot) => (
              <Slot key={slot.ability} state={s} slot={slot} cell={cell} send={sender(s, dispatch, now)} />
            ))}
            {Array.from({ length: slotsOf(s.heroes.trees[hero.id]) - hero.slots.length }, (_, i) => (
              <button key={i} type="button" class="hero-slot" data-state="empty" aria-haspopup="dialog" disabled={inSession(s)} onClick={() => onHero?.(hero.id)}>
                <b>Empty slot</b>
                <span class="hero-stands">{abilitiesOf(s.heroes.trees[hero.id], hero.id).length > hero.slots.length ? 'fill it' : 'grow an ability'}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

/** One Hero ability's button: its name, and under it how it stands. */
function Slot({ state: s, slot, cell, send }: { state: GameState; slot: SlotReadout; cell: string | null; send: (intent: Intent) => void }) {
  const ring = useRows();
  const { ability, acts, wait, ready, more } = slot;
  const aimed = isAimed(ability);
  const intent: Intent = { type: 'setOff', ability, cell: aimed ? cell : null };
  const may = permits(s, intent) === true;
  const ahead = (seconds: number) => secondsAhead(s, seconds);
  const session = inSession(s);
  const stands = acts > 0 && !(more && may) ? `acts ${timer(ahead(acts))}` : !ready && !more ? waitWords(wait) : session ? 'ready' : may ? (aimed ? 'set off here' : 'set off') : asksFor(s, ability, cell);
  const inner = (
    <>
      <b>{ABILITY_NAMES[ability]}</b>
      <span class="hero-stands">{stands}</span>
      {acts <= 0 && !ready && <i class="saved" style={{ width: `${(100 * Math.max(0, 1 - wait / cooldownOf(ability))).toFixed(1)}%` }} />}
    </>
  );
  const look = { 'data-ability': ability, 'data-state': acts > 0 ? 'acting' : ready ? 'ready' : 'waiting', ...ring(`ability:${ability}`) };
  const reads = `${ABILITY_NAMES[ability]} · ${slotWords(slot, ahead)}`;
  if (session)
    return (
      <span class="hero-slot" role="group" aria-label={reads} {...look}>
        {inner}
      </span>
    );
  return (
    <button type="button" class="hero-slot" aria-label={`${may ? `Set off ${ABILITY_NAMES[ability]}${aimed ? ' here' : ''}` : reads} · ${abilityLine(ability, slot.form)}`} disabled={!may} onClick={() => send(intent)} {...look}>
      {inner}
    </button>
  );
}
