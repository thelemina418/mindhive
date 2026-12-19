/**
 * The tending panel's rows of marks and bars (ADR 0025, The panel is rows of
 * marks and bars; #383): one row is its mark, its name with a small tag
 * after it, a bar, its count and its steps, in the same five places on every
 * row, so a control that is absent leaves its place empty and nothing shifts
 * (DESIGN.md, The No-Shift Rule). A row says in its accessible name what the
 * marks show (`name · number · effect`, philosophy.md, Words 2), and names
 * itself to the pointing (`useRows`).
 */
import { permits, type GameState, type Intent } from '../engine/engine';
import { useRows } from './PanelRows';
import type { Row } from './pointing';

/** A share of a bar, as a width or a place along it. */
const pc = (share: number): string => `${(Math.max(0, Math.min(1, share)) * 100).toFixed(2)}%`;

/** `n` of `of`, as a share from 0 to 1: nothing of nothing is none. */
export const share = (n: number, of: number): number => (of > 0 ? Math.max(0, Math.min(1, n / of)) : 0);

export interface BarProps {
  /** How much of the bar is filled, 0 to 1. */
  fill: number;
  /** What it is filled with: a caste's own fill (the mix bar's), or ink. */
  tone?: string;
  /** What is asked for past the fill, 0 to 1: drawn faint to there. */
  asked?: number | undefined;
  /** Where a notch is cut, 0 to 1: what the front can use. */
  notch?: number | undefined;
  /** Whether the bar's end is marked: a tick stepped to it means all the room. */
  end?: boolean;
  /** The bar's control, drawn over it: a tick stepped along it. */
  children?: preact.ComponentChildren;
}

/** A bar: a count against its room, drawn; its numbers are the row's. */
export function Bar({ fill, tone = 'ink', asked, notch, end = false, children }: BarProps) {
  return (
    <span class="bar" data-tone={tone} data-end={end || undefined}>
      {asked !== undefined && <i class="asked" style={{ width: pc(asked) }} />}
      <i class="fill" style={{ width: pc(fill) }} />
      {notch !== undefined && <i class="notch" style={{ left: pc(notch) }} />}
      {children}
    </span>
  );
}

/** A −/+ pair, each step asking `permits`: `fewer` and `more` name the pair (`Fewer soldiers`). */
export function Steps({ s, send, fewer, more }: { s: GameState; send: (intent: Intent) => void; fewer: [string, Intent]; more: [string, Intent] }) {
  return (
    <>
      <button type="button" aria-label={fewer[0]} disabled={permits(s, fewer[1]) !== true} onClick={() => send(fewer[1])}>
        −
      </button>
      <button type="button" aria-label={more[0]} disabled={permits(s, more[1]) !== true} onClick={() => send(more[1])}>
        +
      </button>
    </>
  );
}

export interface MarkRowProps {
  /** What the row reads, as a readout: its accessible name. */
  reads: string;
  mark: preact.ComponentChildren;
  name: string;
  /** The small control after the name (`1st`, `every`, a toggle), or nothing. */
  tag?: preact.ComponentChildren;
  bar?: preact.ComponentChildren;
  /** The count, and what it is of (`3` and `/ 3`). */
  count?: string | undefined;
  of?: string | undefined;
  steps?: preact.ComponentChildren;
  /** The row's name to the pointing (`pointing.ts`), when it acts on cells. */
  row?: Row;
  class?: string;
}

/** One row of the grammar. Every place is drawn, filled or not. */
export function MarkRow({ reads, mark, name, tag, bar, count, of, steps, row, class: cls }: MarkRowProps) {
  const ring = useRows();
  return (
    <div class={cls ? `mark-row ${cls}` : 'mark-row'} role="group" aria-label={reads} {...ring(row)}>
      <span class="mark">{mark}</span>
      <span class="name">
        {name}
        {tag}
      </span>
      {bar ?? <span />}
      <span class="count">
        {count !== undefined && <b>{count}</b>}
        {of !== undefined && <span class="of"> {of}</span>}
      </span>
      <span class="steps">{steps}</span>
    </div>
  );
}
