import { arcStanding, type GameState } from '../engine/engine';

/**
 * The arc block (spec 14, The planet bar): at the bar's left, the arc's name
 * above what the next arc needs, in every mode. The crossing is a milestone
 * in the hive the arc was entered in, its name reading `Albedo begins`.
 */
export function ArcBlock({ state }: { state: GameState }) {
  const { arc, entered, next } = arcStanding(state);
  const name = `${arc}${entered ? ' begins' : ''}`;
  const needs = next && `${next.arc} needs ${next.needs}`;
  return (
    <div class={entered ? 'arc-block milestone' : 'arc-block'} role="group" aria-label="Arc" title={needs ? `${name} · ${needs}` : name}>
      <span class="arc-name">{name}</span>
      {needs && <span class="arc-next">{needs}</span>}
    </div>
  );
}
