/**
 * The Grimoire's plate "The map" (#307; ADR 0024): every mark the map draws,
 * each a small figure drawn through the map's own functions (`mapArt.tsx`,
 * `frontArt.tsx`) in the shell's hue now, with a few plain words under it.
 * The map itself carries no legend; this is the key to it.
 */
import type { ComponentChildren } from 'preact';
import { BUILDING_KINDS, type BuildingKind, type EliteKind, type Shell, type Yield } from '../engine/engine';
import { Bite, Elite, PencilRing, Picked, Rally, Traces, Walls } from './frontArt';
import { BeeFigure, Building, Drops, hex, HiveHeart, NUMBER_Y, Pips, ShellHeart } from './mapArt';
import { TIERS, type Caste } from './marks';
import { heartFill, lookOf, shellDark, shellFill } from './sigils';

const MASS = hex(1);

/** One cell's ground and what is drawn on it, the hive's or hers. `cool` is a held cell far from the Heart's warmth. */
function Cell({ held, depth = 0, yield: y = 1, children, hue, heart = false, cool = false }: { held: boolean; depth?: number; yield?: Yield; children?: ComponentChildren; hue: string; /** The Heart (painted) on the hive's, her heart (her darkest) on hers. */ heart?: boolean; cool?: boolean }) {
  const fill = held ? (cool ? 'color-mix(in srgb, var(--honey) 55%, var(--on-her))' : undefined) : heart ? heartFill(hue) : shellFill(hue, depth);
  return (
    <>
      <g class={held ? (heart ? 'ground comb painted' : 'ground comb') : 'ground mass'}>
        <polygon points={MASS} style={fill === undefined ? undefined : { fill }} />
      </g>
      <g class={held ? 'cell held' : 'cell shell'}>
        <Drops yield={y} />
        {children}
      </g>
    </>
  );
}

