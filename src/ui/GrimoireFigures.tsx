/**
 * The Grimoire's drawings (#677): for each page one of what it explains, made
 * of the map's own marks. Most are a piece of the map with a number on each
 * thing the lines under it tell of (`Badge`); a page of things that don't
 * stand together has one beside each line instead (`linePictures`).
 */
import type { ComponentChildren } from 'preact';
import { buildingOf, levelOf, PLANET_SYMBOL, PLANETS, shellOf, buildingsHere, metMagic, type GameState, type Shell } from '../engine/engine';
import { ClassGrain } from './classArt';
import { Demon } from './demonArt';
import { HuskFlight } from './FrontMarks';
import { Acted, BeelineEnd, BeelineLine, Bite, Rings, TimeLeft, Traces, Walls } from './frontArt';
import { AcornFigure, JellyMark } from './goodsArt';
import { at, Badge, Board, EDGE } from './grimoireBoard';
import { castesMet, demonsHere, heroesMet, TOLD_CLASSES, type WordedPage } from './grimoireWords';
import { Portrait } from './heroArt';
import { CrossroadsMark, HiveCell } from './HiveCell';
import { BeeFigure, LevelMark, Sign } from './mapArt';
import type { Caste } from './marks';
import { Flower } from './pollenArt';
import { ThornLine } from './Thorns';
import { capitalise } from './words';
import { WorkGround } from './workArt';

/** One bee mark, off the middle of what it is drawn in. */
const Bee = ({ caste, x = 0, y = 0 }: { caste: Caste; x?: number; y?: number }) => (
  <g class={`bee ${caste} t10`} transform={`translate(${x} ${y})`}>
    <BeeFigure caste={caste} tier={10} />
  </g>
);

/** Soldiers in a line at the right-hand edge of the cell `key`. */
const Line = ({ on }: { on: string }) => {
  const { x, y } = at(on);
  return (
    <g class="line">
      {[-3.6, 0, 3.6].map((dy) => (
        <Bee key={dy} caste="soldier" x={x + EDGE / 2 - 2.6} y={y + dy} />
      ))}
    </g>
  );
};

/** A struck cell's marks: what is left of its hold, and how fast it falls. */
const Struck = ({ seconds }: { seconds?: number }) => (
  <>
    <Traces hold={0.64} rings={2} />
    <Rings lit={2} />
    {seconds !== undefined && <TimeLeft seconds={seconds} />}
  </>
);

function TheMap({ shell }: { shell: Shell }) {
  return (
    <Board
      shell={shell}
      rows={['hhh.....', 'Hhh...X', 'hhh.....']}
      on={{ '1,0': { children: <LevelMark level={7} /> }, '1,1': { children: <LevelMark level={2} /> }, '1,2': { children: <LevelMark level={4} /> }, '3,1': { children: <Struck seconds={160} /> }, '4,0': { yield: 4 }, '5,2': { yield: 8 } }}
    >
      <Line on="2,1" />
      <Badge of={1} on="0,1" dx={-7} />
      <Badge of={2} on="1,0" />
      <Badge of={3} on="5,0" />
      <Badge of={4} on="6,1" />
      <Badge of={5} on="3,1" />
      <Badge of={6} on="5,2" dx={EDGE / 2} dy={0} />
    </Board>
  );
}

