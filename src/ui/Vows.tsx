/**
 * The vows for the next hive (spec 09, What lasts; #586), on the Tree once a
 * shell has been banished. A row each: its icon in a cell, filled with ink
 * while the vow is taken; what it makes harder, what it takes from the levers
 * the Queen strengthens (#608) and the royal jelly it pays, figures side by side; and its level between `−` and `+`. Under its name
 * one line says what opens the next level, or that every level is open. They
 * are taken on a shell already banished, in a session too: while another is
 * marked they are still read, their steps disabled, and a line says why.
 * Every number is the engine's readout (`vowReadout`), and each step asks
 * `permits`.
 */
import { boundWords, permits, roman, showsVows, VOW_NAME, vowReadout, vowsTaken, type GameState, type Intent, type VowReadout, type Vows as Taken } from '../engine/engine';
import { Face } from './abilityArt';
import { JellyMark } from './goodsArt';
import { BoundSign, VowMark, VowSign } from './vowArt';

/** What sets `r`'s vow at `level` for the next hive: 0 sets it aside. */
const setsAt = (r: VowReadout, level: number): Intent => (level === 0 ? { type: 'setAsideVow', vow: r.vow } : { type: 'takeVow', vow: r.vow, level });

/** The line under a vow's name: that it is no hardship on `shell`, else what its next level needs, or that there is none past it. */
export function levelLine(r: VowReadout, shell: string): { readonly locked: boolean; readonly line: string } {
  if (!r.acts) return { locked: false, line: `Not on ${shell}: it sends no surges` };
  if (r.next !== null) return { locked: true, line: r.next };
  return { locked: false, line: r.level === r.open ? 'The highest level' : 'Every level is open' };
}

const Lock = () => (
  <svg class="lock-sign" viewBox="-7 -10.5 14 18" aria-hidden="true">
    <g class="lock">
      <rect x="-6" y="-3" width="12" height="9" rx="1" />
      <path d="M-3.6,-3 V-6 A3.6,3.6 0 0 1 3.6,-6 V-3" />
    </g>
  </svg>
);

export function Vows({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  if (!showsVows(s)) return null;
  const { shell, beaten, vows } = vowReadout(s);
  const bound = boundWords(s.vows);
  return (
    <section class="tree-group vows" aria-label="Vows">
      <div class="tree-head">
        <h2 class="label">Vows</h2>
        {bound !== null && <span>This hive: {bound}</span>}
      </div>
      {!beaten && <p class="vows-wait">{shell} is not banished yet. Mark a shell that is, to take it again under a vow.</p>}
      <ul>
        {vows.map((r) => (
          <Vow key={r.vow} s={s} send={send} r={r} shell={shell} />
        ))}
      </ul>
    </section>
  );
}

function Vow({ s, send, r, shell }: { s: GameState; send: (intent: Intent) => void; r: VowReadout; shell: string }) {
  const { locked, line } = levelLine(r, shell);
  const step = (by: 1 | -1) => {
    const intent = setsAt(r, Math.max(0, r.level + by));
    return (
      <button type="button" aria-label={`${r.name}, one level ${by > 0 ? 'more' : 'less'}`} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
        {by > 0 ? '+' : '−'}
      </button>
    );
  };
  return (
    <li class="vow" data-vow={r.vow} data-taken={r.level > 0 || undefined}>
      <span class="hex-cell">
        <Face>
          <VowMark vow={r.vow} />
        </Face>
      </span>
      <p class="vow-told">
        <b>{r.name}</b>
        <span data-locked={locked || undefined}>
          {locked && <Lock />}
          {line}
        </span>
      </p>
      {r.acts && (
        <p class="vow-figure">
          <b>{r.figure}</b>
          <span>{r.word}</span>
        </p>
      )}
      {r.acts && r.takes.length > 0 && (
        <p class="vow-figure takes">
          <b>
            {r.takes.map((t) => (
              <span key={t.word}>{t.figure}</span>
            ))}
          </b>
          <span>{r.takes.map((t) => t.word).join(', ')}</span>
        </p>
      )}
      {r.acts && r.pays !== null && (
        <p class="vow-figure pays">
          {r.pays === 0 ? (
            <>
              <b>paid</b>
              <span>on {shell}</span>
            </>
          ) : (
            <>
              <b>
                +{r.pays}
                <JellyMark />
              </b>
              <span>
                <span class="visually-hidden">royal jelly, </span>once
              </span>
            </>
          )}
        </p>
      )}
      <span class="vow-steps" role="group" aria-label={`${r.name} level`}>
        {step(-1)}
        <output aria-live="polite">{r.level === 0 ? <span class="none">none</span> : roman(r.level)}</output>
        {step(1)}
      </span>
    </li>
  );
}

/** The vows a hive is to be bound to, each its icon and its level, `none` with none; and where there is less room, one icon and how many (tree-foot.css shows one of the two). */
export function VowsBound({ vows }: { vows: Taken }) {
  const taken = vowsTaken(vows);
  return (
    <b class="vows-bound" data-taken={taken.length > 0 || undefined}>
      <span class="each">
        {taken.length === 0
          ? 'none'
          : taken.map((vow) => (
              <span key={vow}>
                <VowSign vow={vow} />
                <span class="visually-hidden">{VOW_NAME[vow]} </span>
                {roman(vows[vow] ?? 0)}
              </span>
            ))}
      </span>
      <span class="many">
        <BoundSign />
        {taken.length}
      </span>
    </b>
  );
}
