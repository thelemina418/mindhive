/**
 * The vow for the next hive (spec 09, Made exact: one vow, in rising levels;
 * #623), under Plan once a shell has been banished. A line for the level the
 * shell marked would be met at: a cord tied in a cell, filled with ink while
 * the vow is taken, what the shell holds as, the royal jelly it pays, and the
 * one button that takes it or sets it aside. Under it the six levels, each
 * its rule and its pay, those kept with a tick, so what the next adds and what
 * comes after are read in one look. It is taken in a session too. Every
 * number is the engine's readout (`vowReadout`), and `permits` answers for
 * the button.
 */
import { permits, roman, showsVows, VOW_LEVELS, vowReadout, type GameState, type Intent } from '../engine/engine';
import { Face } from './abilityArt';
import { JellyMark } from './goodsArt';
import { BoundMark, BoundSign } from './vowArt';
import { vowLine, vowRule } from './vowWords';

/** Royal jelly paid once, for a sighted reader the figure and the mark. */
const Pays = ({ n }: { n: number }) => (
  <>
    +{n}
    <JellyMark />
    <span class="visually-hidden"> royal jelly</span>
  </>
);

export function Vows({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  if (!showsVows(s)) return null;
  const r = vowReadout(s);
  const intent: Intent = { type: r.taken ? 'setAsideVow' : 'takeVow' };
  return (
    <section class="tree-group vows" aria-label="Vow">
      <div class="tree-head">
        <h2 class="label">Vow</h2>
        {r.bound > 0 && <span>This hive: {roman(r.bound)}</span>}
      </div>
      <div class="vow" data-taken={(r.taken && r.next > 0) || undefined}>
        <span class="hex-cell">
          <Face>
            <BoundMark />
          </Face>
        </span>
        <p class="vow-told">
          <b>{r.next > 0 ? `Vow ${roman(r.next)}` : r.beaten ? `Vow ${roman(VOW_LEVELS)} kept` : 'No vow here'}</b>
          <span>{vowLine(r)}</span>
        </p>
        {r.next > 0 && (
          <p class="vow-pays">
            <b>
              <Pays n={r.steps[r.next - 1]!.pays} />
            </b>
            <span>once</span>
          </p>
        )}
        <button type="button" class="vow-take" aria-pressed={r.taken} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
          {r.taken ? 'Set aside' : 'Take'}
        </button>
      </div>
      <ol class="vow-levels">
        {r.steps.map((step) => (
          <li key={step.level} data-is={r.beaten ? step.is : 'later'}>
            <b>{roman(step.level)}</b>
            <span>{vowRule(step.rule, r.quiet)}</span>
            <span class="pay">
              {step.is === 'kept' ? (
                <>
                  <svg class="kept-sign" viewBox="-6 -6 12 12" aria-hidden="true">
                    <path d="M-4.5,0.5 L-1.5,3.5 L4.5,-3.5" />
                  </svg>
                  <span class="visually-hidden">kept</span>
                </>
              ) : (
                <Pays n={step.pays} />
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The level a hive is to be bound to, `none` with no vow. */
export const VowBound = ({ vow }: { vow: number }) => (
  <b class="vow-bound" data-taken={vow > 0 || undefined}>
    {vow > 0 && <BoundSign />}
    {vow > 0 ? roman(vow) : 'none'}
  </b>
);
