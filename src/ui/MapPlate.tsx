/**
 * The Grimoire's plate "The map" (#307): every mark the map draws, each a
 * small figure drawn through the map's own functions (`mapArt.tsx`) in the
 * shell's hue now, with a few plain words under it. The map itself carries no
 * legend; this is the key to it.
 */
import type { ComponentChildren } from 'preact';
import { BUILDING_KINDS, type BuildingKind, type Shell, type Yield } from '../engine/engine';
import { R } from './geometry';
import { BeeFigure, Building, hex, HiveHeart, Pits, ShellHeart, Walls } from './mapArt';
import { TIERS, type Caste } from './marks';
import { heartFill, lookOf, shellDark, shellFill } from './sigils';

const COMB = hex(0.88);
const MASS = hex(1);
/** Half a cell's width: where two cells side by side meet. */
const HALF = (R * Math.sqrt(3)) / 2;

/** One cell's ground and what is drawn on it, the hive's or hers. */
function Cell({ held, depth = 0, yield: y = 1, children, hue, heart = false }: { held: boolean; depth?: number; yield?: Yield; children?: ComponentChildren; hue: string; /** The Heart (painted) on the hive's, her heart (her darkest) on hers. */ heart?: boolean }) {
  const fill = heart ? heartFill(hue) : shellFill(hue, depth);
  return (
    <>
      {held ? (
        <polygon class={heart ? 'ground comb painted' : 'ground comb'} points={COMB} />
      ) : (
        <g class="ground mass">
          <polygon points={MASS} style={{ fill, stroke: fill }} />
        </g>
      )}
      <g class={held ? 'cell held' : 'cell shell'}>
        <Pits yield={y} />
        {children}
      </g>
    </>
  );
}

/** One figure: a drawing in a small box, and its words. */
function Figure({ wide = false, label, children }: { wide?: boolean; label: string; children: ComponentChildren }) {
  return (
    <figure>
      <svg viewBox={wide ? '-19 -11 38 22' : '-11 -11 22 22'} class={wide ? 'wide' : undefined} aria-hidden="true">
        {children}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** The front as two cells meet: the hive's at the left, hers at the right, her wall bitten by `teeth` of the hive's, the hive's wall by `pressed` of hers. */
function Front({ hue, teeth, pressed, share = 1 }: { hue: string; teeth: number; pressed: number; share?: number }) {
  return (
    <>
      <g transform={`translate(${-HALF} 0)`}>
        <Cell held hue={hue}>
          <Walls share={1} count={pressed} faces={[0]} />
        </Cell>
      </g>
      <g transform={`translate(${HALF} 0)`}>
        <Cell held={false} hue={hue}>
          <Walls share={share} count={teeth} faces={[3]} />
        </Cell>
      </g>
    </>
  );
}

/** The castes as the plate shows them, the workers first; each mark a little larger than on the map, to be read. */
const PLATE_CASTES: readonly Caste[] = ['worker', 'soldier', 'nurse'];
const CASTE_NAME: Readonly<Record<Caste, string>> = { worker: 'Worker', soldier: 'Soldier', nurse: 'Nurse' };
const KIND_NAME: Readonly<Record<BuildingKind, string>> = { nursery: 'Nursery', lodge: 'Lodge', armoury: 'Armoury', comb: 'Comb', chandlery: 'Chandlery', nectary: 'Nectary' };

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
  return (
    <div class="map-key" style={{ '--shell': hue, '--shell-dark': shellDark(hue) }}>
      <Row name="Ground">
        <Figure label="The hive’s">
          <Cell held hue={hue} />
        </Figure>
        <Figure label={`${shell.name}’s, shallow`}>
          <Cell held={false} hue={hue} />
        </Figure>
        <Figure label={`${shell.name}’s, deep`}>
          <Cell held={false} depth={1} hue={hue} />
        </Figure>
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
        <Figure label="Taken">
          <Cell held hue={hue}>
            <ShellHeart strokes={look.sigil} fallen />
          </Cell>
        </Figure>
      </Row>
      <Row name="The front">
        <Figure wide label="Struck · holds">
          <Front hue={hue} teeth={1} pressed={0} />
        </Figure>
        <Figure wide label="Falling slowly">
          <Front hue={hue} teeth={2} pressed={0} share={0.7} />
        </Figure>
        <Figure wide label="Falling">
          <Front hue={hue} teeth={3} pressed={0} share={0.35} />
        </Figure>
        <Figure wide label="The hive pressed">
          <Front hue={hue} teeth={0} pressed={2} />
        </Figure>
      </Row>
      <Row name="Buildings">
        {BUILDING_KINDS.map((kind) => (
          <Figure key={kind} label={KIND_NAME[kind]}>
            <Cell held hue={hue}>
              <Building kind={kind} ghost />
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
                <g key={tier} class={`bee ${caste} t${tier}`} transform={`translate(${(i - 1) * 5.2} 0) scale(1.4)`}>
                  <BeeFigure caste={caste} tier={tier} />
                </g>
              ))}
            </Cell>
          </Figure>
        ))}
      </Row>
    </div>
  );
}
