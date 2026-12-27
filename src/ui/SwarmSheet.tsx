/**
 * The sheet that confirms a swarm by hand (spec 06, Between shells; #579), on
 * the reports' scrim and card, opened by `Swarm` at the Tree's foot. At its
 * head who leaves and for where: the portrait of the Hero who leads the next
 * hive and the shell it goes to, two cells that share an edge. Under them
 * what this hive has earned, a line each, in ink, and what leaving would
 * leave unearned, in soft ink (`attemptEarned`); all of it was paid as it was
 * earned, so the sheet collects nothing. Then what stays behind. `Stay`, Esc
 * or a click on the scrim closes it.
 */
import { attemptEarned, fallen, leadsNext, marked, playsOn, shellById, shellOf, swarmsNowTo, type GameState } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { span } from './format';
import { Portrait } from './heroArt';
import { HERO_NAMES } from './heroWords';
import { Modal } from './Modal';
import { lookOf } from './sigils';

/** One line of what was earned: its name, how much, and whether it was. */
interface Line {
  readonly name: string;
  readonly value: string;
  readonly earned: boolean;
}

/** What the hive earned, and what it would leave unearned, a line each. */
export function earnedLines(s: GameState): readonly Line[] {
  const { bounty, completion, reliquaries, renown } = attemptEarned(s);
  const { name } = shellOf(s);
  const left = Object.values(s.map.cells).filter((c) => c.side === 'shell').length;
  return [
    { name: `${name} banished`, value: `${bounty.amount} royal jelly`, earned: bounty.earned },
    ...(renown === null ? [] : [{ name: `Renown for the ${HERO_NAMES[renown.hero]}`, value: String(renown.amount), earned: renown.earned }]),
    // Once the heart has fallen its other cells are still there to take; before, there is the heart to take first.
    ...(completion === null || (!completion.earned && !playsOn(s)) ? [] : [{ name: completion.earned ? 'Its every cell taken' : `Its last ${left === 1 ? 'cell' : `${left} cells`}`, value: `${completion.amount} royal jelly`, earned: completion.earned }]),
    ...(reliquaries.taken === 0 ? [] : [{ name: reliquaries.taken === 1 ? 'A reliquary' : `${reliquaries.taken} reliquaries`, value: reliquaries.jelly === 0 ? 'honey' : `${reliquaries.jelly} royal jelly`, earned: true }]),
  ];
}

export function SwarmSheet({ state: s, onStay, onSwarm }: { state: GameState; onStay: () => void; onSwarm: () => void }) {
  const { name } = shellOf(s);
  const fell = fallen(s);
  const to = shellById(marked(s));
  const look = lookOf(to);
  const hero = leadsNext(s)?.id ?? null;
  const lines = earnedLines(s);
  const { jelly } = attemptEarned(s);
  const list = (earned: boolean, label: string) => {
    const those = lines.filter((l) => l.earned === earned);
    return (
      those.length > 0 && (
        <section data-earned={earned || undefined}>
          <h3>{label}</h3>
          <dl>
            {those.map((l) => (
              <div key={l.name}>
                <dt>{l.name}</dt>
                <dd>{l.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )
    );
  };
  return (
    <Modal class="report-modal" card="report swarm-sheet" label={`Swarm to ${swarmsNowTo(s)}`} kind="swarm" onDismiss={onStay} opensOn=".swarm-stay">
      <div class="swarm-pair" style={{ '--shell': look.hue }}>
        {hero === null ? <CellEmblem mark={{ side: 'hive', hero }} /> : <Portrait hero={hero} id="swarm" />}
        <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
      </div>
      <h2>Swarm to {swarmsNowTo(s)}</h2>
      <p class="swarm-from">
        {fell ? `${name} is banished` : `${name} still stands`}, after {span(s.hive.played)}
      </p>
      {jelly > 0 && (
        <p class="swarm-jelly">
          <b>{jelly}</b> royal jelly earned
        </p>
      )}
      {list(true, 'This hive earned')}
      {list(false, 'It leaves unearned')}
      <p class="swarm-behind">Its bees, honey, buildings and cells stay behind. Royal jelly, Queen powers and Heroes go on.</p>
      <div class="report-actions">
        <button type="button" class="swarm-stay" onClick={onStay}>
          Stay
        </button>
        <button type="button" class="swarm-go" aria-label={`Swarm to ${swarmsNowTo(s)}`} data-fell={fell || undefined} onClick={onSwarm}>
          Swarm
        </button>
      </div>
    </Modal>
  );
}
