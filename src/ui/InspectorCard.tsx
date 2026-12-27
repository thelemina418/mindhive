/**
 * The Inspector's card as drawn (ADR 0025, The Inspector is a card; #382,
 * #569): at its left a plate in the side's colour with the side's one symbol;
 * then four groups, side by side where the map's foot is wide and one under
 * another where it is not:
 *
 *   who     the heading with its note, whose the cell is and its depth, the
 *           shell's class of ground, what a demon does, and what may be done;
 *   main    the lead over its bar, and what decides it: on the shell's cell
 *           the sum of what wears it, on a held one its walls and its honey;
 *   bees    each caste there by its map mark, its places on a bar, and those
 *           crowding in a column of their own;
 *   says    what is happening to the cell, a line each.
 *
 * The plate, the bars and the marks are drawing only: the words beside them
 * say the same (`inspect.ts`).
 */
import type { ComponentChildren } from 'preact';
import { D, fmt } from '../engine/num';
import { CasteMark } from './CasteMark';
import type { Readout, Row } from './inspect';
import { crowding, type Crew, type Sum, type Walls } from './inspectWork';

/** What a card's plate shows: the shell's sigil's strokes, or the Heart's ring and dot (on honey for the hive's cells, on paint for the Heart). */
export type Mark = { readonly side: 'shell'; readonly sigil: readonly string[] } | { readonly side: 'hive' | 'heart' };

/** The side's symbol in a 100-unit box: the shell's sigil in line, or the Heart's ring and dot. */
function Symbol({ mark }: { mark: Mark }) {
  return (
    <svg viewBox="-50 -50 100 100" fill="none" stroke="currentColor" stroke-width={6} stroke-linecap="round" stroke-linejoin="round" focusable="false">
      {mark.side === 'shell' ? (
        mark.sigil.map((d, i) => <path key={i} d={d} />)
      ) : (
        <>
          <circle r={30} />
          <circle r={8} fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/** A line's parts with ` · ` between them, each part unbroken. */
function Parts({ parts }: { parts: readonly string[] }) {
  return (
    <>
      {parts.map((part, i) => (
        <span key={i} class="part">
          {i > 0 && <span class="dot"> · </span>}
          <span data-part>{part}</span>
        </span>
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
  return (
    <>
      <div class="plate" aria-hidden="true">
        <Symbol mark={mark} />
      </div>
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
          <Rows of="inspector-facts" rows={r.more ? [...r.facts, r.more] : r.facts} />
        </div>
        <div class="inspector-bees-group">
          <Bees crews={r.crews} />
        </div>
        <Rows of="inspector-says" rows={r.says} />
      </div>
    </>
  );
}
