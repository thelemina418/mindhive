/**
 * The Tree (spec 06, The Tree; Between shells; ADR 0027): a view of the hive
 * screen in the map's place, the panel kept beside it (#504), where the next
 * attempt is planned. The shells drawn as the Tree of Life with a readout under it
 * (`ShellTree`, #327), where the next shell is marked, and the Swarm row
 * under that (`Swarm`, #471); then its groups, the Heroes first, each
 * under a rule and a caption, a row its name and number over its effect with
 * its one control at the right (#371): the vows for the next attempt (once
 * a shell has fallen), each at a level its control chooses, the Queen powers
 * (ADR 0028), and the achievements held, read-only, once any is held. Every
 * number is a pure engine readout, and every control asks `permits`, so it
 * is drawn disabled where the engine would refuse it. No control acts on
 * more than one row.
 */
import { achievementReadout, boundWords, HERO_IDS, heroesWon, permits, queenReadout, roman, showsHeroes, showsVows, vowReadout, waitsFor, type Action, type GameState, type HeroId, type Intent, type PowerReadout, type VowReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { figures } from './figures';
import { Emblem } from './heroArt';
import { HERO_ITEMS, HERO_NAMES, PASSIVE_LINES, standing } from './heroWords';
import { sender } from './send';
import { ShellTree } from './ShellTree';
import { Swarm } from './Swarm';
import { capitalise } from './words';

/** One row: its readout's three parts and its one button, which sends `intent`. */
export interface TreeRow {
  readonly key: string;
  readonly name: string;
  readonly number: string;
  readonly effect: string;
  /** The button's words and its accessible name. */
  readonly button: { readonly label: string; readonly name: string };
  readonly intent: Intent;
}

/** One group of the page: its name and its rows, read from the state. */
export interface TreeGroup {
  readonly name: string;
  readonly rows: (state: GameState) => readonly TreeRow[];
}

/**
 * A vow's readout (spec 09, What lasts) on the shell marked: `Adamant · II ·
 * pays 30 jelly · shell recovery ×1.96 · III opens when fulfilled at II`,
 * level I's pay and hardship before one is taken (`not taken`). A level
 * fulfilled on the shell pays nothing more and says so; a vow that is no hardship
 * on the shell says why instead. While the attempt now is bound to it, `bound now at
 * I` stands where `not taken` would, and after a level taken for the next.
 */
export const vowLine = (r: VowReadout, shell: string): { readonly number: string; readonly effect: string } => {
  const now = r.bound === 0 ? null : `bound now at ${roman(r.bound)}`;
  const bound = now !== null && r.level > 0 ? [now] : [];
  if (!r.acts) return { number: 'not on it', effect: [`${shell} sends no surges`, ...(now ? [now] : [])].join(' · ') };
  const pays = r.pays === 0 ? `fulfilled on ${shell}, pays nothing more` : `pays ${r.pays} jelly`;
  return { number: r.level === 0 ? (now ?? 'not taken') : roman(r.level), effect: [pays, r.effect, ...(r.next ? [r.next] : []), ...bound].join(' · ') };
};

/** What the next level does to the hive now: `honey 1.6/s → 4.8`, or that no bee of it is at work, or no building raised for it. */
function powerNow(r: PowerReadout): string {
  if (!r.raised) return `waits for the ${capitalise(r.kind)}`;
  if (r.after === 0) return 'none at work now';
  const [now, next] = figures(r.before, r.after);
  return `now ${now}/${r.unit} → ${next}`;
}

/** A Queen power's row, named for its building: `Nursery · hatching ×1 → ×3 · now 10.8/h → 32.4`, its button the next level's price (`5 jelly`). */
export const powerRow = (r: PowerReadout): TreeRow => ({
  key: r.planet,
  name: capitalise(r.kind),
  number: `${r.word} ×${fmt(D(r.gives))} → ×${fmt(D(r.next))}`,
  effect: powerNow(r),
  button: { label: `${fmt(D(r.price))} jelly`, name: `${capitalise(r.kind)}, next level, ${fmt(D(r.price))} jelly` },
  intent: { type: 'buyPower', power: r.planet },
});

/** The page's groups of rows under the Tree and its vows, in order. */
export const GROUPS: readonly TreeGroup[] = [{ name: 'Queen powers', rows: (s) => queenReadout(s).map(powerRow) }];

export interface TreeProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Opens the page of the Heroes on one (`HeroSheet.tsx`). */
  onHero?: ((hero: HeroId) => void) | undefined;
}

