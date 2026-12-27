/**
 * The Inspector's card as drawn (ADR 0025, The Inspector is a card; #382,
 * #569): at its left a cell in the side's colour with the side's emblem
 * (#571); then four groups, side by side where the map's foot is wide and one under
 * another where it is not:
 *
 *   who     the heading with its note, whose the cell is and its depth, the
 *           shell's class of ground, the Heart's Queen powers, what a demon does, and what may be done;
 *   main    the lead over its bar, and what decides it: on the shell's cell
 *           the sum of what wears it, on a held one its walls and its honey;
 *   bees    each caste there by its map mark, its places on a bar, and those
 *           crowding in a column of their own;
 *   says    what is happening to the cell, a line each.
 *
 * The emblem, the bars and the marks are drawing only: the words beside them
 * say the same (`inspect.ts`).
 */
import { Fragment, type ComponentChildren } from 'preact';
import type { HeroId } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { CasteMark } from './CasteMark';
import { CELL, EmblemMark } from './heroArt';
import type { Readout, Row } from './inspect';
import { crowding, type Crew, type Sum, type Walls } from './inspectWork';

/** Whose emblem a card shows: the shell's sigil's strokes on its hue; on honey the Hero that leads the hive, or with none the Heart's ring and dot; and those on paint for the Heart itself. */
export type Mark = { readonly side: 'shell'; readonly sigil: readonly string[] } | { readonly side: 'hive'; readonly hero: HeroId | null } | { readonly side: 'heart' };

/** The cell and the emblem in it. Sigils and Heroes' emblems reach past 50 units, so they are drawn at a scale that keeps every stroke inside the cell's edges. */
function CellEmblem({ mark }: { mark: Mark }) {
  return (
    <svg class="cell-emblem" viewBox="-45.5 -52.5 91 105" aria-hidden="true" focusable="false">
      <path class="cell" d={CELL} />
      {mark.side === 'shell' ? (
        <g class="line" transform="scale(.66)">
          {mark.sigil.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ) : mark.side === 'hive' && mark.hero !== null ? (
        <g transform="scale(.8)">
          <EmblemMark hero={mark.hero} />
        </g>
      ) : (
        <g class="line" transform="scale(.66)">
          <circle r={34} />
          <circle class="dot" r={9} />
        </g>
      )}
    </svg>
  );
}

/** A line's parts with ` · ` between them, each part unbroken, the line breaking after a dot. */
function Parts({ parts }: { parts: readonly string[] }) {
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <span class="part">
            <span data-part>{part}</span>
            {i < parts.length - 1 && ' ·'}
          </span>
          {i < parts.length - 1 && ' '}
        </Fragment>
      ))}
    </>
  );
}

/** How full something is, 0 to 1, as a bar. */
export function Meter({ fill }: { fill: number }) {
  return (
    <div class="meter" aria-hidden="true">
      <i style={{ width: `${(fill * 100).toFixed(1)}%` }} />
    </div>
  );
}

