/**
 * The marks a page of the Grimoire draws (ADR 0024; `DESIGN.md`,
 * the other screens; #371): each of the map's marks once, on the page of the
 * thing it marks, drawn through the map's own functions (`mapArt.tsx`,
 * `frontArt.tsx`, `FrontMarks.tsx`) in the hue of the shell attempted, with
 * one line beside it in the readout's form. A page is listed only once its
 * thing is disclosed (`grimoireEntries`), so a mark is explained no sooner;
 * a mark within a page that waits on something more asks the state itself.
 * The map carries no legend: these are the key to it.
 */
import type { ComponentChildren } from 'preact';
import { CLASSES, shellOf, shellOfConcept, TUNING, WORK_KINDS, type CellClass, type DemonKind, type GameState, type HeroId, type Shell, type WorkKind, type Yield } from '../engine/engine';
import { StrikeArrow } from './Arrows';
import { ClassGrain } from './classArt';
import { blocksLine } from './classWords';
import { Demon, DEMON_SIGILS } from './demonArt';
import { COUNT_AT, EdgeCount, HuskFlight } from './FrontMarks';
import { Acted, Bite, ChangeRing, Opened, PencilRing, Picked, BeelineEnd, BeelineLine, Reliquary, Rings, TimeLeft, Traces, Walls } from './frontArt';
import { MAP_PLATE, type Page } from './grimoireEntries';
import { AcornFigure, GemFigure } from './goodsArt';
import { EmblemMark, PortraitMark } from './heroArt';
import { HERO_RELICS, HERO_NAMES } from './heroWords';
import { BeeFigure, Corners, hex, HiveHeart, LevelMark, ShellHeart, Sign } from './mapArt';
import { tierAt, type Caste, type Tier } from './marks';
import { HeartHatching } from './NextBee';
import { Flower } from './pollenArt';
import { HEART_GROUND, lookOf, shellDark, shellFill, wokenFill } from './sigils';
import { ThornLine } from './Thorns';
import { HuskSign, SurgeSign, UnrestSign } from './unrestArt';
import { capitalise } from './words';
import { WorkGround } from './workArt';
import { WORK_LINES, workName } from './workWords';

/** One mark as a page explains it: its drawing, `cells` wide, its name and what it reads. */
export interface Mark {
  readonly name: string;
  readonly reads: string;
  /** How many cells wide the drawing is (1 unless given). */
  readonly cells?: number;
  readonly draw: ComponentChildren;
}

const MASS = hex(1);
/** A figure's cell: 26 map units square, the cell's 20 across with air for what lies round it. */
const BOX = 26;


interface CellProps {
  held?: boolean;
  /** The shell's ground's depth, 0 to 1. */
  depth?: number;
  /** How near its heart, 0 to 1, on ground its unrest has woken. */
  woken?: number;
  /** On the shell's ground, whether it is in the hive's reach: what it pays is lit. */
  reached?: boolean;
  yield?: Yield;
  /** The Heart (painted) on the hive's, the shell's heart (black) on the shell's. */
  heart?: boolean;
  /** Which cell of the figure, from the left. */
  at?: number;
  hue: string;
  /** A deposit's comb, its level. */
  comb?: number;
  children?: ComponentChildren;
}

/** One cell's ground and what is drawn on it, the hive's or the shell's, as the map lays them. */
function Cell({ held = false, depth = 0, woken, reached = false, yield: y = 1, comb, heart = false, at = 0, hue, children }: CellProps) {
  const fill = held ? undefined : heart ? HEART_GROUND : woken !== undefined ? wokenFill(hue, woken) : shellFill(hue, depth);
  return (
    <g transform={at === 0 ? undefined : `translate(${at * BOX} 0)`}>
      <g class={held ? (heart ? 'ground comb painted' : 'ground comb') : 'ground mass'}>
        <polygon points={MASS} style={fill === undefined ? undefined : { fill }} />
      </g>
      <g class={held ? 'cell held' : 'cell shell'} data-reached={reached || undefined}>
        <Corners yield={y} comb={comb ?? null} />
        {children}
      </g>
    </g>
  );
}

