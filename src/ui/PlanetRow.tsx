import { releaseCapture } from './drag';
import { multiplierReadout } from './format';
import {
  activeHabit,
  availableVarieties,
  habitById,
  hourPlanet,
  levelProgress,
  PLANET_SYMBOL,
  planetAllowance,
  planetDignity,
  planetRectified,
  remaining,
  remainingSigils,
  sigilAllowance,
  type Habit,
  TUNING,
  unsealedPlanets,
  type GameState,
  type Planet,
  type SigilKind,
  type Variety,
} from '../engine/engine';

/** The row's planets, in the order of their days' hours: ☽ ☿ ♀ ☉ ♂ ♃ ♄. */
export const ROW_ORDER: readonly Planet[] = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'];

export interface PlanetRowProps {
  state: GameState;
  /** Whether glyphs can be picked up and dropped: tending only. */
  tending: boolean;
  /** The variety or sigil picked up or dragged from the row, shown pressed, or null. */
  picked: Variety | SigilKind | null;
  /** The planet expanded to its varieties, or null. */
  expanded: Planet | null;
  /** Any click on a planet, sealed or not, in any mode. */
  onPlanet: (planet: Planet) => void;
  onPick: (variety: Variety) => void;
  /** Pressing on a planet or a variety starts a drag of its glyph. */
  onDragStart: (variety: Variety) => void;
  onPickSigil: (sigil: SigilKind) => void;
  /** Pressing on a sigil starts a drag of it. */
  onDragSigil: (sigil: SigilKind) => void;
  /** A glyph from the hive is picked up or dragged, so the row can take it back. */
  returning: boolean;
  /** A drag was released anywhere over the row. */
  onReturn: () => void;
}

/** The hive's sigils with any allowance, in the order granted. */
const allowedSigils = (state: Pick<GameState, 'hive'>): SigilKind[] =>
  (Object.keys(state.hive.allowance.sigils) as SigilKind[]).filter((k) => sigilAllowance(state.hive, k) > 0);

/** Starts a drag on a press, letting a touch's capture go so the release lands where the finger is. */
const dragOn = (start: () => void) => (e: { pointerId: number; currentTarget: unknown }) => {
  releaseCapture(e);
  start();
};

/** A share from 0 to 1 as the ring's dash, `60 100`: a tenth of a percent at most, never past full. */
const dash = (share: number): string => `${Math.round(Math.min(1, Math.max(0, share)) * 1000) / 10} 100`;

/**
 * A radial ring of a planet's progress to its next level: a faint track, its share a gold arc from the top, clockwise.
 * A rectified planet wears a second, thin ring outside it until the swarm (spec 14).
 */
function Ring({ share, rectified }: { share: number; rectified: boolean }) {
  return (
    <svg class="ring" viewBox="0 0 36 36" aria-hidden="true">
      {rectified && <circle class="rectified" cx="18" cy="18" r="17.4" />}
      <circle class="track" cx="18" cy="18" r="15.5" />
      <circle class="fill" cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray={dash(share)} transform="rotate(-90 18 18)" />
    </svg>
  );
}

/** How many of a planet's five Dignity pips are filled: one per doubling of its hours this hive (1, 3, 7, 15, 31 h), none at none. */
export const dignityPips = (hours: number): number => (hours > 0 ? Math.min(5, Math.max(1, Math.ceil(Math.log2(1 + hours) - 1e-9))) : 0);

/**
 * A planet's Dignity (spec 14): five small lozenges under its count, filled as `dignityPips`. Its factor is in the planet's name.
 * The planet whose habit is being worked (spec 15) gets a sixth, larger lozenge filled gold before them.
 */
function Pips({ hours, practice }: { hours: number; practice: boolean }) {
  const on = dignityPips(hours);
  return (
    <span class="pips" aria-hidden="true">
      {practice && <b class="practice" />}
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} class={i < on ? 'on' : undefined} />
      ))}
    </span>
  );
}

/**
 * The habit being worked (spec 15): the session's in focus; otherwise the
 * plan's, which in a breather is the session that banked it. None without one.
 */
const workedHabit = (state: GameState): Habit | undefined =>
  state.session.mode === 'focus' ? habitById(state, state.session.habit) : activeHabit(state, state.plan.habit);

/**
 * The planet row (spec 10): beneath the ledger in every mode, the seven
 * planets ☽ ☿ ♀ ☉ ♂ ♃ ♄, then the sigils set apart (spec 13). An unsealed planet is its glyph in
 * a ring of its level progress, `left/allowance` beneath it: its shared
 * allowance unplaced, of all of it; beneath that, but for ☉, its Dignity
 * as five pips, and a second ring outside while it is rectified (spec 14);
 * a sealed planet is its dim glyph alone. Any click on a planet shows it in
 * the Inspector. In tending a click picks up a planet's one variety, or
 * expands a planet with several to its varieties, laid over the row beside
 * it so no other planet moves, each picked up on a click; a press drags from either. With nothing left a planet is muted but
 * keeps its place. A glyph from the hive dropped on the row goes back.
 * In focus and a breather its placing controls are drawn disabled (spec 11).
 * In every mode the Hour's planet is ringed at its level, and the habit's
 * planet gets a lozenge by its Dignity (spec 15); their names say so.
 */
