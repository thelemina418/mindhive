/**
 * The Tree (spec 06, The Tree; spec 09, Made exact: the crossroads; #648), a
 * sheet opened from the crossroads: every shell as one figure (`ShellTree`),
 * the one chosen read beside it, with `Mark`, and the power its sphere leaves
 * the hive for good (`PowerOf`): Regnum as the cells a new hive
 * begins with and what the next asks (spec 06, Virtues); from the shell pollen is met on, a planet's
 * sphere lets its building have both of its abilities (#486). At its foot
 * every achievement with its deed (#586). A shell not met yet keeps its name
 * back. Nothing here is bought. At its foot the story so
 * far may be read again (#533).
 */
import { useState } from 'preact/hooks';
import { achievementRows, ladderReadout, regnumReadout, sphereReadout, TUNING, type AchievementId, type GameState, type NamedShellId, type ShellId } from '../engine/engine';
import { KindMark } from './buildArt';
import { AcornMark } from './goodsArt';
import { Modal } from './Modal';
import type { sender } from './send';
import { Plates, storySoFar } from './Story';
import { opensOn, ordinal, ShellTree } from './ShellTree';
import { capitalise } from './words';

/** A shell's fall as a deed names it: who holds it is banished once met, else a hollow is freed, by its place on the ladder. */
function done(s: GameState, shell: NamedShellId): string {
  const r = ladderReadout(s).find((c) => c.shell === shell)!;
  return r.known ? `${r.name} banished` : `${capitalise(ordinal(shell))} freed`;
}

/** What earns each achievement, in words; those only an imported save holds say so. */
export function deedOf(s: GameState, id: AchievementId): string {
  if (id === 'votum') return 'A hollow freed under a vow';
  if (id === 'triplex') return 'A hollow freed under a vow at III or higher';
  if (id === 'iterum') return 'A hollow freed a second time';
  if (id === 'transitus') return done(s, 'choronzon');
  if (id === 'corona') return done(s, 'thaumiel');
  return 'Carried over from the hive before';
}

const cells = (n: number): string => (n === 1 ? 'extra cell' : 'extra cells');

/** The power `shell`'s sphere leaves once it is banished, on screen its acorn (#655), active or not yet; nothing of a shell with none. */
export function PowerOf({ state: s, shell, next = false }: { state: GameState; shell: ShellId; next?: boolean }) {
  const { rank } = regnumReadout(s);
  const sphere = sphereReadout(s).find((r) => r.shell === shell);
  if (shell !== 'lilith' && sphere === undefined) return null;
  const held = sphere?.held ?? rank > 0;
  return (
    <div class="power-of" role="group" aria-label="Acorn" data-held={held || undefined}>
      <p class="power-head">
        <span class="label acorn-of">
          <AcornMark />
          Acorn
        </span>{' '}
        <span>{held ? 'active' : 'once freed'}</span>
      </p>
      {sphere === undefined ? (
        <p>{`Each new hive starts with ${Math.max(1, rank)} ${cells(Math.max(1, rank))}.`}</p>
      ) : (
        <p>
          <b class="sphere-of">
            <KindMark kind={sphere.building} />
            {capitalise(sphere.building)}
          </b>{' '}
          may have both of its abilities, the second at level {TUNING.abilities.second}.
        </p>
      )}
      {next && sphere === undefined && <Next state={s} />}
    </div>
  );
}

/** Regnum's next step: the cells a new hive will start with, and the hours of focus it asks. */
function Next({ state: s }: { state: GameState }) {
  const { rank, hours, steps } = regnumReadout(s);
  const next = steps.find((r) => !r.held)!;
  return <p class="sphere-next">{rank === 0 ? '' : `${next.cells} at ${next.hours} hours of focus, ${Math.floor(hours)} so far.`}</p>;
}

export function TreeSheet({ state: s, send, onClose }: { state: GameState; send: ReturnType<typeof sender>; onClose: () => void }) {
  const [selected, select] = useState<ShellId>(() => opensOn(s));
  // The story read again, in the sheet's place until it is done.
  const [story, read] = useState(false);
  if (story)
    return (
      <Modal class="report-modal" card="report story-card" label="The story so far" kind="story" onDismiss={() => read(false)} opensOn=".plate-on">
        <Plates plates={storySoFar(s)} last="Back to the Oak" onDone={() => read(false)} />
      </Modal>
    );
  return (
    <Modal class="report-modal" card="report the-tree" label="The Oak" kind="tree" onDismiss={onClose} opensOn=".tree-readout .choose">
      <h2>The Oak</h2>
      <ShellTree state={s} send={send} selected={selected} select={select}>
        {/* Its room is the tallest's, so choosing another hollow never changes the window's size. */}
        <div class="acorn-room">
          <PowerOf state={s} shell={selected} next />
        </div>
        <section aria-label="Achievements">
          <h3>Achievements</h3>
          <ul>
            {achievementRows(s).map((r) => (
              <li key={r.id} class="deed" data-held={r.held || undefined}>
                <p>
                  <b>{r.name}</b>
                  <span>{deedOf(s, r.id)}</span>
                </p>
                <p>
                  <b>{r.effect}</b>
                  <span>{r.held ? 'active' : 'not yet'}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      </ShellTree>
      <div class="report-actions">
        <button type="button" class="tree-story" onClick={() => read(true)}>
          Read the story again
        </button>
        <button type="button" class="tree-close" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
