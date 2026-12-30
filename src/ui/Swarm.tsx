/**
 * The foot of the Tree (spec 06, Between shells; #577, #579, #591): one row,
 * always in view under the page. What is chosen above, each over its word: the
 * next hive's shell and the Hero who leads it, the largest; the bounty that
 * shell would pay (#589), and the renown it would give that Hero, 0 where it has already (#653); and the level of its vow, smaller, where
 * there is less room. Then `Swarm`, the page's main
 * action: in honey once the shell is banished and the Queen has been given something, outlined while it stands, for
 * leaving then earns nothing, and disabled in a session or while a report is
 * owed. It opens the sheet that says all of that and confirms it
 * (`SwarmSheet.tsx`). For the second hive it is `Begin` instead, with nothing to
 * confirm, as nothing is left (#605). Each keeps its place whatever is chosen.
 */
import { useSignal } from '@preact/signals';
import { fallen, leadsNext, nextBounty, permits, queenWaits, renownFrom, shellById, showsHeroes, showsSwarm, showsVows, swarmsTo, vowNext, type Action, type GameState } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { Emblem } from './heroArt';
import { JellyAmount, RenownAmount } from './goodsArt';
import { HERO_NAMES } from './heroWords';
import { sender } from './send';
import { lookOf } from './sigils';
import { SwarmSheet } from './SwarmSheet';
import { VowBound } from './Vows';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The hive has swarmed. */
  onSwarmed?: (() => void) | undefined;
  /** The state itself while it is the second hive that is planned, `state` then being as it is read (`planningSecond`); null for the next. */
  second?: GameState | null;
}

export function Swarm({ state: s, dispatch, now, onSwarmed, second = null }: SwarmProps) {
  const open = useSignal(false);
  if (!showsSwarm(s)) return null;
  const send = sender(second ?? s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const fell = fallen(s);
  // With the first royal jelly not given, the Queen is the page's main action (`CrossroadsCard`).
  const ready = fell && queenWaits(s) === 0;
  const to = shellById(swarmsTo(s));
  const look = lookOf(to);
  const hero = leadsNext(s)?.id ?? null;
  return (
    <section class="swarm-foot" aria-label="The swarm">
      <div class="foot-row">
        <div class="next-hive" role="group" aria-label="Next hive" style={{ '--shell': look.hue }}>
          <p class="shell">
            <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
            <b>{to.name}</b> <span class="word">{second === null ? 'next hive' : 'second hive'}</span>
          </p>
          {showsHeroes(s) && (
            <p class="led">
              {hero !== null && <Emblem hero={hero} />}
              <b>{hero === null ? 'none' : HERO_NAMES[hero]}</b> <span class="word">Hero</span>
            </p>
          )}
          <p class="pays">
            <b>
              <JellyAmount>{nextBounty(s)}</JellyAmount>
            </b>{' '}
            <span class="word">bounty</span>
          </p>
          {showsHeroes(s) && (
            <p class="renown">
              <b>{hero === null ? 'none' : <RenownAmount hero={hero}>{renownFrom(s, hero, to.id)}</RenownAmount>}</b> <span class="word">renown</span>
            </p>
          )}
          {showsVows(s) && (
            <p class="bound">
              <VowBound vow={s.nextVow ? vowNext(s.ladder.defeats, to.id) : 0} /> <span class="word">vow</span>
            </p>
          )}
        </div>
        {second === null ? (
          <button type="button" class="swarm" data-fell={ready || undefined} aria-haspopup="dialog" disabled={!may} onClick={() => (open.value = true)}>
            Swarm
          </button>
        ) : (
          <button
            type="button"
            class="swarm"
            data-fell
            disabled={permits(second, { type: 'beginSecond' }) !== true}
            onClick={() => {
              send({ type: 'beginSecond' });
              onSwarmed?.();
            }}
          >
            Begin
          </button>
        )}
      </div>
      {open.value && may && second === null && (
        <SwarmSheet
          state={s}
          onStay={() => (open.value = false)}
          onSwarm={() => {
            open.value = false;
            send({ type: 'swarm' });
            onSwarmed?.();
          }}
        />
      )}
    </section>
  );
}
