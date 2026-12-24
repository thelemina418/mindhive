/**
 * The Tree (spec 06, The Tree; Between shells; ADR 0027): a page of tending,
 * open in any tending, where the next attempt is planned. The royal jelly
 * leads it; then the shells drawn as the Tree of Life with a readout under it
 * (`ShellTree`, #327), where the next shell is scouted, and the Swarm row
 * under that (`Swarm`, #471); then its groups, each
 * under a rule and a caption, a row its name and number over its effect with
 * its one control at the right (#371): the vows for the next attempt (once
 * shown), each at a level its control chooses, the Queen powers, the kit, the habits to re-attune at the swarm
 * (ADR 0028), and the achievements held, read-only, once any is held. Every
 * number is a pure engine readout, and every control asks `permits`, so it
 * is drawn disabled where the engine would refuse it. No control acts on
 * more than one row.
 */
import { achievementReadout, activeHabits, attuningTo, kitKinds, kitReadout, mayReattune, permits, PLANET_SYMBOL, PLANETS, queenReadout, roman, showsVows, vowReadout, waitsFor, type Action, type BuildingKind, type GameState, type Intent, type Planet, type PowerReadout, type VowReadout } from '../engine/engine';
import { D, fmt, perSecond } from '../engine/num';
import { sender } from './send';
import { ShellTree } from './ShellTree';
import { Jelly, Swarm } from './Swarm';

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
 * A vow's readout (spec 06, Vows in levels): `Adamant · II · bounty ×2.25 ·
 * shell recovery ×2.25 · III opens when fulfilled at II`, level I's bounty
 * and hardship before one is taken (`not taken`); `bound now` while the
 * attempt now is bound to it at that level, `bound now at I` at another.
 */
export const vowLine = (r: VowReadout): { readonly number: string; readonly effect: string } => {
  const bound = r.bound === 0 ? [] : [r.bound === r.level ? 'bound now' : `bound now at ${roman(r.bound)}`];
  return { number: r.level === 0 ? 'not taken' : roman(r.level), effect: [`bounty ×${r.bountyFactor}`, r.effect, ...(r.next ? [r.next] : []), ...bound].join(' · ') };
};

/** A power's measure: a rate a minute as `perSecond` writes it (`0.7`), else whole (`600`). */
const measure = (r: PowerReadout, n: number): string => (r.unit === '/h' ? perSecond(n).replace(/\/s$/, '') : fmt(D(Math.floor(n))));

/** A Queen power's row: `Fecund · 2 · starting brood ×1.5 · 900 → 1350 · from the next attempt`, its button the next level's price (`20 jelly`), or `Held` once every level is. */
export const powerRow = (r: PowerReadout): TreeRow => ({
  key: r.power,
  name: r.name,
  number: String(r.level),
  effect: `${r.effect} · ${measure(r, r.before)} → ${measure(r, r.after)}${r.unit}${r.when ? ` · ${r.when}` : ''}`,
  button: r.price === null ? { label: 'Held', name: `${r.name}, held` } : { label: `${fmt(D(r.price))} jelly`, name: `${r.name}, next level, ${fmt(D(r.price))} jelly` },
  intent: { type: 'buyPower', power: r.power },
});

/** The page's groups of rows under the Tree and its vows, in order. */
export const GROUPS: readonly TreeGroup[] = [{ name: 'Queen powers', rows: (s) => queenReadout(s).map(powerRow) }];

export interface TreeProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function TreePage({ state: s, dispatch, now }: TreeProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="tree-page" aria-label="Tree">
      {/* What the page spends, over it. */}
      <p class="swarm-row tree-jelly">
        <Jelly state={s} />
      </p>
      <section class="tree-group" aria-label="Shells">
        <h2 class="label">Shells</h2>
        <ShellTree state={s} send={send} />
        {/* Where the scouted shell is read, the swarm that goes there (#471). */}
        <Swarm state={s} dispatch={dispatch} now={now} onTree />
      </section>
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
      <Kit state={s} send={send} />
      <Habits state={s} send={send} />
      <AchievementsHeld state={s} />
    </section>
  );
}

/**
 * The vows for the next attempt (spec 06, Vows in levels), once shown
 * (`showsVows`): each vow's line with its level chosen at the right, from
 * `not taken` and each level it has opened. Choosing a level takes it at
 * that level (`takeVow`); `not taken` sets it aside.
 */
function VowsTaken({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  if (!showsVows(s)) return null;
  return (
    <section class="tree-group" aria-label="Vows">
      <h2 class="label">Vows</h2>
      <ul>
        {vowReadout(s).map((r) => {
          const { number, effect } = vowLine(r);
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
                disabled={waitsFor(s, 'takeVow') !== null}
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

/**
 * The kit (spec 06, The kit): its propolis of what an attempt starts with
 * (`Kit · 2 of 3`), each kind in order with `Take out` (a kind that would
 * not land on the next shell says so), then one `Add` button per kind a kit
 * may hold. Each control sends the whole kit (`setKit`).
 */
function Kit({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const kit = kitReadout(s);
  const set = (kinds: readonly BuildingKind[]): Intent => ({ type: 'setKit', kinds });
  return (
    <section class="tree-group" aria-label="Kit">
      <h2 class="label">Kit</h2>
      <p class="readout tree-kit">{`${kit.propolis} propolis · stands beside the Heart on arrival`}</p>
      <ul>
        {kit.kinds.map(({ kind, lands }, i) => {
          const intent = set(s.kit.filter((_, j) => j !== i));
          return (
            <li key={`${kind}-${i}`} class="tree-row">
              <span class="readout">
                <span class="name">{kind}</span>
                <span class="dot"> · </span>
                <span class="effect">{lands ? `${i + 1} in the kit` : 'not on the next shell'}</span>
              </span>
              <button type="button" aria-label={`Take ${kind} out of the kit`} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
                Take out
              </button>
            </li>
          );
        })}
      </ul>
      <p class="tree-add">
        {kitKinds(s).map((kind) => {
          const intent = set([...s.kit, kind]);
          return (
            <button key={kind} type="button" aria-label={`Add ${kind} to the kit`} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
              {`+ ${kind}`}
            </button>
          );
        })}
      </p>
    </section>
  );
}

/**
 * The habits to re-attune (ADR 0028): each active habit with its planet to
 * change, offering its own planet and those holding no other habit and
 * awaited by none, in Tree order. A change waits for the swarm, and says so
 * (`moves to ♂ Mars at the swarm`); its own planet sets it aside. Planet
 * time stays where it is.
 */
function Habits({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const habits = activeHabits(s);
  if (habits.length === 0) return null;
  return (
    <section class="tree-group" aria-label="Habits">
      <h2 class="label">Habits</h2>
      <ul>
        {habits.map((h) => {
          const waiting = attuningTo(s, h.id);
          const planets = PLANETS.filter((p) => p === h.planet || p === waiting || mayReattune(s, h.id, p));
          return (
            <li key={h.id} class="tree-row">
              <span class="readout">
                <span class="name">{h.name}</span>
                <span class="dot"> · </span>
                <span class="effect">{waiting ? `moves to ${PLANET_SYMBOL[waiting]} ${waiting} at the swarm` : `${PLANET_SYMBOL[h.planet]} ${h.planet}`}</span>
              </span>
              <select
                aria-label={`${h.name} planet`}
                value={waiting ?? h.planet}
                disabled={waitsFor(s, 'reattuneHabit') !== null || planets.length <= 1}
                onChange={(e) => send({ type: 'reattuneHabit', habit: h.id, planet: (e.currentTarget as HTMLSelectElement).value as Planet })}>
                {planets.map((p) => (
                  <option key={p} value={p} selected={p === (waiting ?? h.planet)}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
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
