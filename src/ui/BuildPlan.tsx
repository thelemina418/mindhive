/**
 * The build plan panel (spec 04, UI), shown once the first building can be
 * afforded (`showsBuildPlan`): the plan's kinds in order, each with its
 * price and points, the next one marked inset, and the allowance readout.
 * Read-only for now: the plan's edits come with their own controls.
 */
import { allowance, points, price, type GameState } from '../engine/engine';

export function BuildPlan({ state: s }: { state: GameState }) {
  const { used, total } = allowance(s);
  return (
    <section class="build-plan" aria-label="Build plan">
      <ol class="plan-kinds">
        {s.buildPlan.kinds.map((kind, i) => (
          // The plan may hold a kind twice: its place is its key.
          <li key={i} class="plan-kind" aria-current={i === s.buildPlan.next ? 'step' : undefined}>
            <span class="name">{kind}</span> · <span class="value">{price(kind)} honey</span> · <span class="effect">{points(kind) === 1 ? '1 point' : `${points(kind)} points`}</span>
          </li>
        ))}
      </ol>
      <p class="allowance">
        <span class="name">Allowance</span> · <span class="value">{`${used} of ${total}`}</span>
      </p>
    </section>
  );
}
