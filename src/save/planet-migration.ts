/**
 * Version 46 of the save (ADR 0037; spec 10, part 1; #531): a session is given
 * to a planet and a habit is its label. Apart from `migrations.ts` for its
 * length; the import from the game as built reads its plan and intentions the
 * same way. What doesn't fit is passed on for the shape check to reject.
 */
import { isPlanet, type GameState, type Habit, type Planet } from '../engine/engine';
import { habitsFit, isPlain, type Plain } from './shape';

type Habits = readonly Habit[];

/** A day's minutes: the most an intention holds. */
const DAY = 24 * 60;

/** Each planet's intention from its active habits', added, a day's worth at most; an archived habit's is dropped. */
export function planetIntentions(intentions: Readonly<Record<string, number>>, habits: Habits): GameState['intentions'] {
  const out: Partial<Record<Planet, number>> = {};
  for (const h of habits) {
    const own = h.archived ? undefined : intentions[h.id];
    if (own !== undefined) out[h.planet] = Math.min(DAY, (out[h.planet] ?? 0) + own);
  }
  return out;
}

/** The plan's planet, its habit's, and that habit as its label; none of either where it has no active habit. */
export function planetPlan(habit: string | null, habits: Habits): Pick<GameState['plan'], 'planet' | 'habit'> {
  const own = habits.find((h) => h.id === habit && !h.archived);
  return own ? { planet: own.planet, habit: own.id } : { planet: null, habit: null };
}

/**
 * A version 45 state at version 46. Every session ended keeps the planet it
 * was credited to, or records its habit's where a very old one kept none; one
 * running is given to its habit's planet, ☉ for none; only then do the habits
 * that waited for the swarm move. So no credited second changes planet. The
 * plan takes its habit's planet, each planet its habits' intentions, and what
 * waited for the swarm is gone. No own line is written yet.
 */
export function withPlanets(state: unknown): unknown {
  if (!isPlain(state) || !habitsFit(state.habits) || !isPlain(state.plan) || !isPlain(state.session) || !isPlain(state.intentions)) return state;
  const { attuning, heldSinceSwarm: _held, ...rest } = state;
  const before = state.habits as Habits;
  const planetOf = (habit: unknown): Planet => before.find((h) => h.id === habit)?.planet ?? 'Sun';
  const waiting: Plain = isPlain(attuning) ? attuning : {};
  const habits: Habits = before.map((h) => {
    const to = waiting[h.id];
    return !h.archived && isPlanet(to) ? { ...h, planet: to } : h;
  });
  return {
    ...rest,
    habits,
    session: { ...state.session, planet: state.session.mode === 'focus' ? planetOf(state.session.habit) : null },
    history: Array.isArray(state.history) ? state.history.map((e: unknown) => (isPlain(e) && e.kind === 'session' && e.planet === undefined ? { ...e, planet: planetOf(e.habit) } : e)) : state.history,
    plan: { ...state.plan, ...planetPlan(state.plan.habit as string | null, habits) },
    intentions: planetIntentions(state.intentions as Record<string, number>, habits),
    ownLines: {},
  };
}
