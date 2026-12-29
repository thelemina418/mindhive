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
 * The shells open stand in their hues, the one after them, not open yet, in a
 * faint wash of its own; every one past that is undiscovered: a bare cell with a
 * question mark, its name kept back. The cell chosen has one heavy ink line
 * round it, cased in the sheet's ground, and the one pointed at a lighter one,
 * the same on whatever stands under them. Choosing a cell reads it
 * beside the figure: its name, the enemy of bees it is, its defeats and bounty, with `Mark`, or `Marked`
 * on the shell marked: one always is (#577). Each hive stands on its shell as a small cell of its Hero's, as on
 * the line over the map, the one at rest too (#648). Drawn on the Tree's sheet (`TreeSheet`). Every number is a pure engine readout (`shellReadout`), and
 * Mark asks `permits`.
 */
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { highestNumberedOpen, timesBanished, ladderReadout, permits, shellAt, shellById, shellReadout, type GameState, type HeroId, type Intent, type NamedShellId, type ShellId, type ShellReadout } from '../engine/engine';
import { JellyAmount } from './goodsArt';
import { CELL, EmblemMark } from './heroArt';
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

/** What a shell is, in words: `the wax moth`; nothing of one not met yet but that it is there. */
export const creatureLine = (r: ShellReadout): string => (!r.known ? 'not met yet' : r.shell === 'propylaia' ? 'the way in' : (r.creature ?? 'past the last name'));

/** Which shell of the ladder it is, for one whose name is kept back: `the sixth shell`. */
export const ordinal = (shell: NamedShellId): string => `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][shellById(shell).place + 1]} shell`;

/** What opens a shell not met yet: the one before it, named once it is known itself. */
function opensAfter(s: GameState, r: ShellReadout): string {
  const all = ladderReadout(s);
  const before = all[all.findIndex((c) => c.shell === r.shell) - 1];
  return before?.known ? (before.shell === 'propylaia' ? 'opens once the Gate is passed' : `opens once ${before.name} is banished`) : 'opens once the shells before it are banished';
}

/** The defeats line of a readout: `banished 1 · bounty 3`, `not yet banished · bounty 18`, or `not yet open · bounty 32`, the bounty in royal jelly. */
const DefeatsLine = ({ r }: { r: ShellReadout }) => (
  <>
    {r.open ? timesBanished({ id: r.shell }, r.defeats) : 'not yet open'} · bounty <JellyAmount>{r.bounty}</JellyAmount>
  </>
);

/** The numbered shell a hive past Thaumiel may be sent to, the highest open; null until then. */
function beyond(s: GameState): ShellId | null {
  const place = highestNumberedOpen(s);
  return place === null ? null : shellAt(place).id;
}

/** The shell read as the Tree opens: the one marked, else the one attempted; Lilith from the threshold. */
export function opensOn(s: GameState): ShellId {
  const at = ladderReadout(s).find((c) => c.marked)?.shell ?? s.ladder.shell;
  return at === 'propylaia' ? 'lilith' : isSphere(at) ? at : (beyond(s) ?? 'thaumiel');
}

export interface ShellTreeProps {
  state: GameState;
  send: Send;
  /** The shell read, and what chooses it. */
  selected: ShellId;
  select: (shell: ShellId) => void;
  /** What more is said of it, under its readout. */
  children?: ComponentChildren;
}

export function ShellTree({ state: s, send, selected, select, children }: ShellTreeProps) {
  const [pointed, point] = useState<ShellId | null>(null);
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
              data-known={r.known}
              data-marked={r.marked}
              data-here={r.here || undefined}
              data-rests={r.rests || undefined}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
              style={{ '--hue': hue }}
              role="button"
              tabIndex={0}
              aria-label={r.known ? r.name : `Undiscovered, ${ordinal(shell)}`}
              aria-pressed={selected === shell}
              aria-current={r.here || undefined}
              onClick={() => select(shell)}
              onPointerEnter={(e) => e.pointerType !== 'touch' && point(shell)}
              onPointerLeave={() => point(null)}
              onFocus={() => point(shell)}
              onBlur={() => point(null)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                select(shell);
              }}
            >
              <polygon class="hex" points={hex(1)} />
              {r.known ? (
                <Sigil strokes={sigil} size={R * 1.12} width={1} />
              ) : (
                <text class="unmet" dy="0.36em">
                  ?
                </text>
              )}
            </g>
          );
        })}
        {/* Over every cell, so no neighbour covers them: the one pointed at or focused, then the one chosen. */}
        {pointed !== null && pointed !== selected && isSphere(pointed) && <Ring of={pointed} look="pointed" />}
        {isSphere(selected) && <Ring of={selected} look={pointed === selected ? 'chosen pointed' : 'chosen'} />}
        {cells.map((r) => (r.here || r.rests) && <Here key={r.shell} at={r.shell as Sphere} hero={(r.here ? s.hero : s.second?.hive?.hero)?.id ?? null} rests={r.rests} />)}
      </svg>
      {past !== null && (
        // Off the Tree, and still where a hive may go: marked from here, as nothing else would mark it again.
        <button type="button" class="tree-beyond" aria-pressed={selected === past} onClick={() => select(past)}>
          {shellReadout(s, past).name}, past {shellById('thaumiel').name}
        </button>
      )}
      <div class="tree-beside">
        <Readout state={s} reading={shellReadout(s, selected)} send={send} />
        {children}
      </div>
    </div>
  );
}