function BeesAndBuildings({ shell, state }: { shell: Shell; state: GameState }) {
  const met = castesMet(state);
  const has = (kind: (typeof met)[number]) => met.includes(kind);
  const n = (kind: (typeof met)[number]) => met.indexOf(kind) + 1;
  return (
    <Board
      shell={shell}
      rows={['hhh....', 'Hhh...', 'hhh....']}
      on={{
        '1,0': { children: [<Bee key="a" caste="worker" x={-3.4} />, <Bee key="b" caste="worker" x={3.4} />] },
        '0,1': { children: <Bee caste="nurse" x={5.4} y={3.4} /> },
        '1,2': { children: [<Bee key="b" caste="builder" y={-1.6} />, <LevelMark key="l" level={3} next={0.5} />] },
        '3,1': { children: <Struck /> },
        ...(has('chandlery') ? { '2,0': { children: [<Walls key="w" full={2} part={0.5} holds={3} />, <Bee key="c" caste="chandler" />] } } : {}),
        ...(has('shrine') ? { '3,2': { children: [<Traces key="t" hold={0.8} rings={1} />, <Rings key="r" lit={1} />, <Bee key="m" caste="melissa" />] } } : {}),
        ...(has('dance floor') ? { '4,0': { children: [<g key="f" transform="translate(-2.4 1)"><Flower reach="worked" /></g>, <Bee key="s" caste="scout" x={4} y={-2.4} />] } } : {}),
      }}
    >
      <Line on="2,1" />
      <Badge of={n('heart')} on="1,0" dx={-7} />
      <Badge of={n('nursery')} on="0,1" dx={-6.5} />
      <Badge of={n('lodge')} on="1,2" dx={-7} dy={6} />
      <Badge of={n('armoury')} on="2,1" dx={-1.5} dy={0} />
      {has('chandlery') && <Badge of={n('chandlery')} on="2,0" dx={-7} />}
      {has('shrine') && <Badge of={n('shrine')} on="3,2" />}
      {has('dance floor') && <Badge of={n('dance floor')} on="4,0" dx={-7} />}
    </Board>
  );
}

function Orders({ shell }: { shell: Shell }) {
  const line = ['3,1', '4,1', '4,2', '5,2'];
  return (
    <Board shell={shell} rows={['hhh.....', 'Hhh...X', 'hhh.....']} on={{ '3,0': { children: <Struck /> }, '4,0': { yield: 4, reached: true }, '5,2': { children: <BeelineEnd ghost /> } }}>
      <BeelineLine ghost from="2,1" cells={line} taken={line.map(() => false)} at={at} />
      <Badge of={1} on="3,0" dx={-6.5} />
      <Badge of={2} on="4,0" dx={EDGE / 2} dy={-1} />
      <Badge of={3} on="6,1" />
      <Badge of={4} on="4,2" dx={-3} dy={8} />
    </Board>
  );
}

function Wax({ shell }: { shell: Shell }) {
  const past = at('4,1');
  return (
    <Board shell={shell} rows={['hhh.....', 'Hhh...X', 'hhh.....']} on={{ '2,0': { children: <Walls full={2} part={null} holds={3} /> }, '2,1': { children: <Bite edge={0} falls /> }, '2,2': { children: <Walls full={3} part={null} holds={3} /> } }}>
      <g transform={`translate(${past.x + EDGE / 2} ${past.y}) rotate(-90)`}>
        <ThornLine edges={[{ at: '', over: 'shell', notched: false }]} ghost />
      </g>
      <HuskFlight from={at('6,1')} to={at('2,1')} along={0.5} />
      <Badge of={1} on="6,1" dx={9.5} dy={-6.5} />
      <Badge of={2} on="4,1" dx={-3} dy={12} />
      <Badge of={3} on="2,0" dx={-6} dy={-5} />
      <Badge of={4} on="2,1" dx={-10} dy={0} />
      <Badge of={5} on="5,1" dx={-3} dy={-5} />
    </Board>
  );
}

function PollenAndAbilities({ shell }: { shell: Shell }) {
  return (
    <Board
      shell={shell}
      rows={['hhh.....  ', 'Hhh....  h', 'hhh.....  ']}
      on={{
        '6,0': { children: <Flower reach="far" /> },
        '5,2': { children: <Flower reach="near" /> },
        '3,1': { children: [<g key="f" transform="translate(-2 1)"><Flower reach="worked" /></g>, <Bee key="s" caste="scout" x={4.2} y={-2.6} />] },
        '9,1': { children: <g class="building"><Sign kind="armoury" /></g> },
      }}
    >
      <Badge of={1} on="6,0" />
      <Badge of={2} on="5,2" />
      <Badge of={3} on="3,1" dx={-7} />
      <Badge of={4} on="9,1" />
    </Board>
  );
}

