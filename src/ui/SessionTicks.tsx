/**
 * The ticks on the session's line, each pointing to its cell (#400, item 3).
 * A tick that keeps its cell (every change from save version 25) is a
 * button with a hit area wider and taller than its mark: pointing at it with
 * a mouse, or focusing it by keyboard, rings its cell on the map (`tickCell`,
 * read by `ShellMap`) and writes a small caption over it, `Gained · 4:12`,
 * the time from the session's start as the line is ruled. A click or a tap
 * pins it until a click elsewhere, a second click on it, or Escape. A tick
 * from an older save keeps no cell: it is drawn, and takes no pointer.
 * By keyboard the ticks are one stop in the tab order, the arrows walk them
 * (Home and End to the ends), so the line is never a long run of stops.
 * On the return report the small map reads the time instead (`tickAt`, #594).
 * What is pointed at and pinned is UI state, never saved; it works in focus,
 * in a breather and while paused alike, since it reads only the ticks.
 */
import type { Signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { span, timer } from './format';
import { byKeyboard } from './pointing';

/** The mark of a cell won (an upright bar) or lost (a wedge, point down), 8 by 10: the session's line and the line that names one draw the same. */
export function ChangeMark({ won }: { won: boolean }) {
  return (
    <svg class="change-mark" data-change={won ? 'won' : 'lost'} viewBox="0 0 8 10" width="8" height="10" preserveAspectRatio="none" aria-hidden="true">
      {won ? <rect x="1.5" y="0.5" width="5" height="9" /> : <path d="M0.8 0.5H7.2L4 9.2Z" />}
    </svg>
  );
}

/** A tick as the line places it: its step, which way the cell went, the cell's key when kept, and how far into the run it happened, in seconds. */
export interface Tick {
  readonly step: number;
  readonly won: boolean;
  readonly cell?: string;
  readonly at: number;
  /** How many went that way there, where one mark stands for several (`crowdedTicks`). */
  readonly n?: number;
}

/** A tick's name: its step, its side and its cell, so it stays the same tick as more are added. */
const idOf = (t: Tick, i: number): string => `${t.step}:${t.won ? 'won' : 'lost'}:${t.cell ?? i}`;

/** What a tick reads: `Gained · 4:12`, from the session's start. */
export const tickReads = (t: Tick): string => `${t.won ? 'Gained' : 'Lost'}${t.n === undefined ? '' : ` ${t.n}`} · ${t.at < 3600 ? timer(Math.floor(t.at)) : span(t.at)}`;

/** How many places a whole hive's line has: as many marks as stand side by side on the narrowest card. */
const CROWD = 32;

/**
 * A whole hive's changes as the line can hold them, which may be hundreds:
 * one mark for all that went one way in each of its `CROWD` places, where and
 * when the last of them did, saying how many (`n`).
 */
export function crowdedTicks(changes: readonly { readonly at: number; readonly won: boolean; readonly cell: string }[], seconds: number): readonly Tick[] {
  const places = new Map<string, Tick & { readonly n: number }>();
  for (const { at, won, cell } of changes) {
    const place = `${Math.min(CROWD - 1, Math.floor((at / seconds) * CROWD))} ${won}`;
    places.set(place, { step: at, won, cell, at, n: (places.get(place)?.n ?? 0) + 1 });
  }
  return [...places.values()];
}

/** Where along the line a tick stands, as a share of its length. */
const shareOf = (t: Tick, over: number): number => Math.min(1, t.at / over);

/** What places a mark along the line: its share of the length, which the stylesheet sets on a whole pixel (between two, a mark is drawn soft on a screen with one pixel to a pixel), and which is when the return report's playback passes it. */
export const placedAt = (share: number): { readonly '--at': string } => ({ '--at': Math.min(1, share).toFixed(4) });

export function SessionTicks({ ticks, over, tickCell, tickAt }: { ticks: readonly Tick[]; over: number; tickCell?: Signal<string | null> | undefined; tickAt?: Signal<number | null> | undefined }) {
  const [moused, setMoused] = useState<string | null>(null);
  const [keyed, setKeyed] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [stop, setStop] = useState<string | null>(null);
  const group = useRef<HTMLSpanElement>(null);
  const named = ticks.map((t, i) => ({ t, id: idOf(t, i) }));
  const pointable = named.filter((n) => n.t.cell !== undefined);
  const find = (id: string | null) => (id === null ? undefined : pointable.find((n) => n.id === id));
  const shown = find(moused) ?? find(keyed) ?? find(pinned);
  const cell = shown?.t.cell ?? null;
  const at = shown?.t.at ?? null;
  // The one stop in the tab order: the tick last focused, else the latest.
  const stopId = find(stop)?.id ?? pointable.at(-1)?.id;

  // Told to the map as soon as the line is drawn, so the ring and the caption come together.
  useLayoutEffect(() => {
    if (tickCell) tickCell.value = cell;
    if (tickAt) tickAt.value = at;
  }, [cell, tickCell, at, tickAt]);
  useEffect(() => () => void (tickCell && (tickCell.value = null)), [tickCell]);

  // Pinned, or shown by keyboard: a click anywhere but a tick lets it go, and so does Escape.
  const held = pinned !== null || keyed !== null;
  useEffect(() => {
    if (!held) return;
    const down = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest('.session-line .tick'))) setPinned(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPinned(null);
      setKeyed(null);
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key);
    };
  }, [held]);

  /** The arrows walk the ticks that point; Home and End go to the ends. */
  const walk = (e: KeyboardEvent, id: string) => {
    const i = pointable.findIndex((n) => n.id === id);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: pointable.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = pointable[Math.max(0, Math.min(pointable.length - 1, to))];
    if (next) group.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
  };

  const share = shown ? shareOf(shown.t, over) : 0;
  // Where marks stand for several, each is as tall as its share of the most.
  const most = Math.max(1, ...ticks.map((t) => t.n ?? 1));
  return (
    <span class="ticks" ref={group} role={pointable.length > 0 ? 'group' : undefined} aria-label={pointable.length > 0 ? 'Cells that changed hands' : undefined}>
      {named.map(({ t, id }) => {
        const style = { ...placedAt(shareOf(t, over)), ...(t.n === undefined ? {} : { '--tall': (t.n / most).toFixed(3) }) };
        const side = t.won ? 'won' : 'lost';
        if (t.cell === undefined) {
          return (
            <span key={id} class="tick" data-tick={side} style={style} aria-hidden="true">
              <ChangeMark won={t.won} />
            </span>
          );
        }
        return (
          <button
            key={id}
            type="button"
            class="tick"
            data-tick={side}
            data-id={id}
            data-shown={shown?.id === id || undefined}
            style={style}
            aria-label={tickReads(t)}
            aria-pressed={pinned === id}
            tabindex={id === stopId ? 0 : -1}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setMoused(id)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setMoused(null)}
            onFocus={(e) => {
              setStop(id);
              setKeyed(byKeyboard(e.currentTarget) ? id : null);
            }}
            onBlur={() => setKeyed(null)}
            onClick={() => setPinned((p) => (p === id ? null : id))}
            onKeyDown={(e) => walk(e, id)}
          >
            <ChangeMark won={t.won} />
          </button>
        );
      })}
      {shown && (
        <span class="tick-caption" data-tick={shown.t.won ? 'won' : 'lost'} data-edge={share < 0.12 ? 'start' : share > 0.88 ? 'end' : undefined} style={placedAt(share)} aria-hidden="true">
          {tickReads(shown.t)}
        </span>
      )}
    </span>
  );
}
