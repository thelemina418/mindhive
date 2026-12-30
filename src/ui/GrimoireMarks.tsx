/**
 * The rest of the map's marks (ADR 0024; `DESIGN.md`, the other screens;
 * #371, #677): those a page's drawing leaves out, in a list folded under the
 * page of the thing they mark. Each is drawn through the map's own functions
 * (`mapArt.tsx`, `frontArt.tsx`, `FrontMarks.tsx`) in the hue of the hollow
 * attempted, with one line beside it. A page is listed only once its thing
 * is met, so a mark is explained no sooner; one that waits on something more
 * asks the state itself. The map carries no legend: these are the key to it.
 */
import type { ComponentChildren } from 'preact';
import { metMagic, shellOf, TUNING, WORK_KINDS, type DemonKind, type GameState, type WorkKind } from '../engine/engine';
import { StrikeArrow } from './Arrows';
import { Demon } from './demonArt';
import { COUNT_AT, EdgeCount } from './FrontMarks';
import { BeelineEnd, BeelineLine, Bite, ChangeRing, Opened, PencilRing, Picked, Reliquary, Rings, Traces, Walls } from './frontArt';
import { AcornFigure, GemFigure } from './goodsArt';
import { Cell, EDGE, type CellProps } from './grimoireBoard';
import { demonsHere, heroesMet, type WordedPage } from './grimoireWords';
import { HERO_NAMES } from './heroWords';
import { BeeFigure, HiveHeart, LevelMark, ShellHeart, Sign } from './mapArt';
import { tierAt, type Tier } from './marks';
import { HeartHatching } from './NextBee';
import { lookOf, shellDark } from './sigils';
import { HuskSign, SurgeSign, UnrestSign } from './unrestArt';
import { capitalise } from './words';
import { WorkGround } from './workArt';
import { WORK_LINES, workName } from './workWords';

/** One mark: its drawing, `cells` wide, its name and what it reads. */
export interface Mark {
  readonly name: string;
  readonly reads: string;
  /** How many cells wide the drawing is (1 unless given). */
  readonly cells?: number;
  readonly draw: ComponentChildren;
}

/** A drawing's cell: 26 map units square, the cell's 20 across with air for what lies round it. */
const BOX = 26;
const SLEEPS: readonly DemonKind[] = ['valefor', 'halphas', 'raum'];
/** What each Work is drawn as, on its cell (`WorkGround`). */
const WORK_READS: Readonly<Record<WorkKind, string>> = {
  granary: 'a pale band round the inside of its cell, joining the deposit’s corners',
  gatehouse: 'two roofed towers and the gate between them',
  onager: 'a throwing arm on its frame',
  trench: 'a ditch dug to and fro',
  spire: 'one tall point',
  obelisk: 'a pillar with a point of its own, on a step',
};
/** The levels drawn: one of each mark, and all but the last together. */
const LEVELS_SHOWN = [3, 7, 12, 60];

/** A worker's mark standing for as many as its tier does. */
const bee = (tier: Tier, x: number, y: number) => (
  <g class={`bee worker t${tier}`} transform={`translate(${x} ${y})`}>
    <BeeFigure caste="worker" tier={tier} />
  </g>
);

