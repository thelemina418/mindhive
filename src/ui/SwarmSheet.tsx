/**
 * The sheet that confirms a swarm by hand (spec 06, Between shells; #579), on
 * the reports' scrim and card, opened by `Swarm` at the Tree's foot. At its
 * head who leaves and for where: the portrait of the Hero who leads the next
 * hive and the shell it goes to, two cells that share an edge. Under them
 * the hive's life played back on a small map (`HiveRun`, #594), then
 * what this hive has earned, a line each, in ink, and what leaving would
 * leave unearned, in soft ink (`attemptEarned`); all of it was paid as it was
 * earned, so the sheet collects nothing. Then what stays behind. `Stay`, Esc
 * or a click on the scrim closes it.
 */
import { useMemo } from 'preact/hooks';
import { attemptEarned, fallen, hiveReplay, isBanished, leadsNext, marked, playsOn, queenWaits, shellById, shellOf, swarmsNowTo, type GameState, type HeroId } from '../engine/engine';
import { CellEmblem } from './CellEmblem';
import { span } from './format';
import { Portrait } from './heroArt';
import { HERO_NAMES } from './heroWords';
import { JellyAmount, JellyMark, RenownAmount } from './goodsArt';
import { Modal } from './Modal';
import { HiveRun } from './ReportRun';
import { lookOf } from './sigils';

/** One line of what was earned: its name, how much, and whether it was. */
interface Line {
  readonly name: string;
  readonly value: string;
  /** Whether it is an amount of royal jelly. */
  readonly jelly?: boolean;
  /** Whose renown it is an amount of. */
  readonly hero?: HeroId;
  readonly earned: boolean;
}

/** What the hive earned, and what it would leave unearned, a line each. */
export function earnedLines(s: GameState): readonly Line[] {
  const { bounty, completion, reliquaries, renown } = attemptEarned(s);
  const { name } = shellOf(s);
  const left = Object.values(s.map.cells).filter((c) => c.side === 'shell').length;
  return [
    { name: `${name} banished`, value: String(bounty.amount), jelly: true, earned: bounty.earned },
    ...(renown === null ? [] : [{ name: `Renown for the ${HERO_NAMES[renown.hero]}`, value: String(renown.amount), hero: renown.hero, earned: renown.earned }]),
    // Once the heart has fallen its other cells are still there to take; before, there is the heart to take first.
    ...(completion === null || (!completion.earned && !playsOn(s)) ? [] : [{ name: completion.earned ? 'Its every cell taken' : `Its last ${left === 1 ? 'cell' : `${left} cells`}`, value: String(completion.amount), jelly: true, earned: completion.earned }]),
    ...(reliquaries.taken === 0 ? [] : [{ name: reliquaries.taken === 1 ? 'A reliquary' : `${reliquaries.taken} reliquaries`, value: reliquaries.jelly === 0 ? 'honey' : String(reliquaries.jelly), jelly: reliquaries.jelly > 0, earned: true }]),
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
  const hive = useMemo(() => hiveReplay(s), [s.map, s.hive]);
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
                <dd>{l.jelly ? <JellyAmount>{l.value}</JellyAmount> : l.hero === undefined ? l.value : <RenownAmount hero={l.hero}>{l.value}</RenownAmount>}</dd>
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
        {fell ? isBanished(shellOf(s)) : `${name} still stands`}, after {span(s.hive.played)}
      </p>
      {hive !== null && <HiveRun hive={hive} hue={lookOf(shellOf(s)).hue} />}
      {jelly > 0 && (
        <p class="swarm-jelly">
          <b>{jelly}</b>
          <JellyMark /> royal jelly earned
        </p>
      )}
      {list(true, 'This hive earned')}
      {list(false, 'It leaves unearned')}
      {queenWaits(s) > 0 && (
        <p class="swarm-ungiven">
          <b>Your royal jelly isn’t given yet.</b> The Queen’s powers make the next hive stronger from its first session. Stay to choose one.
        </p>
      )}
      <p class="swarm-behind">Its bees, honey, buildings and cells stay behind. Royal jelly, Queen powers and Heroes go on.</p>
      <div class="report-actions">
        <button type="button" class="swarm-stay" onClick={onStay}>
          Stay
        </button>
        <button type="button" class="swarm-go" aria-label={`Swarm to ${swarmsNowTo(s)}`} data-fell={(fell && queenWaits(s) === 0) || undefined} onClick={onSwarm}>
          Swarm
        </button>
      </div>
    </Modal>
  );
}
