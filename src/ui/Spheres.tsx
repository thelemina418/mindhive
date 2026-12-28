/**
 * What the ladder gives for good (spec 06, Virtues; spec 08; #586): the
 * powers of the spheres and the achievements. One control under the Tree says
 * how many are active and opens the sheet (#589). The sheet lists all of them, each active or with what it needs:
 * Regnum, the one power a sphere gives for now, as its steps, each a cell
 * the hive begins with; and every achievement with its deed. A shell not met
 * yet keeps its name back. Read-only: nothing here is bought.
 */
import { useState } from 'preact/hooks';
import { achievementRows, ladderReadout, regnumReadout, shellById, type AchievementId, type GameState, type NamedShellId } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { Modal } from './Modal';
import { ordinal } from './ShellTree';
import { lookOf } from './sigils';

/** A named shell as a deed names it: its name once met, else its place on the ladder. */
function named(s: GameState, shell: NamedShellId): string {
  const r = ladderReadout(s).find((c) => c.shell === shell)!;
  return r.known ? r.name : ordinal(shell);
}

/** What earns each achievement, in words; those only an imported save holds say so. */
export function deedOf(s: GameState, id: AchievementId): string {
  if (id === 'votum') return 'A shell banished under a vow';
  if (id === 'triplex') return 'A shell banished under all three vows at once';
  if (id === 'iterum') return 'A shell banished a second time';
  if (id === 'transitus') return `${capital(named(s, 'choronzon'))} banished`;
  if (id === 'corona') return `${capital(named(s, 'thaumiel'))} banished`;
  return 'Carried over from the hive before';
}

const capital = (words: string): string => words[0]!.toUpperCase() + words.slice(1);

const cells = (n: number): string => (n === 1 ? 'extra cell' : 'extra cells');

const Malkuth = () => {
  const { hue, sigil } = lookOf(shellById('lilith'));
  return (
    <span class="sphere-emblem" style={{ '--shell': hue }}>
      <CellEmblem mark={{ side: 'shell', sigil }} />
    </span>
  );
};

export function SpheresPlace({ state: s }: { state: GameState }) {
  const [open, setOpen] = useState(false);
  const rows = achievementRows(s);
  const active = rows.filter((r) => r.held).length + (regnumReadout(s).rank > 0 ? 1 : 0);
  return (
    <section class="tree-group" aria-label="Sphere powers">
      <button type="button" class="way-in spheres-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Malkuth />
        <b>Sphere powers</b> <span>{`${active} of ${rows.length + 1} active`}</span>
      </button>
      {open && <SpheresSheet state={s} onClose={() => setOpen(false)} />}
    </section>
  );
}

function SpheresSheet({ state: s, onClose }: { state: GameState; onClose: () => void }) {
  const { rank, hours, steps } = regnumReadout(s);
  const next = steps.find((r) => !r.held)!;
  return (
    <Modal class="report-modal" card="report spheres-sheet" label="Sphere powers" kind="spheres" onDismiss={onClose} opensOn=".spheres-close">
      <h2>Sphere powers</h2>
      <p>Kept for good, in every hive.</p>
      <section aria-label="Regnum">
        <div class="sphere-head">
          <Malkuth />
          <div>
            <h3>Regnum</h3>
            <p>{rank === 0 ? `Once ${shellById('lilith').name} is banished, each new hive starts with 1 extra cell.` : `Each new hive starts with ${rank} extra ${rank === 1 ? 'cell' : 'cells'}.`}</p>
          </div>
        </div>
        <ol class="sphere-steps">
          {steps.map((r) => (
            <li key={r.cells} data-held={r.held || undefined} data-next={r === next || undefined}>
              <svg viewBox="-45.5 -52.5 91 105" aria-hidden="true">
                <path class="cell" d="M0,-50 L43.3,-25 L43.3,25 L0,50 L-43.3,25 L-43.3,-25Z" />
                <text dy="0.35em">{r.cells}</text>
              </svg>
              <span class="visually-hidden">
                {r.cells} {cells(r.cells)},{' '}
              </span>
              <span>{r.hours === 0 ? shellById('lilith').name : `${r.hours} h`}</span>
              <span class="visually-hidden">{r.held ? ', active' : ''}</span>
            </li>
          ))}
        </ol>
        {rank > 0 && <p class="sphere-next">{`${next.cells} cells at ${next.hours} hours of focus. ${Math.floor(hours)} hours so far.`}</p>}
      </section>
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
      <div class="report-actions">
        <button type="button" class="spheres-close" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
