/**
 * The build plan panel (spec 04, UI), shown once the first building can be
 * afforded (`showsBuildPlan`): the plan's kinds in order, each with its
 * price and points, the next one marked inset, and the allowance readout.
 * Each kind can be moved earlier or later or removed, and a kind added to
 * the end. Every control asks `permits`, so all are drawn disabled in focus
 * and breathers, as is any edit that would change nothing.
 */
import { allowance, BUILDING_KINDS, points, price, permits, type Action, type GameState, type Intent } from '../engine/engine';

export interface BuildPlanProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A place in the plan, for the controls' names: 1st, 2nd, 3rd, 4th … 8th. */
const ordinal = (i: number): string => `${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'}`;

export function BuildPlan({ state: s, dispatch, now }: BuildPlanProps) {
  const { used, total } = allowance(s);
  const send = (intent: Intent) => {
    if (permits(s, intent) === true) dispatch({ ...intent, at: now() } as Action);
  };
  /** One control: an intent, its accessible name and its mark. */
  const control = (intent: Intent, label: string, mark: string) => (
    <button type="button" aria-label={label} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
      {mark}
    </button>
  );
  return (
    <section class="build-plan" aria-label="Build plan">
      <ol class="plan-kinds">
        {s.buildPlan.kinds.map((kind, i) => (
          // The plan may hold a kind twice: its place is its key.
          <li key={i} class="plan-kind" aria-current={i === s.buildPlan.next ? 'step' : undefined}>
            <span class="plan-readout">
              <span class="name">{kind}</span> · <span class="value">{price(kind)} honey</span> · <span class="effect">{points(kind) === 1 ? '1 point' : `${points(kind)} points`}</span>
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
        {BUILDING_KINDS.map((kind) => (
          <span key={kind}>{control({ type: 'addToPlan', kind }, `Add ${kind}`, `+ ${kind}`)}</span>
        ))}
      </span>
      <p class="allowance">
        <span class="name">Allowance</span> · <span class="value">{`${used} of ${total}`}</span>
      </p>
    </section>
  );
}