export function PlanetRow({ state, tending, picked, expanded, onPlanet, onPick, onDragStart, onPickSigil, onDragSigil, returning, onReturn }: PlanetRowProps) {
  const unsealed = unsealedPlanets(state);
  const sigils = allowedSigils(state);
  const hour = hourPlanet(state);
  const habit = workedHabit(state);
  return (
    <ul class={`planet-row${returning ? ' returning' : ''}`} aria-label="Planets" data-return={returning} onPointerUp={onReturn}>
        {ROW_ORDER.map((planet) => {
          const glyph = PLANET_SYMBOL[planet];
          if (!unsealed.includes(planet)) {
            return (
              <li key={planet}>
                <button type="button" class="sealed" data-planet={planet} aria-label={`${glyph} ${planet} · sealed`} onClick={() => onPlanet(planet)}>
                  {glyph}
                </button>
              </li>
            );
          }
          const left = remaining(state, planet);
          const varieties = availableVarieties(state, planet);
          const several = varieties[1] !== undefined;
          const open = tending && several && expanded === planet;
          // The planet itself is pressed when its one variety is picked up.
          const pressed = !several && varieties[0] !== undefined && varieties[0] === picked;
          const rectified = planetRectified(state.hive, planet);
          // ☉ has no Dignity (spec 14); a planet with some reads its factor in its name.
          const dignity = planet === 'Sun' ? null : planetDignity(state, planet);
          // The Hour and the habit's planet are marked in every mode (spec 15).
          const isHour = planet === hour;
          const practice = habit?.planet === planet ? habit : undefined;
          const cls = ['planet', pressed && 'picked', left <= 0 && 'spent', rectified && 'rectified', isHour && 'hour'].filter(Boolean).join(' ');
          return (
            <li key={planet} class={open ? 'expanded' : undefined}>
              <button
                type="button"
                class={cls}
                data-planet={planet}
                aria-label={`${glyph} ${planet} · ${left} left${dignity && dignity.hours > 0 ? ` · Dignity ${multiplierReadout(dignity.factor)}` : ''}${rectified ? ` · rectified ×${TUNING.rectified.planet}` : ''}${practice ? ` · ${practice.name}` : ''}${isHour ? ` · Hour ${glyph}` : ''}`}
                aria-pressed={several ? undefined : pressed}
                aria-expanded={several ? open : undefined}
                // Outside tending it places nothing (spec 11): drawn disabled, a click still shows it in the Inspector.
                aria-disabled={tending ? undefined : true}
                onClick={() => onPlanet(planet)}
                onPointerDown={dragOn(() => {
                  // From a planet with several varieties, the one picked up if it is this planet's, else its first.
                  const variety = varieties.find((v) => v === picked) ?? varieties[0];
                  if (variety) onDragStart(variety);
                })}
              >
                <span class="glyph">
                  <Ring share={levelProgress(state, planet).share} rectified={rectified} />
                  <span>{glyph}</span>
                </span>
                <span class="left">{`${left}/${planetAllowance(state, planet)}`}</span>
                {/* ☉'s place holds the pips' height empty, so every planet stands level. */}
                {dignity ? <Pips hours={dignity.hours} practice={!!practice} /> : <span class="pips none" aria-hidden="true" />}
              </button>
              {/* Laid over the row beside the planet, so no other planet moves along (spec 10). */}
              {open && (
                <span class="varieties">
                  {varieties.map((variety) => (
                    <button
                      key={variety}
                      type="button"
                      class={['variety', variety === picked && 'picked', left <= 0 && 'spent'].filter(Boolean).join(' ')}
                      aria-pressed={variety === picked}
                      onClick={() => onPick(variety)}
                      onPointerDown={dragOn(() => onDragStart(variety))}
                    >
                      {`${glyph} ${variety}`}
                    </button>
                  ))}
                </span>
              )}
            </li>
          );
        })}
        {/* The sigils at the row's end, set apart by a rule and their label (spec 13); no menu until a second kind exists. */}
        {sigils.length > 0 && (
          <li class="sigils" role="group" aria-labelledby="sigils-label">
            <span class="label" id="sigils-label">
              Sigils
            </span>
            {sigils.map((sigil) => {
              const left = remainingSigils(state, sigil);
              const cls = ['sigil', sigil === picked && 'picked', left <= 0 && 'spent'].filter(Boolean).join(' ');
              return (
                <button key={sigil} type="button" class={cls} aria-pressed={sigil === picked} aria-disabled={tending ? undefined : true} onClick={() => onPickSigil(sigil)} onPointerDown={dragOn(() => onDragSigil(sigil))}>
                  {`◇ ${sigil} · ${left} left`}
                </button>
              );
            })}
          </li>
        )}
    </ul>
  );
}
