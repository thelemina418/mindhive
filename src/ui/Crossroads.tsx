/**
 * The crossroads (spec 09, Made exact: the crossroads; #648; ADR 0027): the
 * view of the hive screen where every hive is planned, in the map's place,
 * and the tending panel's too (#650). It has its own icon on the line over it,
 * left of the hives (`HiveSlots`). With a slot for a second hive, both stand
 * at its head, each pressed to plan it (`Hives`). Under them, at the left,
 * the one shell the hive is on, the next one, and the way to the Tree, a
 * sheet, where the next is marked (`TreeSheet`), with the Tree drawn small on it. At the right, each under a
 * caption, and in one column before the shell: who leads and what each
 * ability does (`HeroPick`); the vow (`Vows`, #623); and the Queen, whose
 * powers are every hive's (`Queen`, #584). At its foot, always in view, what
 * all of it comes to: the next hive and `Swarm`, the page's main action
 * (`Swarm`, #577, #579). For a hive not begun yet (#605) it is the same page,
 * with the first hive's shell and Hero taken, the shell it begins on, and
 * `Begin` for `Swarm`. Until the first swarm a plain card at its head leads to
 * the Queen, then says what the page is for (`CrossroadsCard`). A shell is marked and a vow taken in a session too;
 * the rest waits for tending. Every number is a pure engine readout, and
 * every control asks `permits`, so it is drawn disabled where the engine
 * would refuse it.
 */
import { useSignal, type Signal } from '@preact/signals';
import { fallen, planningSecond, shellById, shellOf, shellReadout, swarmsTo, toHeart, type Action, type GameState, type HeroId } from '../engine/engine';
import { About } from './About';
import { CrossroadsCard } from './Card';
import { CellEmblem } from './CellEmblem';
import { HeroPick } from './HeroPick';
import { QueenPlace } from './Queen';
import { Hives } from './SecondHive';
import { sender } from './send';
import { creatureLine, SmallTree } from './ShellTree';
import { lookOf } from './sigils';
import { Swarm } from './Swarm';
import { PowerOf, TreeSheet } from './TreeSheet';
import { Vows } from './Vows';

export interface CrossroadsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Opens the Heroes' page. */
  onHero?: ((hero: HeroId) => void) | undefined;
  /** The hive has swarmed, by hand. */
  onSwarmed?: (() => void) | undefined;
  /** Whether the hive planned is the second, not begun yet, what turns the page to it, and what turns it back (#605). */
  second?: boolean;
  onSecond?: (() => void) | undefined;
  onFirst?: (() => void) | undefined;
  /** Whether its sheets are open, the Queen's powers and the Oak: the keys open them too (`ScreenKeys.tsx`). */
  sheets?: { readonly queen: Signal<boolean>; readonly oak: Signal<boolean> } | undefined;
}

export function CrossroadsPage({ state: s, dispatch, now, onHero, onSwarmed, second = false, onSecond, onFirst, sheets }: CrossroadsProps) {
  // What is chosen is read as the hive planned would have it, and sent to the state itself.
  const p = second ? planningSecond(s) : s;
  const send = sender(s, dispatch, now);
  const own = { queen: useSignal(false), oak: useSignal(false) };
  const { queen, oak } = sheets ?? own;
  return (
    <>
      <section class="crossroads-page" aria-label="Crossroads">
        <CrossroadsCard state={s} onQueen={() => (queen.value = true)} />
        <Hives state={s} send={send} second={second} onSecond={onSecond} onFirst={onFirst} />
        <div class="crossroads-grid">
          <HeroPick state={p} send={send} onHero={onHero} second={second} />
          <Road state={p} send={send} second={second} open={oak} />
          <Vows state={p} send={send} />
          <QueenPlace state={s} plans={p} send={send} open={queen} onSecond={onSecond} />
        </div>
      </section>
      <Swarm state={p} dispatch={dispatch} now={now} onSwarmed={onSwarmed} second={second ? s : null} />
    </>
  );
}

/** How the hive stands on its shell: `51 cells from its heart`, or that the shell is banished. */
function standsOn(s: GameState): string {
  const far = toHeart(s);
  return fallen(s) ? 'banished' : `${far} ${far === 1 ? 'cell' : 'cells'} from its heart`;
}

/** The one shell the hive is on, with its sphere's power, and the next; for a hive not begun, the one it begins on. Then the way to the Tree. */
function Road({ state: s, send, second, open }: { state: GameState; send: ReturnType<typeof sender>; second: boolean; open: Signal<boolean> }) {
  const to = shellById(swarmsTo(s));
  const at = second ? to : shellOf(s);
  const fresh = to.id === at.id;
  return (
    <section class="tree-group crossroads-shell" aria-label="Hollow">
      <h2 class="label">{second ? 'Begins at' : 'Now at'}</h2>
      <div class="road-now" style={{ '--shell': lookOf(at).hue }}>
        <CellEmblem mark={{ side: 'shell', sigil: lookOf(at).sigil }} />
        <div>
          <p class="road-name">{at.name}</p>
          <p class="road-soft">{creatureLine(shellReadout(s, at.id))}</p>
          {!second && <p>{standsOn(s)}</p>}
        </div>
      </div>
      <PowerOf state={s} shell={at.id} />
      {!second && (
        <div class="road-next" style={{ '--shell': lookOf(to).hue }}>
          <svg class="road-arrow" viewBox="0 0 12 24" aria-hidden="true">
            <path d="M6 1V22M1 17l5 5 5-5" />
          </svg>
          <CellEmblem mark={{ side: 'shell', sigil: lookOf(to).sigil }} />
          <p>
            <span class="label">Next</span>
            <b>{fresh ? `a fresh ${to.name}` : to.name}</b>
          </p>
        </div>
      )}
      <button type="button" class="way-in tree-open" aria-haspopup="dialog" onClick={() => (open.value = true)}>
        <SmallTree state={s} at={at.id} next={second ? null : to.id} />
        <span>
          <b>The Oak</b> <span>{second ? 'choose where it begins' : 'choose the next hollow'}</span>
        </span>
      </button>
      <About state={s} page="The crossroads" />
      {open.value && <TreeSheet state={s} send={send} onClose={() => (open.value = false)} />}
    </section>
  );
}
