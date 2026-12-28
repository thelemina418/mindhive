/**
 * What the ladder gives for good (spec 06, Virtues; spec 08; #586): the
 * powers of the spheres and the achievements. One small place on the Tree
 * holds those active now and the control that opens the sheet, as the
 * Queen's is. The sheet lists all of them, each active or with what it needs:
 * Regnum, the one power a sphere gives for now, as its steps, each a cell
 * the hive begins with; and every achievement with its deed. A shell not met
 * yet keeps its name back. Read-only: nothing here is bought.
 */
import { useState } from 'preact/hooks';
import { achievementRows, ladderReadout, regnumReadout, shellById, type AchievementId, type GameState, type NamedShellId } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { Modal } from './Modal';
import { lookOf } from './sigils';

/** A named shell as a deed names it: its name once met, else the sphere it is averse to. */
function named(s: GameState, shell: NamedShellId): string {
  const r = ladderReadout(s).find((c) => c.shell === shell)!;
  return r.known ? r.name : `the shell averse to ${r.averse}`;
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

const cells = (n: number): string => (n === 1 ? 'starting cell' : 'starting cells');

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
  const { rank } = regnumReadout(s);
  const rows = achievementRows(s);
  const held = rows.filter((r) => r.held);
  const active = held.length + (rank > 0 ? 1 : 0);
  return (
    <section class="tree-group spheres-place" aria-label="Sphere powers">
      <h2 class="label">Sphere powers</h2>
      <div class="queen-row">
        <Malkuth />
        <ul>
          <li data-held={rank > 0 || undefined}>
            <span>Regnum</span> <b>{rank === 0 ? 'none yet' : `${rank} ${cells(rank)}`}</b>
          </li>
          {held.map((r) => (
            <li key={r.id} data-held>
              <span>{r.name}</span> <b>{r.effect}</b>
            </li>
          ))}
        </ul>
        <button type="button" class="way-in" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <b>Sphere powers</b> <span>{`${active} of ${rows.length + 1} active`}</span>
        </button>
      </div>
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
      <p>What the ladder gives for good. No swarm takes one away.</p>
      <section aria-label="Regnum">
        <div class="sphere-head">
          <Malkuth />
          <div>
            <h3>Regnum</h3>
            <p>Malkuth’s, once Lilith is banished. Each hive begins with cells of the shell’s ground already held, nearest the Heart.</p>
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
              <span>{r.hours === 0 ? 'Lilith' : `${r.hours} h`}</span>
              <span class="visually-hidden">{r.held ? ', active' : ''}</span>
            </li>
          ))}
        </ol>
        <p class="sphere-next">{rank === 0 ? 'Needs Lilith banished.' : `Next: a cell more at ${next.hours} hours of focus in all. ${Math.floor(hours)} so far.`}</p>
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
