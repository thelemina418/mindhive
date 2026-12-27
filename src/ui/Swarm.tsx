/**
 * The swarm, across the top of the Tree (spec 06, Between shells; #577): two
 * rows read across, this hive and the next, each with its shell, who leads it
 * and the vows it is under. This hive's are locked until it swarms, and it
 * says so with a lock; the next hive's are chosen under it, on the Tree.
 * Under them, whether auto-swarm is on, what will happen when the shell's
 * heart falls (`swarmLine`), and Swarm by hand, drawn disabled while a report
 * is owed and in a session. From a fallen shell it swarms at once. From one
 * still standing it asks once, in the line's place, naming where it flies
 * (`Swarm to Samael · Gamaliel stands · no bounty`), with `Swarm` and `Stay`:
 * the asking is UI state, never saved. Nothing here moves as any of it changes.
 */
import { useSignal } from '@preact/signals';
import { boundOn, boundWords, leadsNext, permits, picksHero, shellById, shellOf, showsHeroes, swarmAsks, swarmLine, swarmsTo, type Action, type GameState, type HeroId, type Vows } from '../engine/engine';
import { Lock } from './abilityArt';
import { Emblem } from './heroArt';
import { HERO_NAMES } from './heroWords';
import { sender } from './send';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** One hive's row: its shell, who leads it, and its vows. */
function Hive({ name, note, locked, shell, hero, vows, heroes }: { name: string; note: string; locked: boolean; shell: string; hero: HeroId | null; vows: Vows; heroes: boolean }) {
  return (
    <tr data-hive={locked ? 'this' : 'next'}>
      <th scope="row">
        {name}
        <span class="note">
          {locked && (
            <svg class="lock" viewBox="-12 19 24 24" aria-hidden="true" focusable="false">
              <Lock />
            </svg>
          )}
          {note}
        </span>
      </th>
      <td class="shell">{shell}</td>
      {heroes && (
        <td class="led">
          {hero === null ? (
            'no Hero'
          ) : (
            <>
              <Emblem hero={hero} />
              {HERO_NAMES[hero]}
            </>
          )}
        </td>
      )}
      <td class="vows">{boundWords(vows) ?? 'no vows'}</td>
    </tr>
  );
}

export function Swarm({ state: s, dispatch, now }: SwarmProps) {
  const asking = useSignal(false);
  const send = sender(s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const ask = swarmAsks(s);
  const asks = asking.value && may && ask !== null;
  const to = swarmsTo(s);
  const heroes = showsHeroes(s);
  return (
    <section class="tree-plan" aria-label="The swarm">
      <table>
        <colgroup>
          <col class="which" />
        </colgroup>
        <thead class="visually-hidden">
          <tr>
            <th scope="col">Hive</th>
            <th scope="col">Shell</th>
            {heroes && <th scope="col">Hero</th>}
            <th scope="col">Vows</th>
          </tr>
        </thead>
        <tbody>
          <Hive name="This hive" note={picksHero(s) ? 'only its Hero is open' : 'locked until it swarms'} locked shell={shellOf(s).name} hero={s.hero?.id ?? null} vows={s.vows} heroes={heroes} />
          <Hive name="Next hive" note="chosen below" locked={false} shell={shellById(to).name} hero={leadsNext(s)?.id ?? null} vows={boundOn(to, s.ladder.defeats, s.nextVows)} heroes={heroes} />
        </tbody>
      </table>
      <div class="swarm-row">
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
          {asks ? ask : swarmLine(s)}
        </p>
        <div class="swarm-acts">
          {asks && (
            <button type="button" onClick={() => (asking.value = false)}>
              Stay
            </button>
          )}
          <button
            type="button"
            class="swarm"
            disabled={!may}
            onClick={() => {
              if (ask !== null && !asks) asking.value = true;
              else {
                asking.value = false;
                send({ type: 'swarm' });
              }
            }}
          >
            Swarm
          </button>
        </div>
      </div>
    </section>
  );
}