/** The demons every shell can set, on the Demon page; the shells' own have each its own (spec 02, The shells' demons), and a reaching one is also drawn asleep, faint. */
const DEMONS: readonly DemonKind[] = ['malphas', 'bael', 'buer'];
const OWN_DEMONS: Readonly<Partial<Record<Page, DemonKind>>> = { Vepar: 'vepar', Amdusias: 'amdusias', Valefor: 'valefor', Focalor: 'focalor', Halphas: 'halphas', Raum: 'raum', Vinea: 'vinea' };
const SLEEPS: readonly DemonKind[] = ['valefor', 'halphas', 'raum'];
/** What each class of ground is drawn as (`ClassGrain`). */
const GRAIN_READS: Readonly<Record<CellClass, string>> = {
  plain: 'bare ground',
  stone: 'courses of brick',
  veiled: 'a mist of dots',
  bulwark: 'scales, each with a ridge',
  shrouded: 'scales, each with an eye',
  guarded: 'bare scales',
};
/** What each Work is drawn as, on its cell (`WorkGround`). */
const WORK_READS: Readonly<Record<WorkKind, string>> = {
  granary: 'a pale band round the inside of its cell, joining the deposit’s corners',
  gatehouse: 'two roofed towers and the gate between them',
  onager: 'a throwing arm on its frame',
  trench: 'a ditch dug to and fro',
  spire: 'one tall point',
  obelisk: 'a pillar with a point of its own, on a step',
};
const CASTES: readonly { caste: Caste; name: string; reads: string }[] = [
  { caste: 'worker', name: 'Worker', reads: 'a dot' },
  { caste: 'builder', name: 'Builder', reads: 'a diamond' },
  { caste: 'soldier', name: 'Soldier', reads: 'a dart, pointing where it strikes · in a line at the edge it strikes across' },
];

/** A bee mark standing in the middle of a cell. */
const bee = (caste: Caste, tier: Tier = 10, x = 0, y = 0) => (
  <g class={`bee ${caste} t${tier}`} transform={`translate(${x} ${y})`}>
    <BeeFigure caste={caste} tier={tier} />
  </g>
);

/** A struck cell with `rings` of its rings lit. */
const struck = (hue: string, rings: number, at = 0, time?: ComponentChildren) => <Cell key={at} at={at} hue={hue}><Traces hold={0.64} rings={rings} /><Rings lit={rings} />{time}</Cell>;

/** The levels the Cell page draws: one of each mark, and all but the last together. */
const LEVELS_SHOWN = [3, 7, 12, 60];

/** Whether `page` is one Hero's, whose emblem and portrait are never on the map. */
const isHeroPage = (page: Page): boolean => page === 'Warrior' || page === 'Architect' || page === 'Matriarch';

