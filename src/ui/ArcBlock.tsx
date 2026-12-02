import { arcReadout, type GameState } from '../engine/engine';

/**
 * The arc block (spec 14, The planet bar): at the bar's left, the arc's name
 * above the next arc and its step, `Next: Citrinitas · unseal ♄` (spec 15), in every mode. The crossing is a milestone
 * in the hive the arc was entered in, its name reading `Albedo begins`.
 */
export function ArcBlock({ state }: { state: GameState }) {
  const { arc, entered, next } = arcReadout(state);
  const name = `${arc}${entered ? ' begins' : ''}`;
  const nextLine = next && `Next: ${next.arc} · ${next.step}`;
  return (
    <div class={entered ? 'arc-block milestone' : 'arc-block'} role="group" aria-label="Arc">
      <span class="arc-name">{name}</span>
      {nextLine && <span class="arc-next">{nextLine}</span>}
    </div>
  );
}