export function TreePage({ state: s, dispatch, now, onHero }: TreeProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="tree-page" aria-label="Tree">
      <section class="tree-group" aria-label="Shells">
        <h2 class="label">Shells</h2>
        <ShellTree state={s} send={send} />
        {/* Where the marked shell is read, the swarm that goes there (#471). */}
        <Swarm state={s} dispatch={dispatch} now={now} onTree />
      </section>
      <HeroesKept state={s} onHero={onHero} />
      <VowsTaken state={s} send={send} />
      {GROUPS.map((group) => {
        const rows = group.rows(s);
        return rows.length === 0 ? null : (
          <section key={group.name} class="tree-group" aria-label={group.name}>
            <h2 class="label">{group.name}</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.key} class="tree-row">
                  <span class="readout">
                    <span class="name">{row.name}</span>
                    <span class="dot"> · </span>
                    <span class="value">{row.number}</span>
                    <span class="dot"> · </span>
                    <span class="effect">{row.effect}</span>
                  </span>
                  <button type="button" aria-label={row.button.name} disabled={permits(s, row.intent) !== true} onClick={() => send(row.intent)}>
                    {row.button.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <AchievementsHeld state={s} />
    </section>
  );
}

/** The Heroes (spec 09, Heroes; #538), once met: each by its emblem, how it stands and what it always gives, its button opening its page, where it is picked, grown and set to lead. */
function HeroesKept({ state: s, onHero }: Pick<TreeProps, 'state' | 'onHero'>) {
  if (!showsHeroes(s)) return null;
  return (
    <section class="tree-group" aria-label="Heroes">
      <h2 class="label">Heroes</h2>
      <ul>
        {HERO_IDS.map((id) => {
          const won = heroesWon(s).includes(id);
          return (
            <li key={id} class="tree-row">
              <Emblem hero={id} />
              <span class="readout">
                <span class="name">{HERO_NAMES[id]}</span>
                <span class="dot"> · </span>
                <span class="value">{standing(s, id)}</span>
                <span class="dot"> · </span>
                <span class="effect">{won ? PASSIVE_LINES[id] : HERO_ITEMS[id]}</span>
              </span>
              <button type="button" aria-haspopup="dialog" aria-label={`${HERO_NAMES[id]}, its page`} onClick={() => onHero?.(id)}>
                {won ? 'Grow' : 'Read'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The vows for the next attempt (spec 09, What lasts), once shown
 * (`showsVows`): each vow's line with its level chosen at the right, from
 * `not taken` and each level it has opened. Choosing a level takes it at
 * that level (`takeVow`); `not taken` sets it aside. With no beaten shell
 * marked there is none to take, and one line says so.
 */
function VowsTaken({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  if (!showsVows(s)) return null;
  const taking = vowReadout(s);
  if (taking === null) {
    const bound = boundWords(s.vows);
    return (
      <section class="tree-group" aria-label="Vows">
        <h2 class="label">Vows</h2>
        <p class="tree-note">
          {bound === null ? '' : `Bound now · ${bound}. `}
          Taken on a shell already banished: mark one to take it again under a vow.
        </p>
      </section>
    );
  }
  return (
    <section class="tree-group" aria-label="Vows">
      <h2 class="label">Vows</h2>
      <ul>
        {taking.vows.map((r) => {
          const { number, effect } = vowLine(r, taking.shell);
          const levels = Array.from({ length: r.open }, (_, i) => i + 1);
          return (
            <li key={r.vow} class="tree-row">
              <span class="readout">
                <span class="name">{r.name}</span>
                <span class="dot"> · </span>
                <span class="value">{number}</span>
                <span class="dot"> · </span>
                <span class="effect">{effect}</span>
              </span>
              <select
                aria-label={`${r.name} level`}
                value={r.level === 0 ? '' : String(r.level)}
                disabled={waitsFor(s, 'takeVow') !== null || !r.acts}
                onChange={(e) => {
                  const level = Number((e.currentTarget as HTMLSelectElement).value);
                  send(level === 0 ? { type: 'setAsideVow', vow: r.vow } : { type: 'takeVow', vow: r.vow, level });
                }}>
                <option value="" selected={r.level === 0}>not taken</option>
                {levels.map((n) => (
                  <option key={n} value={String(n)} selected={n === r.level}>
                    {roman(n)}
                  </option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The achievements held, under the rest: `Transitus · hatching ×1.05` each, read-only. Nothing with none held. */
function AchievementsHeld({ state }: { state: GameState }) {
  const held = achievementReadout(state);
  return held.length === 0 ? null : (
    <section class="tree-group" aria-label="Achievements">
      <h2 class="label">Achievements</h2>
      <ul>
        {held.map((a) => (
          <li key={a.id} class="tree-row">
            <span class="readout">
              <span class="name">{a.name}</span>
              <span class="dot"> · </span>
              <span class="effect">{a.effect}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
