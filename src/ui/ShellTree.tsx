/**
 * The Oak as it is drawn (spec 06, The Tree, Between shells; #327, #557,
 * #534): a woodcut of its trunk, the eleven hollows past the Gate as knotholes in it,
 * where the Tree of Life has its spheres, the Gate as the door among its roots, and the
 * snake as far up as it has climbed. The trunk and the snake are drawings
 * (`scripts/story/oak.ts`, cut by `npm run story`); the hollows are drawn here
 * over the one and under the other, so each can be chosen. A hollow freed is
 * filled with honey behind a rim of light; the next, open and not freed, is
 * dark behind a heavy rim; one known and not open yet has a thin one; every one
 * past that is undiscovered, a question mark, its name kept back. The one
 * marked is filled with light. The one chosen has a heavy line round it, and the
 * one pointed at a lighter one. How far the snake has come is read from the
 * defeats and stored nowhere (`climbed`).
 * Choosing one reads it beside the figure: its name, the enemy of bees it is, its defeats and bounty, with `Mark`, or `Marked`
 * on the shell marked: one always is (#577). The Gate, passed once, is never chosen again, so nothing of it is read. The numbered shells are not on it;
 * past Thaumiel a button under the figure reads the highest of them open. Each hive stands on its shell as a small cell of its Hero's, as on
 * the line over the map, the one at rest too (#648). Drawn on the Tree's sheet (`TreeSheet`). Every number is a pure engine readout (`shellReadout`), and
 * Mark asks `permits`.
 */
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { highestNumberedOpen, timesBanished, ladderReadout, permits, shellAt, shellById, shellReadout, type GameState, type HeroId, type Intent, type NamedShellId, type ShellId, type ShellReadout } from '../engine/engine';
import { JellyAmount } from './goodsArt';
import { CELL, EmblemMark } from './heroArt';
import { Sigil } from './mapArt';
import { DOOR, doorway, HOLLOW, PLACES, SPAN, type OnOak } from './oakPlaces';
import { lookOf } from './sigils';
import oak from './story/oak.svg';
import snake1 from './story/oak-1.svg';
import snake2 from './story/oak-2.svg';
import snake3 from './story/oak-3.svg';
import snake4 from './story/oak-4.svg';
import snake5 from './story/oak-5.svg';
import snake6 from './story/oak-6.svg';
import snake7 from './story/oak-7.svg';
import snake8 from './story/oak-8.svg';
import snake9 from './story/oak-9.svg';
import snake10 from './story/oak-10.svg';
import snake11 from './story/oak-11.svg';
import snake12 from './story/oak-12.svg';

/** Dispatches an intent when `permits` allows it (`sender`). */
type Send = (intent: Intent) => void;

/** The snake with one hollow freed, and each more. */
export const SNAKES = [snake1, snake2, snake3, snake4, snake5, snake6, snake7, snake8, snake9, snake10, snake11, snake12] as const;

const NAMED = Object.keys(PLACES) as OnOak[];
const isNamed = (shell: ShellId): shell is OnOak => Object.hasOwn(PLACES, shell);

const [LEFT, TOP, WIDE, HIGH] = SPAN;
const SIDE = (HOLLOW * Math.sqrt(3)) / 2;
const moved = ([x, y]: readonly [number, number]): string => `translate(${x} ${y})`;

