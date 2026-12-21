/**
 * The spheres' virtues (spec 06, The spheres' virtues; ADRs 0030, 0031): a
 * shell's first defeat redeems the sphere she is averse to, which grants its
 * virtue at rank 1; time on the sphere's planet deepens it a rank at its
 * levels 3, 6, 9 and every third after. Regnum's ranks come with all credited
 * focus instead, and Claritas's with the time on ☉'s own habit. A rank is
 * read from the defeats and planet time, never stored, so nothing takes it
 * away. Built from Regnum to Largitas (#448); Constantia and Sapientia wait
 * for the supernal shells. Pure.
 */
import { habitById } from './habit-lookups';
import { habitLevel, habitThreshold, levelOf } from './levels';
import { PLANET_SYMBOL, PLANETS, type Planet } from './planets';
import { shellById, type NamedShellId, type ShellId } from './shells';
import { TUNING } from './tuning';
import { pathOpen } from './paths';
import type { GameState } from './state';

/** A sphere's virtue built so far. */
export type VirtueId = 'regnum' | 'somnium' | 'silentium' | 'ubertas' | 'claritas' | 'fortitudo' | 'largitas';

/** One virtue: its name, its sphere, the shell whose first defeat grants it, and the planet whose level deepens it (Regnum none: all credited focus). */
interface VirtueRow {
  readonly id: VirtueId;
  readonly name: string;
  readonly sphere: string;
  readonly shell: NamedShellId;
  readonly planet: Planet | null;
}

/** The virtues built, up the Tree from Malkuth. */
export const VIRTUES: readonly VirtueRow[] = [
  { id: 'regnum', name: 'Regnum', sphere: 'Malkuth', shell: 'lilith', planet: null },
  { id: 'somnium', name: 'Somnium', sphere: 'Yesod', shell: 'gamaliel', planet: 'Moon' },
  { id: 'silentium', name: 'Silentium', sphere: 'Hod', shell: 'samael', planet: 'Mercury' },
  { id: 'ubertas', name: 'Ubertas', sphere: 'Netzach', shell: 'aarab-zaraq', planet: 'Venus' },
  { id: 'claritas', name: 'Claritas', sphere: 'Tiphareth', shell: 'thagirion', planet: 'Sun' },
  { id: 'fortitudo', name: 'Fortitudo', sphere: 'Geburah', shell: 'golachab', planet: 'Mars' },
  { id: 'largitas', name: 'Largitas', sphere: 'Chesed', shell: 'ghagsheblah', planet: 'Jupiter' },
];

/** Each virtue's rank: 0 while its sphere is not redeemed. */
export type Virtues = Readonly<Record<VirtueId, number>>;

/** No virtue held. */
export const NO_VIRTUES: Virtues = { regnum: 0, somnium: 0, silentium: 0, ubertas: 0, claritas: 0, fortitudo: 0, largitas: 0 };

/** What a virtue is read from: the defeats, planet time, and for Claritas the history and the habits. */
export type Virtuous = Pick<GameState, 'planetTime'> & { readonly ladder: Pick<GameState['ladder'], 'defeats'> } & Partial<Pick<GameState, 'history' | 'habits'>>;

const rowOf = (id: VirtueId): VirtueRow => VIRTUES.find((v) => v.id === id)!;

/** Whether `shell` has fallen once: her first defeat redeems her sphere (ADR 0021). */
const redeemed = (state: Virtuous, shell: ShellId): boolean => state.ladder.defeats.some((d) => d.shell === shell);

/** The credited seconds on the habit attuned to ☉ (spec 06: Claritas reads them, where ☉'s level reads all focus): every session the history keeps on a habit whose planet was ☉ as it ended. */
export function sunHabitSeconds(state: Partial<Pick<GameState, 'history' | 'habits'>>): number {
  let seconds = 0;
  for (const e of state.history ?? []) if (e.kind === 'session' && e.habit !== null && (e.planet ?? habitById({ habits: state.habits ?? [] }, e.habit)?.planet) === 'Sun') seconds += e.credited;
  return seconds;
}

/** Regnum's `n`th milestone of all credited hours (`n` ≥ 1): `virtues.regnum`, then each double the last. */
export const regnumMilestone = (n: number): number => {
  const table = TUNING.virtues.regnum;
  return n <= table.length ? table[n - 1]! : table.at(-1)! * 2 ** (n - table.length);
};

/** Regnum's milestones reached at `hours` of all credited focus. */
const milestonesAt = (hours: number): number => {
  let n = 0;
  while (hours >= regnumMilestone(n + 1)) n++;
  return n;
};

/** The level a planet's virtue deepens by: its planet's, but Claritas's, which is the level of the hours on ☉'s own habit, on the other planets' table. */
const deepening = (state: Virtuous, row: VirtueRow): number => (row.id === 'claritas' ? habitLevel(sunHabitSeconds(state)) : levelOf(state, row.planet!));

/** `id`'s rank: 0 until its shell first falls; Regnum's one for each milestone reached, at least 1; else 1, one more each `virtues.every` levels, Somnium's at most `virtues.top`. */
export function virtueRank(state: Virtuous, id: VirtueId): number {
  const row = rowOf(id);
  if (!redeemed(state, row.shell)) return 0;
  if (row.planet === null) return Math.max(1, milestonesAt((state.planetTime.Sun ?? 0) / 3600));
  const rank = 1 + Math.floor(deepening(state, row) / TUNING.virtues.every);
  return id === 'somnium' ? Math.min(TUNING.virtues.top, rank) : rank;
}

