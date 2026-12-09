/**
 * The build plan panel (spec 04, UI), shown once the first building can be
 * afforded (`showsBuildPlan`): it renders `planReadout`, the plan's kinds in
 * order, each with its price and points, the next one marked inset, and the
 * allowance readout. Once strength shows (`showsStrength`, spec 05), the next
 * allowance point's price sits on its button beside that readout.
 * Each kind can be moved earlier or later or removed, and a kind held
 * (`kindsHeld`: comb, fort and each a planet has granted) added to the end. Every control asks `permits`, so all are drawn disabled in focus
 * and breathers, as is any edit that would change nothing.
 */
import { kindsHeld, permits, planReadout, showsStrength, strengthReadout, type Action, type GameState, type Intent } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { sender } from './send';

export interface BuildPlanProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A place in the plan, for the controls' names: 1st, 2nd, 3rd, 4th … 8th. */
const ordinal = (i: number): string => `${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'}`;

export function BuildPlan({ state: s, dispatch, now }: BuildPlanProps) {
  const plan = planReadout(s);
  const send = sender(s, dispatch, now);
  /** One control: an intent, its accessible name and its mark. */
  const control = (intent: Intent, label: string, mark: string) => (
    <button type="button" aria-label={label} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
      {mark}
    </button>
  );
  return (
    <section class="build-plan" aria-label="Build plan">
      <ol class="plan-kinds">
        {plan.kinds.map(({ kind, price, points, next }, i) => (
          // The plan may hold a kind twice: its place is its key.
          <li key={i} class="plan-kind" aria-current={next ? 'step' : undefined}>
            <span class="plan-readout">
              <span class="name">{kind}</span> · <span class="value">{price}</span> · <span class="effect">{points}</span>
            </span>
            <span class="plan-edits">
              {control({ type: 'movePlanItem', from: i, to: i - 1 }, `Move ${kind}, ${ordinal(i)}, earlier`, '‹')}
              {control({ type: 'movePlanItem', from: i, to: i + 1 }, `Move ${kind}, ${ordinal(i)}, later`, '›')}
              {control({ type: 'removeFromPlan', index: i }, `Remove ${kind}, ${ordinal(i)}`, '×')}
            </span>
          </li>
        ))}
      </ol>
      <span class="plan-add" role="group" aria-label="Add to the plan">
        {kindsHeld(s).map((kind) => (
          <span key={kind}>{control({ type: 'addToPlan', kind }, `Add ${kind}`, `+ ${kind}`)}</span>
        ))}
      </span>
      <p class="allowance">
        <span>
          <span class="name">Allowance</span> · <span class="value">{plan.allowance}</span>
        </span>
        {showsStrength(s) && <Point state={s} control={control} />}
      </p>
    </section>
  );
}

/** The next allowance point's button, its price on it (spec 05, UI). */
function Point({ state, control }: { state: GameState; control: (intent: Intent, label: string, mark: string) => preact.JSX.Element }) {
  const price = `${fmt(D(strengthReadout(state).point.price))} honey`;
  return control({ type: 'buyPoint' }, `Allowance point, ${price}`, price);
}
