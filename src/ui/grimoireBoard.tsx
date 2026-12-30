/**
 * What the Grimoire's drawings are made of (#677): a small piece of the map,
 * laid out from a few lines of text and drawn through the map's own functions
 * (`mapArt.tsx`), and the numbers that tie it to the words under it.
 */
import type { ComponentChildren } from 'preact';
import type { Shell, Yield } from '../engine/engine';
import { Corners, hex, HiveHeart, ShellHeart } from './mapArt';
import { HEART_GROUND, lookOf, shellDark, shellFill, wokenFill } from './sigils';

/** Two cells that share an edge stand this far apart, and two rows this far. */
export const EDGE = 10 * Math.sqrt(3);
const ROW = 15;
const MASS = hex(1);

export interface CellProps {
  held?: boolean;
  /** The shell's ground's depth, 0 to 1. */
  depth?: number;
  /** How near its heart, 0 to 1, on ground its unrest has woken. */
  woken?: number;
  /** On the shell's ground, whether it is in the hive's reach: what it pays is lit. */
  reached?: boolean;
  yield?: Yield;
  /** The Heart (painted) on the hive's, the shell's heart (black) on the shell's. */
  heart?: boolean;
  hue: string;
  /** A deposit's comb, its level. */
  comb?: number;
  children?: ComponentChildren;
}

/** One cell's ground and what is drawn on it, the hive's or the shell's, as the map lays them. */
export function Cell({ held = false, depth = 0, woken, reached = false, yield: y = 1, comb, heart = false, hue, children }: CellProps) {
  const fill = held ? undefined : heart ? HEART_GROUND : woken !== undefined ? wokenFill(hue, woken) : shellFill(hue, depth);
  return (
    <>
      <g class={held ? (heart ? 'ground comb painted' : 'ground comb') : 'ground mass'}>
        <polygon points={MASS} style={fill === undefined ? undefined : { fill }} />
      </g>
      <g class={held ? 'cell held' : 'cell shell'} data-reached={reached || undefined}>
        <Corners yield={y} comb={comb ?? null} />
        {children}
      </g>
    </>
  );
}

/** Where a cell of a board stands, named by its column and its row: every second row half a cell to the right. */
export function at(key: string): { readonly x: number; readonly y: number } {
  const [c, r] = key.split(',').map(Number) as [number, number];
  return { x: c * EDGE + (r % 2) * (EDGE / 2), y: r * ROW };
}

export interface BoardProps {
  shell: Shell;
  /** The ground, a row to a line: `h` the hive's, `H` its Heart, `.` the shell's, `X` its heart, `x` its heart taken, a space for none. */
  rows: readonly string[];
  /** What is on a cell, by its column and row. */
  on?: Readonly<Record<string, Partial<Omit<CellProps, 'hue'>>>>;
  /** What is drawn over the cells. */
  children?: ComponentChildren;
  class?: string;
}

/** A piece of the map, in `shell`'s hue. */
export function Board({ shell, rows, on = {}, children, class: cls = '' }: BoardProps) {
  const { hue, sigil } = lookOf(shell);
  const cells = rows.flatMap((row, r) => [...row].map((mark, c) => ({ mark, key: `${c},${r}` })).filter((x) => x.mark !== ' '));
  const xs = cells.map(({ key }) => at(key).x);
  const ground = cells.filter((c) => c.mark === '.' || c.mark === 'X').map(({ key }) => at(key).x);
  const [near, far] = [Math.min(...ground), Math.max(...ground)];
  const left = Math.min(...xs) - EDGE / 2 - 2;
  return (
    <svg class={`map-key ${cls}`} viewBox={`${left} -13 ${Math.max(...xs) + EDGE / 2 + 2 - left} ${(rows.length - 1) * ROW + 26}`} style={{ '--shell': hue, '--shell-dark': shellDark(hue) }} aria-hidden="true">
      {cells.map(({ mark, key }) => {
        const { x, y } = at(key);
        const held = mark === 'h' || mark === 'H' || mark === 'x';
        return (
          <g key={key} transform={`translate(${x} ${y})`}>
            <Cell held={held} heart={mark === 'H' || mark === 'X'} depth={far > near ? (x - near) / (far - near) : 0} hue={hue} {...on[key]}>
              {mark === 'H' && <HiveHeart />}
              {(mark === 'X' || mark === 'x') && <ShellHeart strokes={sigil} fallen={mark === 'x'} />}
              {on[key]?.children}
            </Cell>
          </g>
        );
      })}
      {children}
    </svg>
  );
}

/** The number of a line of the key, at a corner of the cell it tells of, or `dx`, `dy` from its middle. */
export function Badge({ of, on, dx = 7, dy = -7 }: { of: number; on: string; dx?: number; dy?: number }) {
  const { x, y } = at(on);
  return (
    <g class="badge" transform={`translate(${x + dx} ${y + dy})`}>
      <g>
        <circle r={3.6} />
        <text y={1.5}>{of}</text>
      </g>
    </g>
  );
}
