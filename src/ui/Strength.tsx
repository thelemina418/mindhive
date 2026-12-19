/**
 * The Strength group (spec 05, Made exact #343; ADR 0024, #368), last in the
 * tending panel, shown once a level can be afforded (`showsStrength`): it
 * renders `strengthReadout`, one row per kind (ADR 0025, The panel is rows of
 * marks and bars, #384): the mark of what it strengthens, its name, its level as a number (a level has no
 * top, so no bar or pips), and on a small line under them (the share a level adds, the same
 * for every kind, stands once beside the group's caption, `+5% a level`) what the levels held
 * now and with the next level do for one bee of the caste it serves (`a worker makes 0.1 honey/s → 0.105`,
 * `perBee`, #412; it replaced #407's `×1.10 → ×1.15`), then the next level's price in honey beside three buttons: the next level, the next
 * `SEVERAL`, and all the honey covers. Each button's name says what it buys and for how much (`Foragers,
 * next 5 levels, 276 honey`). Every button buys one kind only, and asks
 * `permits`, so it is drawn disabled when the honey doesn't cover it. While
 * a focus session or a breather runs the buttons are gone, their room kept,
 * and the levels and prices stay live (ADR 0025, Focus keeps the panel; #386).
 */
import { perBee, permits, SEVERAL, strengthReadout, type Action, type GameState, type LevelReadout, type Levels, type StrengthKind } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { HoneyMark } from './buildArt';
import { CasteMark } from './CasteMark';
import { HEART_MARK, WALL } from './lineMarks';
import { inSession, StandIn } from './MarkRow';
import { sender } from './send';

/**
 * A kind's mark: the mark of what it strengthens, so a kind is found by the row of the Bees or Front group it serves (#388).
 * Foragers the workers' dot, craft the builders' diamond, stingers the soldiers' dart, brood the Heart, where bees hatch, and wax processing the wall.
 */
const KIND_MARK: Readonly<Record<StrengthKind, preact.ComponentChildren>> = {
  foragers: <CasteMark mark="worker" />,
  craft: <CasteMark mark="builder" />,
  stingers: <CasteMark mark="soldier" />,
  brood: HEART_MARK,
  waxProcessing: WALL,
};

export interface StrengthProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * What one bee of the caste a kind serves does, in words (#412): the bee, its verb, what it makes and the
 * time it is counted over, each kind's chosen so its figures read whole (`perBee`'s reference: honey on
 * ground worth 1, the rest at warmth 1). Hatching is an hour's, as the Heart's line reads it.
 */
const BEE: Readonly<Record<StrengthKind, { bee: string; does: string; what: string; per: 's' | 'h' }>> = {
  foragers: { bee: 'worker', does: 'makes', what: 'honey', per: 's' },
  craft: { bee: 'builder', does: 'builds', what: 'work', per: 's' },
  stingers: { bee: 'soldier', does: 'strikes', what: 'hold', per: 's' },
  brood: { bee: 'nurse', does: 'adds', what: 'bees', per: 'h' },
  waxProcessing: { bee: 'worker', does: 'lays', what: 'wax', per: 's' },
};

/** `now` and `next` to three significant figures, or more where three would write them alike; past a thousand, as `fmt` writes it. */
function figures(now: number, next: number): [string, string] {
  if (now >= 1000) return [fmt(D(now)), fmt(D(next))];
  const at = (n: number, p: number) => String(Number(n.toPrecision(p)));
  let p = 3;
  while (p < 6 && at(now, p) === at(next, p)) p++;
  return [at(now, p), at(next, p)];
}

/** What one bee does with `level` levels of `kind` and with the next: `a worker makes 0.1 honey/s → 0.105`. */
export function beeLine(state: GameState, kind: StrengthKind, level: number): string {
  const { bee, does, what, per } = BEE[kind];
  const scale = per === 'h' ? 3600 : 1;
  const [now, next] = figures(perBee(state, kind, level) * scale, perBee(state, kind, level + 1) * scale);
  return `a ${bee} ${does} ${now} ${what}/${per} → ${next}`;
}

/** A row's three buys: the button's text, its aria-label and the levels it asks for. */
function buys(r: LevelReadout): readonly { text: string; label: string; levels: Levels }[] {
  const allLabel = `${r.name}, all the honey covers${r.all.levels === 0 ? '' : `, ${r.all.levels} ${r.all.levels === 1 ? 'level' : 'levels'}, ${honey(r.all.price)}`}`;
  return [
    { text: '1', label: `${r.name}, next level, ${honey(r.price)}`, levels: 1 },
    { text: String(SEVERAL), label: `${r.name}, next ${SEVERAL} levels, ${honey(r.five)}`, levels: SEVERAL },
    { text: 'All', label: allLabel, levels: 'all' },
  ];
}

const honey = (n: number) => `${fmt(D(n))} honey`;

export function Strength({ state: s, dispatch, now }: StrengthProps) {
  const send = sender(s, dispatch, now);
  const kinds = strengthReadout(s).kinds;
  // What a level adds, when every kind adds the same share (`TUNING.strength.adds`): said once, beside the caption.
  const same = kinds.length > 0 && kinds.every((r) => r.adds === kinds[0]!.adds) ? Math.round(kinds[0]!.adds * 100) : null;
  return (
    <section class="group strength" aria-label="Strength">
      <h2 class="section-head">
        Strength
        {same !== null && (
          <>
            <span class="sep"> · </span>
            <span class="level-adds">{`+${same}% a level`}</span>
          </>
        )}
      </h2>
      <ul class="strength-kinds">
        {kinds.map((r) => (
          <li key={r.kind} class="strength-kind">
            <span class="mark">{KIND_MARK[r.kind]}</span>
            <span class="strength-readout">
              <span class="name">{r.name}</span>
              <span class="visually-hidden"> · </span>
              <span class="value">{r.level}</span>
              <span class="visually-hidden"> · </span>
              <span class="effect">
                {/* What a level adds stands once, beside the group's caption, when every kind adds the same; a row still says its own to a screen reader. */}
                <span class={same === null ? undefined : 'visually-hidden'}>{`+${Math.round(r.adds * 100)}% · `}</span>
                {/* What one bee does now, and with the next level (#412). */}
                <span class="per-bee">{beeLine(s, r.kind, r.level)}</span>
              </span>
            </span>
            <span class="strength-price">
              <HoneyMark />
              {fmt(D(r.price))}
              <span class="visually-hidden"> honey</span>
            </span>
            <span class="strength-buys steps">
              {buys(r).map((b) =>
                inSession(s) ? (
                  <StandIn key={String(b.levels)}>{b.text}</StandIn>
                ) : (
                  <button key={String(b.levels)} type="button" aria-label={b.label} disabled={permits(s, { type: 'buyLevel', kind: r.kind, levels: b.levels }) !== true} onClick={() => send({ type: 'buyLevel', kind: r.kind, levels: b.levels })}>
                    {b.text}
                  </button>
                ),
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
