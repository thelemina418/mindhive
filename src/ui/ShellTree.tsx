/**
 * The ladder drawn as the Tree of Life (spec 06, The Tree, Between shells;
 * #327, #557): the eleven named shells, each the cell of the sphere it is
 * averse to, Choronzon on Da'ath. The cells stand on one lattice and share
 * their edges, the middle pillar half a cell off the two beside it, so the
 * Tree is one figure, as the hive's map is, and a sphere touches those it is
 * joined to; no path is drawn between them. The lattice is the map's turned
 * a quarter, flat side up, which is how the three pillars stand. Propylaia,
 * the threshold, and the numbered shells are not spheres, and are not on it;
 * past Thaumiel a button under the figure reads the highest of them open.
 * A shell not open yet is a faint tint of its hue. Choosing a cell reads it
 * beside the figure: its name, the sphere, its defeats and bounty, and on
 * Lilith Regnum with its rank (spec 06, Virtues), with `Mark`, or `Marked`
 * on the shell marked, which one tap sets aside. The shell attempted now
 * carries a dot in its corner. Every number is a pure engine readout (`shellReadout`), and
 * Mark asks `permits`.
 */
import { useState } from 'preact/hooks';
import { highestNumberedOpen, timesBanished, ladderReadout, permits, shellAt, shellReadout, type GameState, type Intent, type NamedShellId, type ShellId, type ShellReadout } from '../engine/engine';
import { Sigil } from './mapArt';
import { lookOf } from './sigils';

/** Dispatches an intent when `permits` allows it (`sender`). */
type Send = (intent: Intent) => void;

/** The shells on the Tree: every named one but the threshold. */
type Sphere = Exclude<NamedShellId, 'propylaia'>;

/** Each cell's pillar (-1 left, 0 middle, 1 right) and how many cells down it stands: the outer pillars half a cell lower than the middle's. */
const CELLS: Readonly<Record<Sphere, { readonly pillar: -1 | 0 | 1; readonly down: number }>> = {
  thaumiel: { pillar: 0, down: 0 }, // Kether
  ghagiel: { pillar: 1, down: 0.5 }, // Chokmah
  satariel: { pillar: -1, down: 0.5 }, // Binah
  choronzon: { pillar: 0, down: 1 }, // Da'ath
  ghagsheblah: { pillar: 1, down: 1.5 }, // Chesed
  golachab: { pillar: -1, down: 1.5 }, // Geburah
  thagirion: { pillar: 0, down: 2 }, // Tiphareth
  'aarab-zaraq': { pillar: 1, down: 2.5 }, // Netzach
  samael: { pillar: -1, down: 2.5 }, // Hod
  gamaliel: { pillar: 0, down: 3 }, // Yesod
  lilith: { pillar: 0, down: 4 }, // Malkuth
};

const isSphere = (shell: ShellId): shell is Sphere => Object.hasOwn(CELLS, shell);

/** A cell's reach from its middle to a point, and to a side. */
const R = 10;
const SIDE = (R * Math.sqrt(3)) / 2;

export const placeOf = (shell: Sphere): { readonly x: number; readonly y: number } => ({ x: CELLS[shell].pillar * 1.5 * R, y: CELLS[shell].down * 2 * SIDE });

/** A flat-topped cell's outline, `k` of its size. */
const hex = (k: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(Math.cos(a) * R * k).toFixed(2)},${(Math.sin(a) * R * k).toFixed(2)}`;
  }).join(' ');

/** The figure's bounds, with room for a line round it. */
const SPAN = `${-2.5 * R - 1} ${-SIDE - 1} ${5 * R + 2} ${10 * SIDE + 2}`;

/** The sphere line of a readout: `averse to Malkuth`. */
export const sphereLine = (r: ShellReadout): string => (r.averse ? `averse to ${r.averse}` : r.shell === 'propylaia' ? 'the threshold' : 'averse to no sphere');

/** The defeats line of a readout: `banished 1 · bounty 3`, `not yet banished · bounty 18`, or `not yet open · bounty 32`. */
export const defeatsLine = (r: ShellReadout): string => `${r.open ? timesBanished({ id: r.shell }, r.defeats) : 'not yet open'} · bounty ${r.bounty}`;

/** The numbered shell a hive past Thaumiel may be sent to, the highest open; null until then. */
function beyond(s: GameState): ShellId | null {
  const place = highestNumberedOpen(s);
  return place === null ? null : shellAt(place).id;
}

/** The shell read as the Tree opens: the one marked, else the one attempted; Lilith from the threshold. */
function opensOn(s: GameState): ShellId {
  const at = ladderReadout(s).find((c) => c.marked)?.shell ?? s.ladder.shell;
  return at === 'propylaia' ? 'lilith' : isSphere(at) ? at : (beyond(s) ?? 'thaumiel');
}

export function ShellTree({ state: s, send, children }: { state: GameState; send: Send; children?: preact.ComponentChildren }) {
  const [selected, select] = useState<ShellId>(() => opensOn(s));
  const past = beyond(s);
  const cells = ladderReadout(s).filter((r) => isSphere(r.shell));
  return (
    <div class="shell-tree">
      <svg class="tree" viewBox={SPAN} role="group" aria-label="The ladder">
        {cells.map((r) => {
          const shell = r.shell as Sphere;
          const { x, y } = placeOf(shell);
          const { hue, sigil } = lookOf({ id: shell });
          return (
            <g
              key={shell}
              class="tree-cell"
              data-tree-cell={shell}
              data-open={r.open}
              data-marked={r.marked}
              data-here={r.here || undefined}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
              style={{ '--hue': hue }}
              role="button"
              tabIndex={0}
              aria-label={r.name}
              aria-pressed={selected === shell}
              onClick={() => select(shell)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                select(shell);
              }}
            >
              <polygon class="hex" points={hex(1)} />
              <Sigil strokes={sigil} size={R * 1.12} width={1} />
              {r.here && <circle class="here" cx={-R * 0.78} r={R * 0.09} />}
              <polygon class="ring" points={hex(0.93)} />
            </g>
          );
        })}
      </svg>
      {past !== null && (
        // Off the Tree, and still where a hive may go: marked from here, as nothing else would mark it again.
        <button type="button" class="tree-beyond" aria-pressed={selected === past} onClick={() => select(past)}>
          {shellReadout(s, past).name}, past the Tree
        </button>
      )}
      <div class="tree-beside">
        <Readout state={s} reading={shellReadout(s, selected)} send={send} />
        {children}
      </div>
    </div>
  );
}

/** The readout of the shell chosen: its name and sphere, its defeats and bounty, Regnum's line on Lilith (spec 06, Virtues), and Mark (`Marked`, which sets the mark aside). Every line's room is always kept, so choosing or marking moves nothing. */
function Readout({ state, reading: r, send }: { state: GameState; reading: ShellReadout; send: Send }) {
  const intent = { type: 'mark', shell: r.marked ? null : r.shell } as const;
  return (
    <div class="tree-readout" aria-live="polite">
      <p class="tree-name">{r.name}</p>
      <p class="tree-sphere">
        {sphereLine(r)}
        {r.here && ' · here now'}
      </p>
      <p class="tree-defeats">{defeatsLine(r)}</p>
      <p class="tree-virtue">{r.virtue ?? ''}</p>
      <button type="button" class="choose" aria-label={r.marked ? `Marked ${r.name}, set aside` : `Mark ${r.name}`} aria-pressed={r.marked} disabled={permits(state, intent) !== true} onClick={() => send(intent)}>
        {r.marked ? 'Marked' : 'Mark'}
      </button>
    </div>
  );
}