/** The marks folded under `page` in `state`, in the order it draws them; none where its drawing has them all. */
export function marksOf(page: WordedPage, state: GameState): readonly Mark[] {
  const shell = shellOf(state);
  const { hue, sigil } = lookOf(shell);
  /** One cell of the hive's, or of the hollow's, and cells side by side. */
  const held = (children?: ComponentChildren, more: Partial<CellProps> = {}) => <Cell held hue={hue} {...more}>{children}</Cell>;
  const wild = (children?: ComponentChildren, more: Partial<CellProps> = {}) => <Cell hue={hue} {...more}>{children}</Cell>;
  const row = (cells: readonly ComponentChildren[], apart = BOX) => ({ cells: ((cells.length - 1) * apart) / BOX + 1, draw: cells.map((cell, i) => <g key={i} transform={`translate(${i * apart} 0)`}>{cell}</g>) });
  /** Two cells across the front, and what is drawn over their edge. */
  const across = (over: ComponentChildren) => ({ cells: EDGE / BOX + 1, draw: [...row([held(), wild()], EDGE).draw, <g key="over">{over}</g>] });
  switch (page) {
    case 'The map':
      return [
        { name: 'Level', reads: 'counted like change: a dot for one, a pill for five, a hexagon for ten, a ringed one for fifty · here at 3, 7, 12 and 60', ...row(LEVELS_SHOWN.map((level) => held(<LevelMark level={level} />))) },
        { name: 'A level being built', reads: 'a ring after them, filled as the builders’ work lands', draw: held(<LevelMark level={1} next={0.4} />) },
        { name: 'How fast it falls', reads: 'rings lit from the outside in · one: slow · two: within 10 minutes from full · three: within 3 · none: it won’t fall', ...row([1, 2, 3].map((n) => wild([<Traces key="t" hold={0.64} rings={n} />, <Rings key="r" lit={n} />]))) },
        ...([4, 8] as const).map((y) => ({ name: `×${y} the honey`, reads: `${y === 4 ? 'three corners' : 'all six corners'} filled · pale once held, honey within the hive’s reach, dark past it`, ...row([held(undefined, { yield: y }), wild(undefined, { yield: y, reached: true }), wild(undefined, { yield: y, depth: 0.5 })]) })),
        { name: 'Pointed at', reads: 'a loose pencil ring', draw: [held(), <PencilRing key="p" />] },
        { name: 'Selected', reads: 'a full ink outline', draw: [wild(), <Picked key="p" />] },
        { name: 'Its tick pointed at', reads: 'an ink circle marked like a sight · the cell a tick on the session’s line points to', draw: [held(), <ChangeRing key="r" />] },
        // A heart taken is drawn once one has been.
        ...(state.ladder.defeats.length > 0 ? [{ name: 'A heart taken', reads: 'the hollow’s sigil in ink on the hive’s honey', draw: held(<ShellHeart strokes={sigil} fallen />) }] : []),
      ];
    case 'Bees and buildings':
      return [
        { name: 'One · five · ten · fifty · a hundred', reads: 'small · small, ringed · large · large, a broken ring · large, ringed', draw: held([0, 1, 2, 3, 4].map(tierAt).map((tier, i) => (i < 3 ? bee(tier, (i - 1) * 4.4, -2.6) : bee(tier, (i - 3.5) * 5.6, 2.8)))) },
        { name: 'Five hundred · a thousand · ten thousand · a million', reads: 'a bead on the ring for each nought past a hundred · a broken ring is half of the whole one', ...row(([[500, 1000], [10_000, 1_000_000]] as const).map((tiers) => held(tiers.map((tier, j) => bee(tier, (j - 0.5) * 6.4, 0))))) },
        { name: 'A bee hatching', reads: 'the ring round the Heart fills as the next bee grows', draw: held([<HeartHatching key="n" grown={0.6} hatched={1} risen />, <HiveHeart key="h" />], { heart: true }) },
        { name: 'A building raised', reads: 'its planet’s symbol swells from the Heart, once, and is gone', draw: held(<g class="building"><Sign kind="nursery" /></g>, { heart: true }) },
        { name: 'Soldiers at an edge', reads: 'how many strike across it, and how many it has places for · shown while it has some free', ...across(<EdgeCount x={EDGE / 2 + COUNT_AT.in} y={-COUNT_AT.along} soldiers={2} places={TUNING.places.soldiers} />) },
        { name: 'Pointed at', reads: 'an arrow across each edge striking the cell, heavier for more soldiers', ...across(<g class="arrows"><StrikeArrow from={{ x: 0, y: 0 }} to={{ x: EDGE, y: 0 }} soldiers={3} /></g>) },
      ];
    case 'Orders': {
      const at = (key: string) => ({ x: Number(key) * EDGE, y: 0 });
      return [
        {
          name: 'A cell of it taken',
          reads: 'the line runs thin and faint through it',
          cells: (2 * EDGE) / BOX + 1,
          draw: [...row([held(), held(), wild(<BeelineEnd ghost />)], EDGE).draw, <BeelineLine key="l" ghost from="0" cells={['1', '2']} taken={[true, false]} at={at} />],
        },
      ];
    }
    case 'Wax and unrest':
      return [
        { name: 'Room for a wall', reads: 'that side of the cell dotted', draw: held(<Walls full={1} part={null} holds={TUNING.wax.walls} />) },
        { name: 'A wall being laid', reads: 'that side thin, the wax laid so far inked along it', draw: held(<Walls full={1} part={0.55} holds={TUNING.wax.walls} />) },
        { name: 'Struck next, and holds', reads: 'a notch in the hollow’s hue · a wall there stops the husk', draw: held([<Walls key="w" full={1} part={null} holds={1} />, <Bite key="b" edge={0} />]) },
        { name: 'Struck next, and falls', reads: 'the notch filled', draw: held(<Bite edge={0} falls />) },
        { name: 'Over the map', reads: 'the hollow’s unrest · a ring filling to its next surge · the wax each husk takes, and how many come', ...row([<UnrestSign key="u" />, <SurgeSign key="s" through={0.6} />, <HuskSign key="h" />].map((sign) => <g key="sign" transform="scale(1.1)">{sign}</g>)) },
        { name: 'Woken ground', reads: 'dark · one more ring out from the heart for each step of unrest', ...row([1, 0].map((near) => wild(undefined, { woken: near }))) },
      ];
    case 'Ground and demons':
      return [
        ...(metMagic(state) ? [{ name: 'Worn open', reads: 'honey all the way round · the hive takes it as soon as it touches it', draw: wild(<Opened />) }] : []),
        ...demonsHere(state).filter((kind) => SLEEPS.includes(kind)).map((kind) => ({ name: `${capitalise(kind)}, asleep`, reads: 'its sigil, faint', draw: wild(<Demon kind={kind} asleep ghost />, { depth: 0.5 }) })),
      ];
    case 'Combs and Works':
      return [
        { name: 'A comb', reads: 'one corner inked for each level · once round, honey shows in them, one by one again', ...row([1, 3, 5].map((level) => held(undefined, { yield: 4, comb: level }))) },
        { name: 'A comb lost', reads: 'the same corners, faint · it keeps its level for the hive’s return', draw: wild(undefined, { yield: 4, comb: 1 }) },
        ...WORK_KINDS.map((kind) => ({ name: workName(kind), reads: `${WORK_READS[kind]} · ${WORK_LINES[kind]}`, draw: held(<WorkGround kind={kind} built={1} id={`mark-${kind}`} />) })),
      ];
    case 'Heroes':
      return heroesMet(state).map((hero) => ({ name: `The ${HERO_NAMES[hero]}’s renown`, reads: 'a cut gem, in its colour', draw: <GemFigure hero={hero} /> }));
    case 'The crossroads':
      return [
        { name: 'An acorn', reads: 'full of honey once its hollow is freed, in outline until then', ...row([<AcornFigure key="held" at={0} />, <AcornFigure key="waits" at={0} waits />]) },
        { name: 'A reliquary', reads: 'a casket on the hollow’s ground · pays royal jelly', ...row([wild(<Reliquary pays="jelly" ghost />, { reached: true }), wild(<Reliquary pays="jelly" ghost />, { depth: 0.5 })]) },
        { name: 'A reliquary taken before', reads: 'the same in outline · pays honey', ...row([wild(<Reliquary pays="honey" ghost />, { reached: true }), wild(<Reliquary pays="honey" ghost />, { depth: 0.5 })]) },
      ];
    default:
      return [];
  }
}

/** The rest of a page's marks, folded: each a drawing and its line. Nothing for a page with none. */
export function Marks({ page, state }: { page: WordedPage; state: GameState }) {
  const marks = marksOf(page, state);
  if (marks.length === 0) return null;
  const { hue } = lookOf(shellOf(state));
  return (
    <details class="grimoire-fold">
      <summary>More of its marks</summary>
      <ul class="entry-marks map-key" style={{ '--shell': hue, '--shell-dark': shellDark(hue) }}>
        {marks.map(({ name, reads, draw, cells = 1 }) => (
          <li key={name} class="entry-mark">
            <svg viewBox={`${-BOX / 2} ${-BOX / 2} ${BOX * cells} ${BOX}`} style={{ '--cells': cells }} aria-hidden="true">
              {draw}
            </svg>
            <p class="readout">
              <span class="name">{name}</span> · <span class="effect">{reads}</span>
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