/** A flat-topped cell's outline, reaching `r` from its middle to a point. */
const hex = (r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

/** How many of the twelve the snake has behind it: those up to the highest freed, 0 before the Gate is passed. */
export const climbed = (s: GameState): number => Math.max(0, ...ladderReadout(s).flatMap((r) => (r.defeats > 0 && (r.shell === 'propylaia' || isNamed(r.shell)) ? [shellById(r.shell).place + 2] : [])));

/** What a shell is, in words: `the wax moth`; nothing of one not met yet but that it is there. */
export const creatureLine = (r: ShellReadout): string => (!r.known ? 'not met yet' : (r.creature ?? 'past the last name'));

/** Which shell of the ladder it is, for one whose name is kept back: `the sixth shell`. */
export const ordinal = (shell: NamedShellId): string => `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][shellById(shell).place + 1]} hollow`;

/** What is said of a hollow past early access's end, once the player is there (#630). */
const LATER = 'opens in a later update';

/** What opens a shell not met yet: the one before it, named once it is known itself. */
function opensAfter(s: GameState, r: ShellReadout): string {
  if (r.closed) return LATER;
  const all = ladderReadout(s);
  const before = all[all.findIndex((c) => c.shell === r.shell) - 1];
  return before?.known ? (before.shell === 'propylaia' ? 'opens once the Gate is passed' : `opens once ${before.name} is banished`) : 'opens once the hollows before it are freed';
}

/** The defeats line of a readout: `banished 1 · bounty 3`, `not yet banished · bounty 18`, or `not yet open · bounty 32`, the bounty in royal jelly; of one closed only that; */
const DefeatsLine = ({ r }: { r: ShellReadout }) =>
  r.closed ? (
    <>{LATER}</>
  ) : (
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
  return at === 'propylaia' ? 'lilith' : isNamed(at) ? at : (beyond(s) ?? 'thaumiel');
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
  const cells = ladderReadout(s).filter((r) => isNamed(r.shell));
  const far = climbed(s);
  return (
    <div class="shell-tree">
      <svg class="tree" viewBox={SPAN.join(' ')} role="group" aria-label="The ladder">
        <image href={oak} x={LEFT} y={TOP} width={WIDE} height={HIGH} />
        {cells.map((r) => {
          const shell = r.shell as OnOak;
          return (
            <g
              key={shell}
              class="tree-cell"
              data-tree-cell={shell}
              data-open={r.open}
              data-known={r.known}
              data-closed={r.closed || undefined}
              data-freed={shellById(shell).place + 1 < far || undefined}
              data-marked={r.marked}
              data-here={r.here || undefined}
              data-rests={r.rests || undefined}
              transform={moved(PLACES[shell])}
              role="button"
              tabIndex={0}
              aria-label={r.known ? `${r.name}${r.closed ? ', closed' : ''}` : `Undiscovered, ${ordinal(shell)}`}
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
              <polygon class="hex" points={hex(HOLLOW)} />
              <polygon class="rim" points={hex(HOLLOW - 5)} />
              {r.known ? (
                <Sigil strokes={lookOf({ id: shell }).sigil} size={42} width={2.7} />
              ) : (
                <text class="unmet" dy="0.36em">
                  ?
                </text>
              )}
            </g>
          );
        })}
        {far > 0 && <image class="climber" href={SNAKES[far - 1]} x={LEFT} y={TOP} width={WIDE} height={HIGH} />}
        {/* Over every cell, so no neighbour covers them: the one pointed at or focused, then the one chosen. */}
        {pointed !== null && pointed !== selected && isNamed(pointed) && <Ring of={pointed} look="pointed" />}
        {isNamed(selected) && <Ring of={selected} look={pointed === selected ? 'chosen pointed' : 'chosen'} />}
        {ladderReadout(s).map((r) => (r.here || r.rests) && (r.shell === 'propylaia' || isNamed(r.shell)) && <Here key={r.shell} at={r.shell} hero={(r.here ? s.hero : s.second?.hive?.hero)?.id ?? null} rests={r.rests} />)}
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

/** The Oak small, on the way in to it (#650, #534): the door at its foot, the hollows freed filled with honey, the one the hive is on with ink, the next ringed, the rest one quiet shade. A shell off the Oak marks none. */
export function SmallTree({ state, at, next }: { state: GameState; at: ShellId; next: ShellId | null }) {
  const far = climbed(state);
  return (
    <svg class="small-tree" viewBox="100 30 280 628" aria-hidden="true">
      <path class="door" data-small-at={at === 'propylaia' ? at : undefined} d={doorway(6)} />
      {NAMED.map((shell) => (
        <polygon key={shell} class="hex" data-small-at={shell === at ? shell : undefined} data-freed={shellById(shell).place + 1 < far || undefined} points={hex(48)} transform={moved(PLACES[shell])} />
      ))}
      {next !== null && isNamed(next) && <polygon class="next" data-small-next={next} points={hex(43)} transform={moved(PLACES[next])} />}
    </svg>
  );
}

/** A hive on its shell: a small cell at the shell's corner with its Hero's emblem, on the Hero's colour, or the Heart's ring and dot on honey with none. */
function Here({ at, hero, rests }: { at: OnOak | 'propylaia'; hero: HeroId | null; rests: boolean }) {
  const [x, y] = at === 'propylaia' ? [DOOR.x, (DOOR.top + DOOR.foot) / 2] : PLACES[at];
  return (
    <g class="here" data-hive-at={at} data-hero={hero ?? undefined} data-rests={rests || undefined} transform={`translate(${(x + 0.62 * HOLLOW).toFixed(1)} ${(y - 0.66 * SIDE).toFixed(1)}) scale(.34)`} aria-hidden="true">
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

/** A line round a hollow, cased in the black it is cut in. */
function Ring({ of, look }: { of: OnOak; look: string }) {
  return (
    <g class={`tree-ring ${look}`} data-ring={of} transform={moved(PLACES[of])} aria-hidden="true">
      <polygon class="case" points={hex(HOLLOW + 2)} />
      <polygon class="line" points={hex(HOLLOW + 2)} />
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