/** The marks `page` explains in `state`, in the order it draws them; none for a page of something the map does not draw. */
export function marksOf(page: Page, state: GameState): readonly Mark[] {
  const shell = shellOf(state);
  const look = lookOf(shell);
  const hue = look.hue;
  if (page === 'Comb')
    return [
      {
        name: 'Comb',
        reads: 'a deposit’s corners filled with ink, one more for each level · once round, honey shows in them, one by one again',
        cells: 3,
        draw: [1, 3, 5].map((level, i) => <Cell key={level} held yield={4} comb={level} at={i} hue={hue} />),
      },
      {
        name: 'On the hollow’s ground',
        reads: 'the same corners, faint · it keeps its level for the hive’s return',
        draw: <Cell yield={4} comb={1} hue={hue} />,
      },
    ];
  if (page === 'Shrine')
    return [
      { name: 'Melissa', reads: 'a crescent', draw: <Cell held hue={hue}>{bee('melissa')}</Cell> },
      { name: 'Magic on a cell', reads: 'its rings lit as the strike’s are, the two arms together · it needs no soldier beside the cell', draw: struck(hue, 1) },
      { name: 'A cell worn open', reads: 'honey all the way round, its class gone · the hive takes it as soon as it touches it', draw: <Cell hue={hue}><Opened /></Cell> },
    ];
  if (page === 'Dance floor') return [{ name: 'Scout', reads: 'two wings', draw: <Cell held hue={hue}>{bee('scout')}</Cell> }];
  if (page === 'Pollen')
    return (['far', 'near', 'worked'] as const).map((reach) => ({ name: { far: 'Pollen cell', near: 'In the scouts’ reach', worked: 'Scouts at work' }[reach], reads: { far: 'a flower, quiet', near: 'a pale flower', worked: 'a flower of honey' }[reach], draw: <Cell hue={hue}><Flower reach={reach} /></Cell> }));
  if (page === 'Chandlery') return [{ name: 'Chandler', reads: 'a taper', draw: <Cell held hue={hue}>{bee('chandler')}</Cell> }];
  const named = shellOfConcept(page);
  if (named) return [shellMark(named)];
  switch (page) {
    case MAP_PLATE:
      return [
        { name: 'The hive’s ground', reads: 'flat honey', draw: <Cell held hue={hue} /> },
        { name: `${shell.name}’s ground`, reads: 'the hollow’s own hue', draw: <Cell hue={hue} /> },
        { name: 'Pointed at', reads: 'a loose pencil ring', draw: [<Cell key="c" held hue={hue} />, <PencilRing key="p" />] },
        { name: 'Selected', reads: 'a full ink outline', draw: [<Cell key="c" hue={hue} />, <Picked key="p" />] },
        { name: 'Its tick pointed at', reads: 'an ink circle marked like a sight · the cell a tick on the session’s line points to', draw: [<Cell key="c" held hue={hue} />, <ChangeRing key="r" />] },
      ];
    case 'Heart':
      return [
        { name: 'The Heart', reads: 'the one painted cell · a ring and a dot', draw: <Cell held heart hue={hue}><HiveHeart /></Cell> },
        {
          name: 'A bee hatching',
          reads: 'the ring filling as the next bee grows · a bee rising out of it as it hatches',
          draw: (
            <Cell held heart hue={hue}>
              <HeartHatching grown={0.6} hatched={1} risen />
              <HiveHeart />
            </Cell>
          ),
        },
      ];
    case 'Cell':
      return [
        {
          name: 'Level',
          reads: 'at the foot of the cell, counted like change: a dot for one, a pill for five, a hexagon for ten, a ringed one for fifty · here at 3, 7, 12 and 60',
          cells: LEVELS_SHOWN.length,
          draw: LEVELS_SHOWN.map((level, i) => (
            <Cell key={level} held at={i} hue={hue}>
              <LevelMark level={level} />
            </Cell>
          )),
        },
        { name: 'A level being built', reads: 'a ring after them · filled as the builders’ work lands', draw: <Cell held hue={hue}><LevelMark level={1} next={0.4} /></Cell> },
      ];
    case 'Bee':
      return [
        {
          name: 'One · five · ten · fifty · a hundred',
          reads: 'small · small, ringed · large · large, a broken ring · large, ringed',
          draw: <Cell held hue={hue}>{[0, 1, 2, 3, 4].map(tierAt).map((tier, i) => (i < 3 ? bee('worker', tier, (i - 1) * 4.4, -2.6) : bee('worker', tier, (i - 3.5) * 5.6, 2.8)))}</Cell>,
        },
        {
          name: 'Five hundred · a thousand · ten thousand · a million',
          reads: 'a bead on the ring for each nought past a hundred · a broken ring is half of the whole one',
          cells: 2,
          draw: [[500, 1000], [10_000, 1_000_000]].map((tiers, i) => <Cell key={i} held at={i} hue={hue}>{tiers.map((tier, j) => bee('worker', tier, (j - 0.5) * 6.4, 0))}</Cell>),
        },
      ];
    case 'Caste':
      return CASTES.map(({ caste, name, reads }) => ({ name, reads, draw: <Cell held hue={hue}>{bee(caste)}</Cell> }));
    case 'Nurse':
      return [{ name: 'Nurse', reads: 'a square', draw: <Cell held hue={hue}>{bee('nurse')}</Cell> }];
    case 'Beeline': {
      const at = (k: string) => ({ x: k === 'h' ? 0 : k === 'a' ? EDGE : 2 * EDGE, y: 0 });
      const ahead = (key: string, mark?: ComponentChildren) => <g key={key} transform={`translate(${at(key).x} 0)`}><Cell hue={hue}>{mark}</Cell></g>;
      const reads = 'one line from the hive’s ground through its cells to a pennant on the last · thin and faint through a cell taken · dashed, with the pennant, while the aim is not the beeline';
      return [{ name: 'Beeline', reads, cells: (2 * EDGE) / BOX + 1, draw: [<Cell key="h" held hue={hue} />, ahead('a'), ahead('b', <BeelineEnd ghost />), <BeelineLine key="l" ghost from="h" cells={['a', 'b']} taken={[false, false]} at={at} />] }];
    }
    case 'Front':
      return [
        {
          name: 'A struck cell',
          reads: 'the line round its edge: the hold left · the rings inside it: how fast it falls, against the whole of its hold',
          draw: struck(hue, 2),
        },
        {
          name: 'Rings',
          reads: 'lit from the outside in · one: slow · two: from full in 10 minutes or less · three: in 3 or less · none lit: it won’t fall',
          cells: 3,
          draw: [1, 2, 3].map((n, i) => struck(hue, n, i)),
        },
        {
          name: 'Time left',
          reads: 'the seconds until a struck cell falls, in its middle · in minutes or hours on a slow one, as 40m or 1h · a demon there is faint behind it',
          draw: struck(hue, 2, 0, <TimeLeft seconds={160} />),
        },
        {
          name: 'Soldiers at an edge',
          reads: 'a line of darts on the hive’s side of the edge they strike across, pointing in · the line leans across in a slow wave while it strikes',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <g key="l" class="line">{[-3.6, 0, 3.6].map((y) => bee('soldier', 10, EDGE / 2 - 2.6, y))}</g>],
        },
        {
          name: 'Soldiers striking / the edge’s places',
          reads: 'written in the hollow’s cell, in the corner clockwise of an edge struck across with places free',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <EdgeCount key="e" x={EDGE / 2 + COUNT_AT.in} y={-COUNT_AT.along} soldiers={2} places={TUNING.places.soldiers} />],
        },
        {
          name: 'Pointed at',
          reads: 'an arrow across each edge striking the cell · heavier for more soldiers · it takes the count’s place',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <g key="a" class="arrows"><StrikeArrow from={{ x: 0, y: 0 }} to={{ x: EDGE, y: 0 }} soldiers={3} /></g>],
        },
      ];
    case 'Deposit':
      return ([4, 8] as const).map((y) => ({ name: `×${y}`, reads: `${y === 4 ? 'three corners' : 'all six corners'} of the cell filled in · pale once held, honey in the hive’s reach, in the hollow’s hue deeper in`, cells: 3, draw: [<Cell key="held" held yield={y} hue={hue} />, <Cell key="reached" at={1} reached yield={y} hue={hue} />, <Cell key="deep" at={2} depth={0.5} yield={y} hue={hue} />] }));
    case 'Building':
      return [{ name: 'A building raised', reads: 'its planet’s symbol swells from the Heart, once, and is gone', draw: <Cell held heart hue={hue}><g class="building"><Sign kind="nursery" /></g></Cell> }];
    case 'Work':
      return [
        ...WORK_KINDS.map((kind) => ({ name: workName(kind), reads: `${WORK_READS[kind]} · ${WORK_LINES[kind]}`, draw: <Cell held hue={hue}><WorkGround kind={kind} built={1} id={`plate-${kind}`} /></Cell> })),
        { name: 'Being built', reads: 'its line dashed · filled from its foot as far as the work has landed', draw: <Cell held hue={hue}><WorkGround kind="granary" built={0.5} id="plate-under-way" /></Cell> },
      ];
    case 'Hero':
      return [{ name: 'A Hero ability acts here', reads: 'the cell’s six corners in ink', draw: <Cell held hue={hue}><Acted /></Cell> }];
    case 'Warrior':
    case 'Architect':
    case 'Matriarch': {
      const id = page.toLowerCase() as HeroId;
      const small = (mark: preact.JSX.Element) => <g transform="scale(0.24)">{mark}</g>;
      return [
        { name: capitalise(HERO_RELICS[id]), reads: 'its emblem', draw: small(<EmblemMark hero={id} />) },
        { name: HERO_NAMES[id], reads: 'its portrait, on its colour', draw: small(<PortraitMark hero={id} id={`plate-portrait-${id}`} />) },
        { name: 'Its renown', reads: 'a cut gem, in its colour', draw: <GemFigure hero={id} /> },
      ];
    }
    case 'Wax':
      return [
        { name: 'A wall', reads: 'one side of the hexagon inked thick, counted clockwise from the top', draw: <Cell held hue={hue}><Walls full={2} part={null} holds={2} /></Cell> },
        { name: 'A wall the cell could hold', reads: 'that side dotted', draw: <Cell held hue={hue}><Walls full={1} part={null} holds={TUNING.wax.walls} /></Cell> },
        { name: 'A wall being laid', reads: 'that side thin · the wax laid so far inked along it', draw: <Cell held hue={hue}><Walls full={1} part={0.55} holds={TUNING.wax.walls} /></Cell> },
      ];
    case 'Surge':
      return [
        { name: 'Struck by the next surge', reads: 'a notch in the hollow’s hue · a wall there stands the husk', draw: <Cell held hue={hue}><Walls full={1} part={null} holds={1} /><Bite edge={0} /></Cell> },
        { name: 'Falls to the next surge', reads: 'the notch filled · no wall stands', draw: <Cell held hue={hue}><Bite edge={0} falls /></Cell> },
        { name: 'Thorns', reads: 'the hollow’s edge barbed · taking a cell past it raises unrest', cells: EDGE / BOX + 1, draw: [...pair(hue), <g key="line" transform={`translate(${EDGE / 2} 0) rotate(-90)`}><ThornLine edges={[{ at: '', over: 'honey', notched: false }]} ghost /></g>] },
      ];
    case 'Husk':
      return [
        {
          name: 'A husk',
          reads: 'a dart in the hollow’s hue on a dotted path · a ring in its hue round the cell it flies at',
          cells: FLIGHT / BOX + 1,
          draw: [
            <Cell key="from" heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell>,
            <g key="to" transform={`translate(${FLIGHT} 0)`}>
              <Cell held hue={hue}><Walls full={1} part={null} holds={1} /></Cell>
            </g>,
            <HuskFlight key="husk" from={{ x: 0, y: 0 }} to={{ x: FLIGHT, y: 0 }} along={0.55} />,
          ],
        },
        {
          name: 'Over the map',
          reads: 'the hollow’s unrest · a ring filling to its next surge · the wax each husk takes, and how many come',
          cells: 3,
          draw: [<UnrestSign key="unrest" />, <SurgeSign key="surge" through={0.6} />, <HuskSign key="husk" />].map((sign, at) => <g key={at} transform={`translate(${at * BOX} 0) scale(1.1)`}>{sign}</g>),
        },
        {
          name: 'Woken ground',
          reads: 'dark · one more ring out from the heart for each step of unrest',
          cells: 2,
          draw: [1, 0].map((near, at) => <Cell key={near} woken={near} at={at} hue={hue} />),
        },
      ];
    case 'Shell':
      return [
        { name: 'The hollow’s ground', reads: 'the hollow’s hue · darker with depth', cells: 2, draw: [0, 1].map((depth) => <Cell key={depth} depth={depth} at={depth} hue={hue} />) },
        { name: 'The hollow’s heart', reads: 'black, its sigil lit · a winding turns into it as the hive plays', draw: <Cell heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell> },
        // A heart taken is drawn once one has been.
        ...(state.ladder.defeats.length > 0 ? [{ name: 'The hollow’s heart, taken', reads: 'the hollow’s sigil in ink on the hive’s honey', draw: <Cell held hue={hue}><ShellHeart strokes={look.sigil} fallen /></Cell> }] : []),
      ];
    case 'Class':
      return CLASSES.map((ground) => ({ name: capitalise(ground), reads: `${GRAIN_READS[ground]} · ${blocksLine(ground)}`, draw: <Cell hue={hue}><ClassGrain ground={ground} /></Cell> }));
    case 'Demon':
      return DEMONS.map((kind) => ({ name: capitalise(kind), reads: DEMON_SIGILS[kind].reads, draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} ghost /></Cell> }));
    case 'Vepar':
    case 'Amdusias':
    case 'Valefor':
    case 'Focalor':
    case 'Halphas':
    case 'Raum':
    case 'Vinea': {
      const kind = OWN_DEMONS[page]!;
      const own = [{ name: page, reads: DEMON_SIGILS[kind].reads, draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} ghost /></Cell> }];
      return SLEEPS.includes(kind) ? [...own, { name: `${page}, asleep`, reads: 'its sigil, faint', draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} asleep ghost /></Cell> }] : own;
    }
    case 'Virtue':
      return [{ name: 'An acorn', reads: 'full of honey once its hollow is freed, in outline until then', cells: 2, draw: [<AcornFigure key="held" at={0} />, <AcornFigure key="waits" at={BOX} waits />] }];
    case 'Reliquary':
      return [
        { name: 'Reliquary', reads: 'a casket, and all six corners of the cell filled in, quiet out of the hive’s reach · pays royal jelly', cells: 2, draw: [<Cell key="reached" reached hue={hue}><Reliquary pays="jelly" ghost /></Cell>, <Cell key="deep" at={1} depth={0.5} hue={hue}><Reliquary pays="jelly" ghost /></Cell>] },
        { name: 'Reliquary, taken before', reads: 'the same in outline · pays honey', cells: 2, draw: [<Cell key="reached" reached hue={hue}><Reliquary pays="honey" ghost /></Cell>, <Cell key="deep" at={1} depth={0.5} hue={hue}><Reliquary pays="honey" ghost /></Cell>] },
      ];
    default:
      return [];
  }
}

