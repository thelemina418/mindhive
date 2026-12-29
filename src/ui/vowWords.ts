/** The vow in words (#623), for Plan and the Grimoire. */
import { shellById, TUNING, type VowReadout, type VowRule } from '../engine/engine';

/** What each level adds, in words; `quiet` on a shell that sends no surges until a vow makes it. */
export function vowRule(rule: VowRule, quiet = false): string {
  const { demons, unrest, recovery } = TUNING.vows;
  switch (rule) {
    case 'demons':
      return `${demons} more demons`;
    case 'unrest':
      return quiet ? `Sends surges, unrest +${unrest}` : `Unrest starts ${unrest} higher`;
    case 'recovery':
      return `Its ground recovers ×${recovery}`;
    case 'awake':
      return `${demons} more, none asleep`;
    case 'bare':
      return 'Ground taken has no wax';
    case 'returns':
      return 'Fallen demons come back';
  }
}

/** The line under the vow's level: what the shell holds as under it, or why there is none to take. */
export function vowLine(r: VowReadout): string {
  if (!r.beaten) return `${r.name} is not banished yet. A vow is for a hollow already freed.`;
  if (r.next === 0) return `Every level is kept on ${r.name}`;
  const { as } = r.steps[r.next - 1]!;
  return as === null ? `${r.name} holds as a hollow not met yet` : `${r.name} holds as ${shellById(as).name}`;
}
