/**
 * The ladder drawn as the Tree of Life (spec 06, The Tree, Between shells; #327): each
 * named shell on the cell of the sphere she is averse to, Choronzon on
 * Da'ath, Propylaia on a cell below Malkuth as the threshold, and one cell above
 * Kether that the numbered shells share. The cells sit on the map's own
 * pointy-top lattice (`centre`); the paths between the spheres are plain
 * lines, not cells. An unopened shell is drawn faint. Tapping a cell selects
 * it, and the readout under the Tree names it, the sphere, its defeats and
 * bounty, the sphere's virtue and its rank, with `Scout`, or `Scouted` on the shell scouted, which one tap sets
 * aside (none scouted); the numbered cell's readout steps with ‹ › down
 * through the numbered shells already defeated. The shell attempted now is
 * marked (`data-here`). Every number is a pure engine readout
 * (`ladderReadout`, `shellReadout`), and Scout asks `permits`.
 */
import { useState } from 'preact/hooks';
import { highestNumberedOpen, LAST_NAMED, ladderReadout, PATHS, pathReadout, permits, shellById, shellReadout, type GameState, type NamedShellId, type PathId, type PathReadout, type ShellId, type ShellReadout } from '../engine/engine';
import { centre, R } from './geometry';
import { Sigil } from './mapArt';
import { lookOf } from './sigils';
import type { Intent } from '../engine/engine';

/** Dispatches an intent when `permits` allows it (`sender`). */
type Send = (intent: Intent) => void;

/** The numbered shells' one cell, above Kether. */
const NUMBERED = 'numbered';

type Cell = NamedShellId | typeof NUMBERED;

/** Each cell's place on the lattice (axial `q`, `r`): the middle pillar on even rows, Chokmah's and Binah's pillars on odd rows two and a half cells either side, so no two spheres touch. */
const CELLS: Readonly<Record<Cell, { readonly q: number; readonly r: number }>> = {
  numbered: { q: 1, r: -2 },
  thaumiel: { q: 0, r: 0 }, // Kether
  ghagiel: { q: 2, r: 1 }, // Chokmah
  satariel: { q: -3, r: 1 }, // Binah
  choronzon: { q: -1, r: 2 }, // Da'ath
  ghagsheblah: { q: 1, r: 3 }, // Chesed
  golachab: { q: -4, r: 3 }, // Geburah
  thagirion: { q: -2, r: 4 }, // Tiphareth
  'aarab-zaraq': { q: 0, r: 5 }, // Netzach
  samael: { q: -5, r: 5 }, // Hod
  gamaliel: { q: -3, r: 6 }, // Yesod
  lilith: { q: -4, r: 8 }, // Malkuth
  propylaia: { q: -5, r: 10 }, // the threshold
};

/** The ladder's way in from Propylaia and on to the numbered shells: plain lines, no path's. The Tree's twenty-two paths between the spheres (Kether to Tiphareth passing under Da'ath) are the engine's (`PATHS`), each between its two shells' cells. */
const WAYS: readonly (readonly [Cell, Cell])[] = [
  ['propylaia', 'lilith'], ['thaumiel', NUMBERED],
];