/** The Tree small, on the way in to it (#650): the shell the hive is on filled with its hue, the next ringed, the rest the shape they stand in. A shell off the Tree marks none. */
export function SmallTree({ at, next }: { at: ShellId; next: ShellId | null }) {
  const spheres = Object.keys(CELLS) as Sphere[];
  return (
    <svg class="small-tree" viewBox={SPAN} aria-hidden="true">
      {spheres.map((shell) => {
        const { x, y } = placeOf(shell);
        return <polygon key={shell} class="hex" data-small-at={shell === at ? shell : undefined} style={shell === at ? { '--hue': lookOf({ id: shell }).hue } : undefined} points={hex(0.94)} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} />;
      })}
      {next !== null && isSphere(next) && <polygon class="next" data-small-next={next} points={hex(0.88)} transform={`translate(${placeOf(next).x.toFixed(2)} ${placeOf(next).y.toFixed(2)})`} />}
    </svg>
  );
}

/** A hive on its shell: a small cell at the shell's corner with its Hero's emblem, on the Hero's colour, or the Heart's ring and dot on honey with none. */
function Here({ at, hero, rests }: { at: Sphere; hero: HeroId | null; rests: boolean }) {
  const { x, y } = placeOf(at);
  return (
    <g class="here" data-hive-at={at} data-hero={hero ?? undefined} data-rests={rests || undefined} transform={`translate(${(x + 0.62 * R).toFixed(2)} ${(y - 0.66 * SIDE).toFixed(2)}) scale(.075)`} aria-hidden="true">
      <path class="cell" d={CELL} />
      {hero === null ? (
        <g class="none" transform="scale(.6)">
          <circle r={34} />
          <circle class="dot" r={9} />
        </g>
      ) : (
        <g transform="scale(.75)">
          <EmblemMark hero={hero} />
        </g>
      )}
    </g>
  );
}

/** A line round a cell, along the edges it shares, cased in the sheet's ground. */
function Ring({ of, look }: { of: Sphere; look: string }) {
  const { x, y } = placeOf(of);
  return (
    <g class={`tree-ring ${look}`} data-ring={of} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} aria-hidden="true">
      <polygon class="case" points={hex(0.99)} />
      <polygon class="line" points={hex(0.99)} />
    </g>
  );
}

/** The readout of the shell chosen: its name and what it is, its defeats and bounty, or that it is undiscovered and what opens it, and Mark (`Marked` where it is). Every line's room is always kept, so choosing or marking moves nothing. */
function Readout({ state, reading: r, send }: { state: GameState; reading: ShellReadout; send: Send }) {
  const intent = { type: 'mark', shell: r.shell } as const;
  return (
    <div class="tree-readout" aria-live="polite">
      <p class="tree-name">{r.known ? r.name : 'Undiscovered'}</p>
      <p class="tree-sphere">
        {creatureLine(r)}
        {r.here ? ' · here now' : r.rests && ' · the other hive is here'}
      </p>
      <p class="tree-defeats">{r.known ? <DefeatsLine r={r} /> : opensAfter(state, r)}</p>
      <button type="button" class="choose" aria-label={r.marked ? `Marked ${r.name}` : `Mark ${r.known ? r.name : 'it'}`} aria-pressed={r.marked} disabled={!r.marked && permits(state, intent) !== true} onClick={() => send(intent)}>
        {r.marked ? 'Marked' : 'Mark'}
      </button>
    </div>
  );
}
