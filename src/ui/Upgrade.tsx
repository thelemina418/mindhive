/**
 * The panel's upgrade button (#500): what the panel is for, so the one thing
 * in it filled. Two lines in one box, the same size in every row: its price,
 * which leads (#503), and under it what the next level gains. Filled with honey while it can be paid
 * (outlined alone where it would lose for now, as a comb can);
 * else dashed, with a line of honey along its foot as far as the honey saved
 * reaches. While a session runs it is read, not pressed: its box kept, the
 * line of honey growing (ADR 0025, Focus keeps the panel).
 */
import { permits, type GameState, type Intent } from '../engine/engine';
import { inSession } from './MarkRow';

export interface UpgradeProps {
  s: GameState;
  /** What the next level gains: `+1.65/s`, and pollen's mark where it brings an ability. */
  gain: preact.ComponentChildren;
  /** Its price, its mark before it. */
  price: preact.ComponentChildren;
  /** What the price is paid in, for a screen reader. */
  paid: string;
  /** How much of the price is saved, 0 to 1; absent where the price is not saved for (a comb's workers). */
  saved?: number;
  /** Whether it would lose for now (a comb raised while places stand free): it may be pressed, and is not filled. */
  loses?: boolean;
  /** The button's whole name. */
  label: string;
  intent: Intent;
  send: (intent: Intent) => void;
}

export function Upgrade({ s, gain, price, paid, saved, loses = false, label, intent, send }: UpgradeProps) {
  const inner = (
    <>
      <b class="price">{price}</b>
      <span class="gain">{gain}</span>
      {saved !== undefined && <i class="saved" style={{ width: `${(100 * saved).toFixed(1)}%` }} />}
    </>
  );
  return inSession(s) ? (
    <span class="lever-price" data-ready={(saved ?? 0) >= 1 || undefined}>
      {inner}
      <span class="visually-hidden"> {paid} the next level</span>
    </span>
  ) : (
    <button type="button" class="buy lever-price" data-loses={loses || undefined} aria-label={label} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
      {inner}
    </button>
  );
}

/** The drawn chevron of what opens in place: down, and up once open. */
export const Chevron = () => (
  <svg class="chevron" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M2 3.5 5 6.5 8 3.5" />
  </svg>
);