/** Every virtue's rank now: read once for `play` and the readouts alike. */
export const virtuesOf = (state: Virtuous): Virtues => Object.fromEntries(VIRTUES.map((v) => [v.id, virtueRank(state, v.id)])) as unknown as Virtues;

/** The steps Silentium takes off her alarm at `rank`. */
export const silenceAt = (rank: number): number => TUNING.virtues.silentium * rank;

/** What the next rank needs, as the Tree writes it (`50h`, `♂ 6`, `12h on ☉'s habit`), or null at Somnium's top. */
function nextAt(state: Virtuous, row: VirtueRow, rank: number): string | null {
  if (row.planet === null) return `${regnumMilestone(rank + 1)}h`;
  if (row.id === 'somnium' && rank >= TUNING.virtues.top) return null;
  const level = (Math.floor(deepening(state, row) / TUNING.virtues.every) + 1) * TUNING.virtues.every;
  return row.id === 'claritas' ? `${habitThreshold(level)}h on ☉'s habit` : `${PLANET_SYMBOL[row.planet]} ${level}`;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** What `id` does at `rank`, every number shown. */
function doesAt(id: VirtueId, rank: number): string {
  switch (id) {
    case 'regnum':
      return plural(rank, 'starting cell', 'starting cells');
    case 'somnium':
      return `${plural(rank, 'blessing', 'blessings')} picked stronger in a breather`;
    case 'silentium':
      return `her alarm ${silenceAt(rank)} steps lower`;
    case 'ubertas':
      return `every comb starts at level ${rank}`;
    case 'claritas':
      return `no warmth lost across ${plural(rank, 'cell', 'cells')} from the Heart`;
    case 'fortitudo':
      return `${TUNING.castes.perEdge + rank} soldiers an edge`;
    case 'largitas':
      return `${plural(rank, 'bee', 'bees')} hatched on each cell taken`;
  }
}

/** One virtue as the Tree reads it on its sphere: its name and sphere, the shell that grants it, its rank (0 before), what it does now and what the next rank needs. */
export interface VirtueReadout {
  readonly virtue: VirtueId;
  readonly name: string;
  readonly sphere: string;
  readonly shell: string;
  readonly rank: number;
  readonly does: string | null;
  readonly next: string | null;
}

/** `id` as the Tree reads it. */
export function virtueReadout(state: Virtuous, id: VirtueId): VirtueReadout {
  const row = rowOf(id);
  const rank = virtueRank(state, id);
  const shell = shellById(row.shell).name;
  if (rank === 0) return { virtue: id, name: row.name, sphere: row.sphere, shell, rank, does: null, next: null };
  return { virtue: id, name: row.name, sphere: row.sphere, shell, rank, does: doesAt(id, rank), next: nextAt(state, row, rank) };
}

/** The virtue the shell `shell` grants on her first defeat, or null: Propylaia, Choronzon and the shells whose virtues are not built grant none here. */
export const virtueOfShell = (shell: ShellId): VirtueId | null => VIRTUES.find((v) => v.shell === shell)?.id ?? null;

/** A virtue's line on the Tree: `Malkuth · Regnum · 2 starting cells · the next at 50h`; before, `Yesod · Somnium · opens when Gamaliel falls`. */
export const virtueLine = (r: VirtueReadout): string =>
  [r.sphere, r.name, ...(r.rank === 0 ? [`opens when ${r.shell} falls`] : [r.does!, ...(r.next === null ? [] : [`the next at ${r.next}`])])].join(' · ');

/** What Somnium is read from: the session, the picks, the defeats and ☽'s time. Any part absent reads as none picked. */
export type Dreamer = Partial<Pick<GameState, 'session' | 'somnium' | 'planetTime'>> & { readonly ladder?: Pick<GameState['ladder'], 'defeats'> };

/** The blessings Somnium's picks strengthen: the first of them its rank allows, whatever the session. */
export function picked(state: Dreamer): readonly Planet[] {
  if (state.ladder === undefined || state.planetTime === undefined || !state.somnium?.length) return [];
  const rank = virtueRank({ planetTime: state.planetTime, ladder: state.ladder }, 'somnium');
  return state.somnium.slice(0, rank);
}

/** Whether the session running is the attempt's first (Tav, spec 06, The paths' virtues): a focus session begun as the attempt began, on its step 0, or on the shell it swarmed to since. */
const firstSession = (state: Dreamer): boolean => state.session?.mode === 'focus' && state.session.from?.played === 0;

/** The planets whose blessing, and talismans, act by Somnium's factor now: those picked, during a breather, and with Tav open through the attempt's first session too. */
export const dreaming = (state: Dreamer): readonly Planet[] =>
  state.session?.mode === 'breather' || (firstSession(state) && state.ladder !== undefined && pathOpen({ ladder: state.ladder }, 'tav')) ? picked(state) : [];

/** Whether `planet`'s blessing may be picked for Somnium (`picked` true) or set aside: Somnium held, and a pick within its rank, or a planet picked to set aside. */
export function mayPickBlessing(state: GameState, planet: Planet, pick: boolean): boolean {
  if (!PLANETS.includes(planet)) return false;
  const rank = virtueRank(state, 'somnium');
  const has = state.somnium.includes(planet);
  return pick ? rank > 0 && !has && state.somnium.length < rank : has;
}

/** `state` with `planet`'s blessing picked for Somnium, last, or set aside: it holds until changed. */
export const pickBlessing = (state: GameState, planet: Planet, pick: boolean): GameState => ({
  ...state,
  somnium: pick ? [...state.somnium, planet] : state.somnium.filter((p) => p !== planet),
});
