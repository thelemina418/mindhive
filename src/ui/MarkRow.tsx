/**
 * The tending panel's rows of marks and bars (ADR 0025, The panel is rows of
 * marks and bars; #383): one row is its mark, its name with a small tag
 * after it, a bar, its count and its steps, in the same five places on every
 * row, so a control that is absent leaves its place empty and nothing shifts
 * (DESIGN.md, The No-Shift Rule). A row says in its accessible name what the
 * marks show (`name · number · effect`, philosophy.md, Words 2), and names
 * itself to the pointing (`useRows`).
 *
 * While a focus session or a breather runs the panel keeps its rows and
 * loses its controls (ADR 0025, Focus keeps the panel; #386): `inSession`
 * says so, the steps and the tags are then not drawn, and what a tag had
 * chosen stays as a plain mark in its place. A control whose room no column
 * holds leaves a `StandIn` of its own size.
 */
import { permits, type GameState, type Intent } from '../engine/engine';
import { useRows } from './PanelRows';
import type { Row } from './pointing';

/** Whether a focus session or a breather runs: the panel's controls are then gone, their room kept (ADR 0025). */
export const inSession = (s: GameState): boolean => s.session.mode !== 'tending';

/** The room of a control that is gone while a session runs: its box, with nothing drawn and nothing to read or press. */
export function StandIn({ class: cls, children }: { class?: string; children?: preact.ComponentChildren }) {
  return (
    <span class={cls ? `stand-in ${cls}` : 'stand-in'} aria-hidden="true">
      {children}
    </span>
  );
}

export interface TagProps {
  s: GameState;
  /** The control's name. */
  label: string;
  /** Whether it is on. */
  on: boolean;
  disabled: boolean;
  onClick: () => void;
  /** Whether what it reads stays in a session while off (`2nd`): a toggle that is off leaves nothing. */
  reads?: boolean;
  children: preact.ComponentChildren;
}

/** The small control after a row's name. In a session it is no control: what it had chosen stays, as a plain mark the row's name already says. */
export function Tag({ s, label, on, disabled, onClick, reads = false, children }: TagProps) {
  if (inSession(s)) {
    return on || reads ? (
      <span class="tag set" data-on={on || undefined} aria-hidden="true">
        {children}
      </span>
    ) : null;
  }
  return (
    <button type="button" class="tag" aria-label={label} aria-pressed={on} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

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
  /** Where a tick stands, 0 to 1, drawn and not stepped: what a caste is hatched to, while a session runs. */
  tick?: number | undefined;
  /** The bar's control, drawn over it: a tick stepped along it. */
  children?: preact.ComponentChildren;
}

/** A bar: a count against its room, drawn; its numbers are the row's. */
export function Bar({ fill, tone = 'ink', asked, notch, end = false, tick, children }: BarProps) {
  return (
    <span class="bar" data-tone={tone} data-end={end || undefined}>
      {asked !== undefined && <i class="asked" style={{ width: pc(asked) }} />}
      <i class="fill" style={{ width: pc(fill) }} />
      {notch !== undefined && <i class="notch" style={{ left: pc(notch) }} />}
      {tick !== undefined && <i class="tick" style={{ left: pc(tick) }} />}
      {children}
    </span>
  );
}

/** A −/+ pair, each step asking `permits`: `fewer` and `more` name the pair (`Fewer soldiers`). Gone while a session runs: the row's steps place keeps their room. */
export function Steps({ s, send, fewer, more }: { s: GameState; send: (intent: Intent) => void; fewer: [string, Intent]; more: [string, Intent] }) {
  if (inSession(s)) return null;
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