/** How far apart two cells that share an edge stand, and a husk's flight in its figure. */
const EDGE = 10 * Math.sqrt(3);
const FLIGHT = 40;

/** A cell of the hive's and a cell of the shell's across one edge: the ground of the Front page's figures. */
const pair = (hue: string) => [
  <Cell key="h" held hue={hue} />,
  <g key="s" transform={`translate(${EDGE} 0)`}>
    <Cell hue={hue} />
  </g>,
];

/** A named shell's page: its heart, in its own hue with its own sigil. */
function shellMark(shell: Shell): Mark {
  const look = lookOf(shell);
  return { name: `${shell.name}’s heart`, reads: 'the hollow’s sigil, in its hue', draw: <g style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue) }}><Cell heart hue={look.hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell></g> };
}

/** A page's marks under their caption: each a drawing and its line. Nothing for a page with none. */
export function Marks({ page, state }: { page: Page; state: GameState }) {
  const marks = marksOf(page, state);
  if (marks.length === 0) return null;
  const hue = lookOf(shellOf(state)).hue;
  // What the map never draws: a Hero's, and an acorn.
  const caption = isHeroPage(page) || page === 'Virtue' ? 'Its marks' : 'On the map';
  return (
    <section class="entry-marks map-key" aria-label={caption} style={{ '--shell': hue, '--shell-dark': shellDark(hue), '--widest': Math.max(...marks.map((m) => m.cells ?? 1)) }}>
      <h5>{caption}</h5>
      <ul>
        {marks.map((m) => {
          const cells = m.cells ?? 1;
          return (
            <li key={m.name} class="entry-mark">
              <svg viewBox={`${-BOX / 2} ${-BOX / 2} ${BOX * cells} ${BOX}`} style={{ '--cells': cells }} aria-hidden="true">
                {m.draw}
              </svg>
              <p class="readout">
                <span class="name">{m.name}</span> · <span class="effect">{m.reads}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
