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
import { CLASSES, PLANET_SYMBOL, planetOf, shellOf, SHELLS, TUNING, type BuildingKind, type CellClass, type DemonKind, type GameState, type Shell, type Yield } from '../engine/engine';
import { StrikeArrow } from './Arrows';
import { ClassGrain } from './classArt';
import { turnsLine } from './classWords';
import { COUNT_IN, Due, EdgeCount, HuskFlight } from './FrontMarks';
import { Bite, ChangeRing, Demon, Opened, PencilRing, Picked, BeelineEnd, BeelineLine, Reliquary, Traces, Walls } from './frontArt';
import { MAP_PLATE, type Page } from './grimoireEntries';
import { BeeFigure, Building, Comb, Drops, fullOn, hex, HiveHeart, LevelMark, NUMBER_Y, ShellHeart } from './mapArt';
import { tierAt, type Caste, type Tier } from './marks';
import { HeartHatching } from './NextBee';
import { heartFill, lookOf, shellDark, shellFill } from './sigils';
import { capitalise } from './words';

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
  /** Her ground's depth, 0 to 1. */
  depth?: number;
  yield?: Yield;
  /** The Heart (painted) on the hive's, her heart (her darkest) on hers. */
  heart?: boolean;
  /** Which cell of the figure, from the left. */
  at?: number;
  hue: string;
  children?: ComponentChildren;
}

/** One cell's ground and what is drawn on it, the hive's or hers, as the map lays them. */
function Cell({ held = false, depth = 0, yield: y = 1, heart = false, at = 0, hue, children }: CellProps) {
  const fill = held ? undefined : heart ? heartFill(hue) : shellFill(hue, depth);
  return (
    <g transform={at === 0 ? undefined : `translate(${at * BOX} 0)`}>
      <g class={held ? (heart ? 'ground comb painted' : 'ground comb') : 'ground mass'}>
        <polygon points={MASS} style={fill === undefined ? undefined : { fill }} />
      </g>
      <g class={held ? 'cell held' : 'cell shell'}>
        <Drops yield={y} />
        {children}
      </g>
    </g>
  );
}