/** Labels and their values, a line each. */
function Rows({ of, rows }: { of: string; rows: readonly Row[] }) {
  if (rows.length === 0) return null;
  return (
    <dl class={of}>
      {rows.map((f) => (
        <div key={f.label} class="fact">
          <dt>{f.label}</dt> {f.value !== '' && <dd>{f.value}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** The sum written out: each term its number over its name, then under them what is left, the largest figure of the card, and what comes of that. */
function SumOf({ sum }: { sum: Sum }) {
  return (
    <div class="inspector-sum" data-idle={sum.idle || undefined}>
      <p class="terms">
        {sum.terms.map((t) => (
          <span key={t.label} class="term">
            {t.sign !== '' && <span class="sign">{t.sign}</span>}
            <span class="number">{t.value}</span>
            <span class="of">
              {t.caste && <CasteMark mark={t.caste} />}
              {t.label}
            </span>
          </span>
        ))}
      </p>
      <p class="net">
        <span class="sign">=</span> <b>{sum.net}</b> <span class="then">{sum.comes}</span>
        {sum.time !== '' && <b class="time"> {sum.time}</b>}
      </p>
    </div>
  );
}

/** The castes at the cell: mark and name, the places taken as a bar with their count, and those crowding past them. */
function Bees({ crews }: { crews: readonly Crew[] }) {
  if (crews.length === 0) return null;
  return (
    <table class="inspector-bees">
      <thead>
        <tr>
          <th scope="col">Bees</th>
          <th scope="col">Places</th>
          <th scope="col">Crowding</th>
        </tr>
      </thead>
      <tbody>
        {crews.map((c) => {
          const over = crowding(c);
          return (
            <tr key={c.name} data-caste={c.caste}>
              <th scope="row">
                <CasteMark mark={c.caste} />
                <span class="caste-name">{c.name}</span>
              </th>
              <td class="count">
                {c.places !== null && (
                  <span class="places" aria-hidden="true">
                    <i style={{ width: `${((100 * (c.n - over)) / Math.max(1, c.places)).toFixed(1)}%` }} />
                  </span>
                )}
                <span class="number">{c.places === null ? fmt(D(c.n)) : `${c.n - over}/${c.places}`}</span>
              </td>
              <td class="crowd">{over > 0 ? fmt(D(over)) : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** A held cell's walls: one block a wall, whole or as much of it as is laid. */
function WallsOf({ walls: w }: { walls: Walls }) {
  return (
    <div class="inspector-walls">
      <p class="lab">
        <span class="label">Walls</span>
        {w.next !== null && <span class="beside">{w.next}</span>}
        <span class="value">{`${w.full}/${w.holds}`}</span>
      </p>
      <div class="blocks" aria-hidden="true">
        {Array.from({ length: w.holds }, (_, i) => (
          <Meter key={i} fill={i < w.full ? 1 : i === w.full ? w.part : 0} />
        ))}
      </div>
    </div>
  );
}

export function Card({ readout: r, mark, actions }: { readout: Readout; mark: Mark; actions?: ComponentChildren }) {
  // The Heart's second line is its Queen powers, the longest there is: it stands by the emblem, where there is room (#575).
  const powers = mark.side === 'heart' ? r.more : null;
  return (
    <>
      <CellEmblem mark={mark} />
      <div class="inspector-read">
        <div class="inspector-who">
          <div class="inspector-top">
            <p class="inspector-head">
              <span class="title">{r.title}</span>
              {r.note !== null && <span class="note">{r.note}</span>}
            </p>
            {actions}
          </div>
          <p class="inspector-under">
            <Parts parts={r.under} />
          </p>
          {r.ground !== undefined && <p class="inspector-ground">{r.ground}</p>}
          {r.rule !== undefined && <p class="inspector-rule">{r.rule}</p>}
          {powers && (
            <dl class="inspector-powers">
              <div class="fact">
                <dt>{powers.label}</dt>{' '}
                <dd>
                  <Parts parts={powers.value.split(' · ')} />
                </dd>
              </div>
            </dl>
          )}
        </div>
        <div class="inspector-main">
          <div class="inspector-lead">
            <p class="lab">
              <span class="label">{r.lead.label}</span>
              {r.lead.beside !== null && <span class="beside">{r.lead.beside}</span>}
              <span class="value">{r.lead.value}</span>
            </p>
            {r.lead.fill !== null && <Meter fill={r.lead.fill} />}
          </div>
          {r.sum && <SumOf sum={r.sum} />}
          {r.walls && <WallsOf walls={r.walls} />}
          <Rows of="inspector-facts" rows={r.more && !powers ? [...r.facts, r.more] : r.facts} />
        </div>
        <div class="inspector-bees-group">
          <Bees crews={r.crews} />
        </div>
        <Rows of="inspector-says" rows={r.says} />
      </div>
    </>
  );
}
