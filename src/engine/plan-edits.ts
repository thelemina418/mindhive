/**
 * The build plan's edits in tending (spec 04, Tending the buildings): add a
 * kind held (`kindsHeld`) to the end, remove one, move one to another
 * place. The next mark stays on the kind it pointed at; removing that kind
 * marks the one after it, cycling; an emptied plan rests at 0. Each edit is legal only when it
 * changes the plan, so `changedBuildPlan` gives null for one that would not. Pure.
 */
import { TUNING } from './tuning';
import { kindsHeld } from './buildings';
import type { BuildingKind, BuildPlan, GameState } from './state';

/** One edit of the build plan, as its action carries it. */
export type PlanEdit =
  | { readonly type: 'addToPlan'; readonly kind: BuildingKind }
  | { readonly type: 'removeFromPlan'; readonly index: number }
  | { readonly type: 'movePlanItem'; readonly from: number; readonly to: number };

/** Whether `i` is the index of one of `plan`'s kinds. */
const isIndex = (plan: BuildPlan, i: number): boolean => Number.isInteger(i) && i >= 0 && i < plan.kinds.length;

/** `plan` with the edit made, or null when it is not one that can be made. */
function edited(state: GameState, edit: PlanEdit): BuildPlan | null {
  const plan = state.buildPlan;
  const { kinds, next } = plan;
  switch (edit.type) {
    case 'addToPlan':
      if (!kindsHeld(state).includes(edit.kind) || kinds.length >= TUNING.plan.length) return null;
      return { kinds: [...kinds, edit.kind], next };
    case 'removeFromPlan': {
      if (!isIndex(plan, edit.index)) return null;
      const left = kinds.filter((_, i) => i !== edit.index);
      // A kind before the mark shifts it back; the marked kind gives the mark to the one after it, cycling.
      const at = edit.index < next ? next - 1 : next;
      return { kinds: left, next: left.length === 0 ? 0 : at % left.length };
    }
    case 'movePlanItem': {
      const { from, to } = edit;
      if (!isIndex(plan, from) || !isIndex(plan, to) || from === to) return null;
      const moved = kinds.filter((_, i) => i !== from);
      moved.splice(to, 0, kinds[from]!);
      // The marked kind keeps the mark: where it lands once `from` is taken out and put back at `to`.
      const out = next > from ? next - 1 : next;
      return { kinds: moved, next: next === from ? to : out >= to ? out + 1 : out };
    }
  }
}

/** The plan `edit` would leave, or null when it is refused or would change nothing. */
export function changedBuildPlan(state: GameState, edit: PlanEdit): BuildPlan | null {
  const plan = edited(state, edit);
  const same = plan !== null && plan.next === state.buildPlan.next && plan.kinds.length === state.buildPlan.kinds.length && plan.kinds.every((k, i) => k === state.buildPlan.kinds[i]);
  return same ? null : plan;
}

/** `state` with the plan edited; the very same state for an edit that changes nothing. */
export function editPlan(state: GameState, edit: PlanEdit): GameState {
  const buildPlan = changedBuildPlan(state, edit);
  return buildPlan === null ? state : { ...state, buildPlan };
}
