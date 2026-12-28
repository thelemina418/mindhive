/**
 * The foot of the Tree (spec 06, Between shells; #577, #579): always in view
 * under the page. At its left the next hive, its shell, who leads it and its
 * vows, all chosen on the page above, and the bounty that shell would pay
 * under them (#589); under them whether auto-swarm is on and
 * what will happen when the shell's heart falls (`swarmLine`). At its right
 * `Swarm`, the page's main action: in honey once the shell is banished,
 * outlined while it stands, for leaving then earns nothing, and disabled in a
 * session or while a report is owed. It opens the sheet that says what the
 * hive earned and confirms it (`SwarmSheet.tsx`). Nothing here moves as any of
 * it changes. This hive is on the panel's head (`HeroGroup.tsx`).
 */
import { useSignal } from '@preact/signals';
import { boundOn, fallen, leadsNext, nextBounty, permits, shellById, shellOf, showsHeroes, showsSwarm, swarmLine, swarmsNowTo, swarmsTo, type Action, type GameState } from '../engine/engine';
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
  return (
    <section class="swarm-foot" aria-label="The swarm">
      <div class="foot-row">
      <div class="next-hive" style={{ '--shell': look.hue }}>
        <h2 class="label">Next hive</h2>
        <span class="shell">
          <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
          <b>{to.name}</b>
        </span>
        {showsHeroes(s) && (
          <span class="led">
            {hero !== null && <Emblem hero={hero} />}
            <span class="led-by">{hero === null ? 'no Hero' : HERO_NAMES[hero]}</span>
          </span>
        )}
        <VowsBound vows={boundOn(to.id, s.ladder.defeats, s.nextVows)} />
        <span class="pays">
          bounty <JellyAmount>{nextBounty(s)}</JellyAmount>
        </span>
      </div>
      <div class="auto-swarm" role="group" aria-label="Auto-swarm">
        <span class="name">Auto-swarm</span>
        <span class="choice">
          {[false, true].map((on) => (
            <button key={String(on)} type="button" aria-pressed={s.autoSwarm === on} disabled={s.autoSwarm !== on && permits(s, { type: 'setAutoSwarm', on }) !== true} onClick={() => send({ type: 'setAutoSwarm', on })}>
              {on ? 'On' : 'Off'}
            </button>
          ))}
        </span>
      </div>
      <p class="swarm-line" aria-live="polite">
        {swarmLine(s)}
      </p>
      <button type="button" class="swarm" data-fell={fell || undefined} aria-label="Swarm" aria-haspopup="dialog" disabled={!may} onClick={() => (open.value = true)}>
        <b>Swarm</b>
        <span>{fell ? `to ${swarmsNowTo(s)}` : `${shellOf(s).name} still stands`}</span>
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