const KIND_NAME: Readonly<Record<BuildingKind, string>> = { heart: 'Heart', nursery: 'Nursery', lodge: 'Lodge', armoury: 'Armoury', chandlery: 'Chandlery', shrine: 'Shrine' };
const KIND_OF: Readonly<Partial<Record<Page, BuildingKind>>> = { Nursery: 'nursery', Lodge: 'lodge', Armoury: 'armoury', Chandlery: 'chandlery', Shrine: 'shrine' };
const DEMONS: readonly { kind: DemonKind; name: string; reads: string }[] = [
  { kind: 'malphas', name: 'Malphas', reads: 'a solid block' },
  { kind: 'bael', name: 'Bael', reads: 'two brackets, a narrow gate' },
  { kind: 'buer', name: 'Buer', reads: 'a cross in a dotted ring' },
];
/** The shells' own demons, each its mark on its own page (spec 02, The shells' demons); a reaching one also asleep, faint. */
const OWN_DEMONS: Readonly<Partial<Record<Page, { kind: DemonKind; reads: string; sleeps: boolean }>>> = {
  Vepar: { kind: 'vepar', reads: 'a crescent', sleeps: false },
  Amdusias: { kind: 'amdusias', reads: 'two chevrons rising', sleeps: false },
  Valefor: { kind: 'valefor', reads: 'a deposit’s hexagon struck through', sleeps: true },
  Focalor: { kind: 'focalor', reads: 'a six-armed star', sleeps: false },
  Halphas: { kind: 'halphas', reads: 'a husk’s dart in a ring', sleeps: true },
  Raum: { kind: 'raum', reads: 'a wedge pressed on a bar', sleeps: true },
  Vinea: { kind: 'vinea', reads: 'three walls, the middle broken', sleeps: false },
};
/** What each class of ground is drawn as (`ClassGrain`). */
const GRAIN_READS: Readonly<Record<CellClass, string>> = {
  plain: 'bare ground',
  stone: 'courses of brick',
  veiled: 'a veil of dots',
  bulwark: 'heavy brick, dots at its foot',
  shrouded: 'heavy dots, brick at its foot',
  guarded: 'brick above, dots below',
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

/** The levels the Cell page draws: one of each mark, and all but the last together. */
const LEVELS_SHOWN = [3, 7, 12, 60];

/** The levels a kind's page draws its bars at: short ones, a long one, and both. */
const SHOWN = [3, 5, 12];

/** A building kind's page: its mark, at a few levels. */
const kindMark = (kind: BuildingKind, hue: string): Mark => ({
  name: KIND_NAME[kind],
  reads: `${PLANET_SYMBOL[planetOf(kind)]}, its planet’s symbol, in ink · under it a short bar for each level, a long one for each five · here at 3, 5 and 12`,
  cells: SHOWN.length,
  draw: SHOWN.map((level, i) => (
    <Cell key={level} held at={i} hue={hue}>
      <Building kind={kind} level={level} ghost />
    </Cell>
  )),
});

/** The marks `page` explains in `state`, in the order it draws them; none for a page of something the map does not draw. */
export function marksOf(page: Page, state: GameState): readonly Mark[] {
  const shell = shellOf(state);
  const look = lookOf(shell);
  const hue = look.hue;
  const kind = KIND_OF[page];
  if (page === 'Comb')
    return [
      {
        name: 'Comb',
        reads: 'three cells of honeycomb in ink, on a deposit · under it a short bar for each level, a long one for each five',
        cells: 3,
        draw: [1, 2, 3].map((level, i) => (
          <Cell key={level} held at={i} hue={hue}>
            <Comb level={level} full={fullOn(4)} ghost />
          </Cell>
        )),
      },
      {
        name: 'Its cells',
        reads: 'filled with the deposit’s honey · two on ×4, three on ×8, in place of the drops',
        cells: 2,
        draw: ([4, 8] as const).map((y, i) => (
          <Cell key={y} held at={i} hue={hue}>
            <Comb level={1} full={fullOn(y)} ghost />
          </Cell>
        )),
      },
      {
        name: 'On her ground',
        reads: 'dashed, with no bars · it keeps its level for the hive’s return',
        draw: (
          <Cell hue={hue}>
            <Comb level={1} full={fullOn(4)} lost ghost />
          </Cell>
        ),
      },
    ];
  if (kind === 'shrine')
    return [
      kindMark(kind, hue),
      { name: 'Melissa', reads: 'a crescent', draw: <Cell held hue={hue}>{bee('melissa')}</Cell> },
      { name: 'Magic on a cell', reads: 'the inner line in dashes, after the strike’s · it needs no soldier beside the cell', draw: <Cell hue={hue}><Traces strike={0.3} magic={0.4} recovery={0.45} hold={0.64} /></Cell> },
      { name: 'A cell worn open', reads: 'honey all the way round, her class gone from it · the hive takes it as soon as it touches it', draw: <Cell hue={hue}><Opened /></Cell> },
    ];
  if (kind) return [kindMark(kind, hue), ...(kind === 'chandlery' ? [{ name: 'Chandler', reads: 'a taper', draw: <Cell held hue={hue}>{bee('chandler')}</Cell> }] : [])];
  const named = SHELLS.find((s) => s.name === page);
  if (named) return [shellMark(named)];
  switch (page) {
    case MAP_PLATE:
      return [
        { name: 'The hive’s ground', reads: 'flat honey', draw: <Cell held hue={hue} /> },
        { name: `${shell.name}’s ground`, reads: 'her own hue', draw: <Cell hue={hue} /> },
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
      const her = (key: string, mark?: ComponentChildren) => <g key={key} transform={`translate(${at(key).x} 0)`}><Cell hue={hue}>{mark}</Cell></g>;
      const reads = 'one line from the hive’s ground through its cells to a pennant on the last · thin and faint through a cell taken · dashed, with the pennant, while the aim is not the beeline';
      return [{ name: 'Beeline', reads, cells: (2 * EDGE) / BOX + 1, draw: [<Cell key="h" held hue={hue} />, her('a'), her('b', <BeelineEnd ghost />), <BeelineLine key="l" ghost from="h" cells={['a', 'b']} taken={[false, false]} at={at} />] }];
    }
    case 'Front':
      return [
        {
          name: 'A struck cell',
          reads: 'two lines along the hexagon · outer: the hold left · inner: the strike, with a tick where her recovery stands; past the tick the cell is falling',
          draw: <Cell hue={hue}><Traces strike={0.7} magic={0} recovery={0.45} hold={0.64} /></Cell>,
        },
        {
          name: 'Time left',
          reads: 'written in a struck cell while it is falling',
          draw: (
            <Cell hue={hue}>
              <Traces strike={0.7} magic={0} recovery={0.45} hold={0.3} />
              <text class="number falls" y={NUMBER_Y}>
                2:40
              </text>
            </Cell>
          ),
        },
        {
          name: 'Soldiers at an edge',
          reads: 'a line of darts on the hive’s side of the edge they strike across, pointing in · the line leans across in a slow wave while it strikes',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <g key="l" class="line">{[-3.6, 0, 3.6].map((y) => bee('soldier', 10, EDGE / 2 - 2.6, y))}</g>],
        },
        {
          name: 'Soldiers striking / the edge’s places',
          reads: 'written just inside her cell, behind an edge struck across with places free',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <EdgeCount key="e" x={EDGE / 2 + COUNT_IN} y={0} soldiers={2} places={TUNING.places.soldiers} />],
        },
        {
          name: 'Pointed at',
          reads: 'an arrow across each edge striking the cell · heavier for more soldiers · it takes the count’s place',
          cells: EDGE / BOX + 1,
          draw: [...pair(hue), <g key="a" class="arrows"><StrikeArrow from={{ x: 0, y: 0 }} to={{ x: EDGE, y: 0 }} soldiers={3} /></g>],
        },
      ];
    case 'Deposit':
      return ([4, 8] as const).map((y) => ({ name: `×${y}`, reads: `${y === 4 ? 'two' : 'three'} small hexagons at the head of the cell`, draw: <Cell held yield={y} hue={hue} /> }));
    case 'Building':
      return [{ name: 'A building stopped', reads: 'its mark faint on her ground, with no bars', draw: <Cell hue={hue}><Building kind="nursery" stopped ghost /></Cell> }];
    case 'Wax':
      return [
        { name: 'A wall', reads: 'one side of the hexagon inked thick, counted clockwise from the top', draw: <Cell held hue={hue}><Walls full={2} part={null} holds={2} /></Cell> },
        { name: 'A wall the cell could hold', reads: 'that side dotted', draw: <Cell held hue={hue}><Walls full={1} part={null} holds={TUNING.wax.walls} /></Cell> },
        { name: 'A wall being laid', reads: 'that side thin · the wax laid so far inked along it', draw: <Cell held hue={hue}><Walls full={1} part={0.55} holds={TUNING.wax.walls} /></Cell> },
      ];
    case 'Raid':
      return [
        { name: 'Struck by her next raid', reads: 'a notch in her hue · a wall there stands the husk', draw: <Cell held hue={hue}><Walls full={1} part={null} holds={1} /><Bite edge={0} /></Cell> },
        { name: 'Falls to her next raid', reads: 'the notch filled · no wall stands', draw: <Cell held hue={hue}><Bite edge={0} falls /></Cell> },
        { name: 'Alarm', reads: 'ticks round her sigil · the steps reached inked heavy', draw: <Cell heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} alarm={{ steps: 6, of: 15 }} /></Cell> },
        {
          name: 'Time to her next raid',
          reads: 'written in her heart',
          draw: [
            <Cell key="c" heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} alarm={{ steps: 6, of: 15 }} /></Cell>,
            <g key="d" class="cell shell"><Due x={0} y={0} due={42} named={false} /></g>,
          ],
        },
      ];
    case 'Husk':
      return [
        {
          name: 'A husk',
          reads: 'a dart in her hue on a dotted path · a ring in her hue round the cell it flies at',
          cells: FLIGHT / BOX + 1,
          draw: [
            <Cell key="from" heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell>,
            <g key="to" transform={`translate(${FLIGHT} 0)`}>
              <Cell held hue={hue}><Walls full={1} part={null} holds={1} /></Cell>
            </g>,
            <HuskFlight key="husk" from={{ x: 0, y: 0 }} to={{ x: FLIGHT, y: 0 }} along={0.55} />,
          ],
        },
      ];
    case 'Shell':
      return [
        { name: 'Her ground', reads: 'her hue · darker with depth', cells: 2, draw: [0, 1].map((depth) => <Cell key={depth} depth={depth} at={depth} hue={hue} />) },
        { name: 'Her heart', reads: 'her darkest cell · her sigil on it', draw: <Cell heart hue={hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell> },
        // A heart taken is drawn once one has been.
        ...(state.ladder.defeats.length > 0 ? [{ name: 'Her heart, taken', reads: 'her sigil in ink on the hive’s honey', draw: <Cell held hue={hue}><ShellHeart strokes={look.sigil} fallen /></Cell> }] : []),
      ];
    case 'Class':
      return CLASSES.map((ground) => ({ name: capitalise(ground), reads: `${GRAIN_READS[ground]} · ${turnsLine(ground)}`, draw: <Cell hue={hue}><ClassGrain ground={ground} /></Cell> }));
    case 'Demon':
      return DEMONS.map(({ kind, name, reads }) => ({ name, reads, draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} ghost /></Cell> }));
    case 'Vepar':
    case 'Amdusias':
    case 'Valefor':
    case 'Focalor':
    case 'Halphas':
    case 'Raum':
    case 'Vinea': {
      const { kind, reads, sleeps } = OWN_DEMONS[page]!;
      const own = [{ name: page, reads, draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} ghost /></Cell> }];
      return sleeps ? [...own, { name: `${page}, asleep`, reads: 'its mark, faint', draw: <Cell depth={0.5} hue={hue}><Demon kind={kind} asleep ghost /></Cell> }] : own;
    }
    case 'Reliquary':
      return [
        { name: 'Reliquary', reads: 'a filled lozenge · pays royal jelly', draw: <Cell depth={0.5} hue={hue}><Reliquary pays="jelly" ghost /></Cell> },
        { name: 'Reliquary, taken before', reads: 'a lozenge in outline · pays honey', draw: <Cell depth={0.5} hue={hue}><Reliquary pays="honey" ghost /></Cell> },
      ];
    default:
      return [];
  }
}