/** The seven planets as they stand: each one's level, and the building it makes stronger, once met. */
function Planets({ state }: { state: GameState }) {
  const here = buildingsHere(state);
  return (
    <ul class="planet-table" aria-label="Planets, their buildings and levels">
      {PLANETS.map((p) => {
        const kind = buildingOf(p);
        return (
          <li key={p}>
            <span class="planet-sign" aria-hidden="true">
              {PLANET_SYMBOL[p]}
            </span>
            <span>{p}</span>
            <b>
              <span class="visually-hidden">level </span>
              {levelOf(state, p)}
            </b>
            <span class="planet-building">{here.includes(kind) ? capitalise(kind) : ''}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** The page's one drawing; null where each line has its own. */
export function figureOf(page: WordedPage, state: GameState): ComponentChildren {
  const shell = shellOf(state);
  switch (page) {
    case 'The map':
      return <TheMap shell={shell} />;
    case 'Bees and buildings':
      return <BeesAndBuildings shell={shell} state={state} />;
    case 'Orders':
      return <Orders shell={shell} />;
    case 'Wax and unrest':
      return <Wax shell={shell} />;
    case 'Pollen and abilities':
      return <PollenAndAbilities shell={shell} />;
    case 'Planets and habits':
      return <Planets state={state} />;
    default:
      return null;
  }
}

/** The drawing beside each of the page's lines, in their order; none where the page has one for all of them. */
export function linePictures(page: WordedPage, state: GameState): readonly ComponentChildren[] {
  const shell = shellOf(state);
  const one = (mark: string, on: Parameters<typeof Board>[0]['on'] = {}) => <Board shell={shell} rows={[mark]} on={on} />;
  switch (page) {
    case 'How it plays':
      return [
        <Board key="focus" shell={shell} rows={['hh...', 'H..X', 'hh...']} on={{ '1,1': { children: <Struck /> } }}><Line on="0,1" /></Board>,
        <Board key="tend" shell={shell} rows={['hhh..', 'HhhX', 'hhh..']} on={{ '1,0': { children: <LevelMark level={3} /> }, '2,0': { children: <LevelMark level={1} /> }, '1,1': { children: <LevelMark level={2} /> }, '1,2': { children: <LevelMark level={2} /> } }} />,
        <Board key="fall" shell={shell} rows={['hhh..', 'Hhhx', 'hhhh.']} />,
      ];
    case 'Ground and demons':
      return [...(metMagic(state) ? TOLD_CLASSES.map((ground) => one('.', { '0,0': { children: <ClassGrain ground={ground} /> } })) : []), ...demonsHere(state).map((kind) => one('.', { '0,0': { depth: 0.5, children: <Demon kind={kind} ghost /> } }))];
    case 'Combs and Works':
      return [
        one('h', { '0,0': { yield: 4 } }),
        one('h', { '0,0': { yield: 4, comb: 2 } }),
        one('h', { '0,0': { children: <WorkGround kind="spire" built={1} id="page-work" /> } }),
        one('h', { '0,0': { children: <WorkGround kind="spire" built={0.4} id="page-work-under-way" /> } }),
      ];
    case 'Heroes':
      return [...heroesMet(state).map((hero) => <Portrait key={hero} hero={hero} id="page" />), one('h', { '0,0': { children: <Acted /> } })];
    case 'The crossroads':
      return [
        <CrossroadsMark key="post" />,
        <HiveCell key="hive" state={state} />,
        <svg key="oak" class="map-key" viewBox="-13 -13 26 26" aria-hidden="true"><AcornFigure at={0} /></svg>,
        <JellyMark key="jelly" />,
      ];
    default:
      return [];
  }
}