const cellOf = (shell: ShellId): Cell => (shellById(shell).place > LAST_NAMED ? NUMBERED : (shell as NamedShellId));
const at = (cell: Cell) => centre(CELLS[cell]);
const hex = (k: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(Math.cos(a) * R * k).toFixed(2)},${(Math.sin(a) * R * k).toFixed(2)}`;
  }).join(' ');

/** The Tree's bounds, a selected cell's ring included. */
const SPAN = (() => {
  const xs = Object.values(CELLS).map((c) => centre(c).x);
  const ys = Object.values(CELLS).map((c) => centre(c).y);
  const pad = R * 1.3;
  return `${Math.min(...xs) - pad} ${Math.min(...ys) - pad} ${Math.max(...xs) - Math.min(...xs) + 2 * pad} ${Math.max(...ys) - Math.min(...ys) + 2 * pad}`;
})();

/** The sphere line of a readout: `averse to Malkuth`, Propylaia `the threshold`, a numbered shell `averse to no sphere`. */
export const sphereLine = (r: ShellReadout): string => (r.averse ? `averse to ${r.averse}` : r.shell === 'propylaia' ? 'the threshold' : 'averse to no sphere');

/** The defeats line of a readout: `defeated 1 · bounty 3`, `not yet defeated · bounty 18`, or `not yet open · bounty 32`. */
export const defeatsLine = (r: ShellReadout): string => `${!r.open ? 'not yet open' : r.defeats === 0 ? 'not yet defeated' : `defeated ${r.defeats}`} · bounty ${r.bounty}`;

export function ShellTree({ state: s, send }: { state: GameState; send: Send }) {
  const cells = ladderReadout(s);
  const chosen = cells.find((c) => c.scouted)?.shell ?? s.ladder.shell;
  const top = highestNumberedOpen(s) ?? LAST_NAMED + 1;
  const [selected, select] = useState<ShellId>(chosen);
  // A path tapped is read instead of the shell selected, until a cell is tapped.
  const [path, choosePath] = useState<PathId | null>(null);
  // The numbered cell's shell: the scouted one when it is numbered, else the highest open, stepped with ‹ ›.
  const [place, step] = useState(() => (cellOf(chosen) === NUMBERED ? shellById(chosen).place : top));
  const numbered = `shell-${Math.min(place, top)}` as ShellId;
  const shown = (r: ShellReadout): ShellReadout => (cellOf(r.shell) === NUMBERED ? shellReadout(s, numbered) : r);
  const reading = shellReadout(s, cellOf(selected) === NUMBERED ? numbered : selected);
  const pick = (shell: ShellId) => {
    choosePath(null);
    select(cellOf(shell) === NUMBERED ? numbered : shell);
  };
  return (
    <div class="shell-tree">
      <svg class="tree" viewBox={SPAN} role="group" aria-label="The ladder">
        <g class="tree-paths" aria-hidden="true">
          {WAYS.map(([a, b]) => {
            const [p, q] = [at(a), at(b)];
            return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
        </g>
        {PATHS.map(({ id, shells: [a, b] }) => (
          <TreePath key={id} reading={pathReadout(s, id)} from={at(a)} to={at(b)} selected={path === id} onPick={() => choosePath(id)} />
        ))}
        {cells.map(shown).map((r) => {
          const cell = cellOf(r.shell);
          const { x, y } = at(cell);
          const { hue, sigil } = lookOf({ id: r.shell });
          const isSelected = path === null && cellOf(reading.shell) === cell;
          const activate = () => pick(r.shell);
          return (
            <g
              key={cell}
              class="tree-cell"
              data-tree-cell={cell}
              data-open={r.open}
              data-scouted={r.scouted}
              data-here={r.here || undefined}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
              style={{ '--hue': hue }}
              role="button"
              tabIndex={0}
              aria-label={r.name}
              aria-pressed={isSelected}
              onClick={activate}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                activate();
              }}
            >
              <polygon class="ring" points={hex(1.22)} visibility={isSelected ? 'visible' : 'hidden'} />
              <polygon class="hex" points={hex(0.96)} />
              <Sigil strokes={sigil} size={R * 1.15} width={1.1} />
              {r.here && <circle class="here" cy={R * 1.08} r={R * 0.14} />}
            </g>
          );
        })}
      </svg>
      {path !== null ? <PathReading reading={pathReadout(s, path)} /> : <Readout state={s} reading={reading} send={send} step={cellOf(reading.shell) === NUMBERED ? { place: Math.min(place, top), top, to: (p) => (step(p), select(`shell-${p}`)) } : null} />}
    </div>
  );
}

/** The readout under the Tree: the selected shell's name (with ‹ › on the numbered cell) and sphere, its defeats and bounty, her sphere's virtue (spec 06, The spheres' virtues), and Scout (`Scouted`, which sets the scout aside). Always four lines, so selecting or scouting moves nothing. */
function Readout({ state, reading: r, send, step }: { state: GameState; reading: ShellReadout; send: Send; step: { place: number; top: number; to: (place: number) => void } | null }) {
  const intent = { type: 'scout', shell: r.scouted ? null : r.shell } as const;
  return (
    <div class="tree-readout" aria-live="polite">
      <p class="readout tree-name">
        {step && (
          <button type="button" class="step" aria-label="Down a numbered shell" disabled={step.place <= LAST_NAMED + 1} onClick={() => step.to(step.place - 1)}>
            ‹
          </button>
        )}
        <span class="name">{r.name}</span>
        {step && (
          <button type="button" class="step" aria-label="Up a numbered shell" disabled={step.place >= step.top} onClick={() => step.to(step.place + 1)}>
            ›
          </button>
        )}
        <span> · {sphereLine(r)}</span>
      </p>
      <p class="readout tree-defeats">
        {defeatsLine(r)}
        {r.here && ' · here now'}
      </p>
      <p class="readout tree-virtue">{r.virtue ?? ''}</p>
      <button type="button" class="choose" aria-label={r.scouted ? `Scouted ${r.name}, set aside` : `Scout ${r.name}`} aria-pressed={r.scouted} disabled={permits(state, intent) !== true} onClick={() => send(intent)}>
        {r.scouted ? 'Scouted' : 'Scout'}
      </button>
    </div>
  );
}

/** Activates on Enter or Space, as a click does. */
const onKeys = (activate: () => void) => (e: KeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  activate();
};

/** A path between two spheres (spec 06, The paths' virtues): drawn in full ink when open, faint when not, its letter's readout on a tap. A wide, unseen line over it takes the tap. */
function TreePath({ reading: r, from: p, to: q, selected, onPick }: { reading: PathReadout; from: { x: number; y: number }; to: { x: number; y: number }; selected: boolean; onPick: () => void }) {
  return (
    <g class="tree-path" data-path={r.path} data-open={r.open} role="button" tabIndex={0} aria-label={`${r.name}, ${r.open ? 'open' : 'not yet open'}`} aria-pressed={selected} onClick={onPick} onKeyDown={onKeys(onPick)}>
      <line class="seen" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
      <line class="hit" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
    </g>
  );
}

/** The readout under the Tree for a path tapped: its letter and spheres, whether it is open or what opens it, and its rule. Four lines as a shell's, the fourth kept empty, so tapping moves nothing. */
function PathReading({ reading: r }: { reading: PathReadout }) {
  const opens = r.open ? 'open' : r.opensWith.length === 0 ? 'waits for the supernal shells' : `opens when ${r.opensWith.join(' and ')} fall${r.opensWith.length === 1 ? 's' : ''}`;
  return (
    <div class="tree-readout" aria-live="polite">
      <p class="readout tree-name">
        <span class="name">{r.name}</span>
        <span> · {r.between[0]} to {r.between[1]}</span>
      </p>
      <p class="readout tree-defeats">{opens}</p>
      <p class="readout tree-virtue">{r.rule}</p>
      <button type="button" class="choose" disabled aria-hidden="true" tabIndex={-1} style={{ visibility: 'hidden' }}>
        Scout
      </button>
    </div>
  );
}