/** How far apart two cells that share an edge stand, and a husk's flight in its figure. */
const EDGE = 10 * Math.sqrt(3);
const FLIGHT = 40;

/** A cell of the hive's and a cell of hers across one edge: the ground of the Front page's figures. */
const pair = (hue: string) => [
  <Cell key="h" held hue={hue} />,
  <g key="s" transform={`translate(${EDGE} 0)`}>
    <Cell hue={hue} />
  </g>,
];

/** A named shell's page: her heart, in her own hue with her own sigil. */
function shellMark(shell: Shell): Mark {
  const look = lookOf(shell);
  return { name: `${shell.name}’s heart`, reads: 'her sigil, in her hue', draw: <g style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue) }}><Cell heart hue={look.hue}><ShellHeart strokes={look.sigil} fallen={false} /></Cell></g> };
}

/** A page's marks under their caption: each a drawing and its line. Nothing for a page with none. */
export function Marks({ page, state }: { page: Page; state: GameState }) {
  const marks = marksOf(page, state);
  if (marks.length === 0) return null;
  const hue = lookOf(shellOf(state)).hue;
  return (
    <section class="entry-marks map-key" aria-label="On the map" style={{ '--shell': hue, '--shell-dark': shellDark(hue), '--widest': Math.max(...marks.map((m) => m.cells ?? 1)) }}>
      <h5>On the map</h5>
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
