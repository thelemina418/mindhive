/**
 * The Tree (spec 06, The Tree; Between shells; ADR 0027): a view of the hive
 * screen in the map's place, the panel kept beside it (#504), where the next
 * attempt is planned. At its left the shells as one figure (`ShellTree`,
 * #557) with the one chosen read under it, where the next is marked. At its
 * right, each under a caption: who leads (`HeroPick`); the Queen powers (ADR 0028), a table read across, each power's building,
 * what it multiplies now and next, what the hive makes with each, and its
 * price; the vows for the next attempt (once a shell has fallen), each at a
 * level its control chooses; and the achievements held, read-only, once any
 * is. At its foot, always in view, what all of it comes to: the next hive,
 * auto-swarm, and `Swarm`, the page's main action (`Swarm`, #577, #579).
 * Every number is a pure engine readout, and every control asks
 * `permits`, so it is drawn disabled where the engine would refuse it. No
 * control acts on more than one row.
 */
import { achievementReadout, boundWords, permits, queenReadout, roman, showsVows, vowReadout, waitsFor, type Action, type GameState, type HeroId, type Intent, type PowerReadout, type VowReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { KindMark } from './buildArt';
import { figures } from './figures';
import { HeroPick } from './HeroPick';
import { sender } from './send';
import { ShellTree } from './ShellTree';
import { Swarm } from './Swarm';
import { capitalise } from './words';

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

export interface TreeProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Opens the Heroes' page. */
  onHero?: ((hero: HeroId) => void) | undefined;
  /** The hive has swarmed, by hand. */
  onSwarmed?: (() => void) | undefined;
}

export function TreePage({ state: s, dispatch, now, onHero, onSwarmed }: TreeProps) {
  const send = sender(s, dispatch, now);
  return (
    <>
      <section class="tree-page" aria-label="Tree">
        <div class="tree-sheet">
          <section class="tree-group" aria-label="Shells">
            <ShellTree state={s} send={send} />
          </section>
          <div class="tree-rest">
            <HeroPick state={s} send={send} onHero={onHero} />
            <QueenPowers state={s} send={send} />
            <VowsTaken state={s} send={send} />
            <AchievementsHeld state={s} />
          </div>
        </div>
      </section>
      <Swarm state={s} dispatch={dispatch} now={now} onSwarmed={onSwarmed} />
    </>
  );
}

/** The Queen powers, each named for its building: `Nursery · hatching ×1 → ×3 · now 10.8/h → 32.4`, and the next level's price. */
function QueenPowers({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  return (
    <section class="tree-group" aria-label="Queen powers">
      <div class="tree-head">
        <h2 class="label">Queen powers</h2>
        <span>{fmt(s.jelly)} royal jelly</span>
      </div>
      <ul>
        {queenReadout(s).map((r) => {
          const intent: Intent = { type: 'buyPower', power: r.planet };
          const price = `${fmt(D(r.price))} jelly`;
          return (
            <li key={r.planet} class="tree-row power" data-held={r.level > 0 || undefined}>
              <span class="mark">
                <KindMark kind={r.kind} />
              </span>
              <span class="readout">
                <span class="name">{capitalise(r.kind)}</span>
                <span class="dot"> · </span>
                <span class="lever-word">{r.word}</span>{' '}
                <span class="value">
                  ×{fmt(D(r.gives))} <i>→ ×{fmt(D(r.next))}</i>
                </span>
                <span class="dot"> · </span>
                <span class="effect">{powerNow(r)}</span>
              </span>
              <button type="button" aria-label={`${capitalise(r.kind)}, next level, ${price}`} disabled={permits(s, intent) !== true} onClick={() => send(intent)}>
                {price}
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