/** One figure: a drawing in a small box, and its words. */
function Figure({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <figure>
      <svg viewBox="-13 -13 26 26" aria-hidden="true">
        {children}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** The castes as the plate shows them, the workers first; each mark a little larger than on the map, to be read. */
const PLATE_CASTES: readonly Caste[] = ['worker', 'builder', 'soldier', 'nurse'];
const CASTE_NAME: Readonly<Record<Caste, string>> = { worker: 'Worker', builder: 'Builder', soldier: 'Soldier', nurse: 'Nurse', champion: 'Champion', harrier: 'Harrying' };
const KIND_NAME: Readonly<Record<BuildingKind, string>> = { nursery: 'Nursery', lodge: 'Lodge', armoury: 'Armoury', comb: 'Comb', chandlery: 'Chandlery', nectary: 'Nectary' };
const ELITES: readonly EliteKind[] = ['stout', 'close', 'mending'];
const ELITE_NAME: Readonly<Record<EliteKind, string>> = { stout: 'Stout', close: 'Close', mending: 'Mending' };

/** A row of figures under its name. */
function Row({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <section class="plate-row" aria-label={name}>
      <h4>{name}</h4>
      <div class="plate-figures">{children}</div>
    </section>
  );
}

export function MapPlate({ shell }: { shell: Shell }) {
  const look = lookOf(shell);
  const hue = look.hue;
  const deep = shellFill(hue, 0.5);
  return (
    <div class="map-key" style={{ '--shell': hue, '--shell-dark': shellDark(hue) }}>
      <Row name="Ground">
        <Figure label="The hive’s, warm">
          <Cell held hue={hue} />
        </Figure>
        <Figure label="The hive’s, cool">
          <Cell held cool hue={hue} />
        </Figure>
        <Figure label={`${shell.name}’s, shallow`}>
          <Cell held={false} hue={hue} />
        </Figure>
        <Figure label={`${shell.name}’s, deep`}>
          <Cell held={false} depth={1} hue={hue} />
        </Figure>
      </Row>
      <Row name="Levels">
        {[1, 2, 3].map((level) => (
          <Figure key={level} label={`Level ${level}`}>
            <Cell held hue={hue}>
              <Pips level={level} />
            </Cell>
          </Figure>
        ))}
      </Row>
      <Row name="Deposits">
        <Figure label="×4">
          <Cell held yield={4} hue={hue} />
        </Figure>
        <Figure label="×8">
          <Cell held yield={8} hue={hue} />
        </Figure>
        <Figure label={`×8, ${shell.name}’s`}>
          <Cell held={false} yield={8} hue={hue} />
        </Figure>
      </Row>
      <Row name="Hearts">
        <Figure label="The Heart">
          <Cell held hue={hue} heart>
            <HiveHeart />
          </Cell>
        </Figure>
        <Figure label={`${shell.name}’s heart`}>
          <Cell held={false} hue={hue} heart>
            <ShellHeart strokes={look.sigil} fallen={false} />
          </Cell>
        </Figure>
        <Figure label="Her alarm · 6 of 15 · next husk">
          <Cell held={false} hue={hue} heart>
            <ShellHeart strokes={look.sigil} fallen={false} alarm={{ steps: 6, of: 15 }} />
            <text class="number due" y={6.5}>
              0:42
            </text>
          </Cell>
        </Figure>
        <Figure label="Taken">
          <Cell held hue={hue}>
            <ShellHeart strokes={look.sigil} fallen />
          </Cell>
        </Figure>
      </Row>
      <Row name="Walls">
        <Figure label="2 of 3 · warmth">
          <Cell held hue={hue}>
            <Walls full={2} filling={null} holds={3} />
            <text class="number warmth" y={NUMBER_Y}>
              0.70
            </text>
          </Cell>
        </Figure>
        <Figure label="A scaffold filling">
          <Cell held hue={hue}>
            <Walls full={2} filling={0.55} holds={3} />
          </Cell>
        </Figure>
        <Figure label="6 of 6">
          <Cell held hue={hue}>
            <Walls full={6} filling={null} holds={6} />
          </Cell>
        </Figure>
        <Figure label="Falls to the next husk">
          <Cell held hue={hue}>
            <Walls full={0} filling={0.4} holds={3} />
            <Bite edge={0} />
          </Cell>
        </Figure>
      </Row>
      <Row name="Elites">
        {ELITES.map((kind) => (
          <Figure key={kind} label={ELITE_NAME[kind]}>
            <Cell held={false} depth={0.5} hue={hue}>
              <Elite kind={kind} ghost />
            </Cell>
          </Figure>
        ))}
      </Row>
      <Row name="The front">
        <Figure label="Struck · falling">
          <Cell held={false} hue={hue}>
            <Traces strike={0.7} recovery={0.45} hold={0.64} />
            <text class="number falls" y={NUMBER_Y}>
              2:40
            </text>
          </Cell>
        </Figure>
        <Figure label="Struck · holding">
          <Cell held={false} hue={hue}>
            <Traces strike={0.4} recovery={0.6} hold={1} />
          </Cell>
        </Figure>
        <Figure label="Soldiers striking · may">
          <Cell held={false} hue={hue}>
            <g class="edge">
              <circle r={2.55} />
              <text class="number" y={0.1}>
                2/4
              </text>
            </g>
          </Cell>
        </Figure>
        <Figure label="Rally marker">
          <Cell held={false} hue={hue}>
            <Rally ghost />
          </Cell>
        </Figure>
        <Figure label="Husk">
          <Cell held={false} depth={0.5} hue={hue}>
            <g class="husk">
              <path class="case" d="M-6 3Q-1 -3 6 -2" />
              <path class="path" d="M-6 3Q-1 -3 6 -2" />
              <polygon class="dart" points="-1.5,-1.75 2.3,0 -1.5,1.75" transform="translate(1.5 -1.6) rotate(-8)" />
            </g>
          </Cell>
        </Figure>
      </Row>
      <Row name="Buildings · level 1 · 2 · 3">
        {BUILDING_KINDS.map((kind, i) => (
          <Figure key={kind} label={KIND_NAME[kind]}>
            <Cell held hue={hue}>
              <Building kind={kind} level={kind === 'comb' || kind === 'nectary' ? 1 : (i % 3) + 1} ghost />
            </Cell>
          </Figure>
        ))}
      </Row>
      <Row name="Sites">
        {BUILDING_KINDS.map((kind) => (
          <Figure key={kind} label={KIND_NAME[kind]}>
            <Cell held hue={hue}>
              <Building kind={kind} site ghost />
            </Cell>
          </Figure>
        ))}
        <Figure label={`On ${shell.name}’s ground`}>
          <Cell held={false} hue={hue}>
            <Building kind="armoury" site ghost />
          </Cell>
        </Figure>
      </Row>
      <Row name="Bees · 1 · 10 · 100">
        {PLATE_CASTES.map((caste) => (
          <Figure key={caste} label={CASTE_NAME[caste]}>
            <Cell held hue={hue}>
              {[...TIERS].reverse().map((tier, i) => (
                <g key={tier} class={`bee ${caste} t${tier}`} transform={`translate(${(i - 1) * 5.2 - 0.6} 0)`}>
                  <BeeFigure caste={caste} tier={tier} />
                </g>
              ))}
            </Cell>
          </Figure>
        ))}
        <Figure label={CASTE_NAME.champion}>
          <Cell held hue={hue}>
            {[-2.4, 2.4].map((x) => (
              <g key={x} class="bee champion t1" transform={`translate(${x} 0)`}>
                <BeeFigure caste="champion" tier={1} />
              </g>
            ))}
          </Cell>
        </Figure>
        <Figure label={CASTE_NAME.harrier}>
          <Cell held={false} depth={0.5} hue={hue}>
            {[-2, 2].map((y) => (
              <g key={y} class="bee harrier t10" transform={`translate(-5 ${y})`} style={{ fill: deep }}>
                <BeeFigure caste="harrier" tier={10} />
              </g>
            ))}
          </Cell>
        </Figure>
      </Row>
      <Row name="Singled out">
        <Figure label="Pointed at">
          <Cell held hue={hue} />
          <PencilRing />
        </Figure>
        <Figure label="Selected">
          <Cell held={false} hue={hue} />
          <Picked />
        </Figure>
      </Row>
    </div>
  );
}
