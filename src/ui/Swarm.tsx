/**
 * The foot of the Tree (spec 06, Between shells; #577, #579, #591): one row,
 * always in view under the page. What is chosen above, each over its word: the
 * next hive's shell and the Hero who leads it, the largest; the bounty that
 * shell would pay (#589); and its vows, smaller, one icon and how many where
 * there is less room. Then auto-swarm, a switch, and `Swarm`, the page's main
 * action: in honey once the shell is banished, outlined while it stands, for
 * leaving then earns nothing, and disabled in a session or while a report is
 * owed. It opens the sheet that says all of that and confirms it
 * (`SwarmSheet.tsx`). Each keeps its place whatever is chosen. That the hive
 * will leave by itself, and for where, is on the Goal, on every view.
 */
import { useSignal } from '@preact/signals';
import { boundOn, fallen, leadsNext, nextBounty, permits, shellById, showsHeroes, showsSwarm, showsVows, swarmsTo, type Action, type GameState, type Intent } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { Emblem } from './heroArt';
import { JellyAmount } from './goodsArt';
import { HERO_NAMES } from './heroWords';
import { sender } from './send';
import { lookOf } from './sigils';
import { SwarmSheet } from './SwarmSheet';
import { VowsBound } from './Vows';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The hive has swarmed. */
  onSwarmed?: (() => void) | undefined;
}

export function Swarm({ state: s, dispatch, now, onSwarmed }: SwarmProps) {
  const open = useSignal(false);
  if (!showsSwarm(s)) return null;
  const send = sender(s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const fell = fallen(s);
  const to = shellById(swarmsTo(s));
  const look = lookOf(to);
  const hero = leadsNext(s)?.id ?? null;
  const turns: Intent = { type: 'setAutoSwarm', on: !s.autoSwarm };
  return (
    <section class="swarm-foot" aria-label="The swarm">
      <div class="foot-row">
        <div class="next-hive" role="group" aria-label="Next hive" style={{ '--shell': look.hue }}>
          <p class="shell">
            <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
            <b>{to.name}</b> <span class="word">next hive</span>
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
          {showsVows(s) && (
            <p class="bound">
              <VowsBound vows={boundOn(to.id, s.ladder.defeats, s.nextVows)} /> <span class="word">vows</span>
            </p>
          )}
        </div>
        <button type="button" class="auto-swarm" role="switch" aria-checked={s.autoSwarm} disabled={permits(s, turns) !== true} onClick={() => send(turns)}>
          <Switch />
          <span class="word">Auto-swarm</span>
        </button>
        <button type="button" class="swarm" data-fell={fell || undefined} aria-haspopup="dialog" disabled={!may} onClick={() => (open.value = true)}>
          Swarm
        </button>
      </div>
      {open.value && may && (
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

/** The switch: a track with a seat for a cell at each side, and the cell in one of them (tree-foot.css moves it). */
const Switch = () => (
  <svg class="switch" viewBox="0 0 48 24" aria-hidden="true">
    <rect class="track" x="0.75" y="0.75" width="46.5" height="22.5" rx="4" />
    <path class="seat" d="M12.00,3.40L19.45,7.70L19.45,16.30L12.00,20.60L4.55,16.30L4.55,7.70Z M36.00,3.40L43.45,7.70L43.45,16.30L36.00,20.60L28.55,16.30L28.55,7.70Z" />
    <path class="knob" d="M12.00,5.20L17.89,8.60L17.89,15.40L12.00,18.80L6.11,15.40L6.11,8.60Z" />
  </svg>
);
