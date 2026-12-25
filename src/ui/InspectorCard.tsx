/**
 * The Inspector's card as drawn (ADR 0025, The Inspector is a card; #382):
 * at its left a plate in the side's colour with the side's one symbol, the
 * same symbol large and faint behind the card; the heading with its note,
 * and under it, small, whose the cell is, its depth and a short fact, on a
 * line of its own her class of ground, and on a demon's cell what it does; what
 * may be done there at the heading's right; the lead with its label and
 * numbers over its bar; at most four facts on one line; and the second line. The plate and the symbol behind are drawing only: the line under
 * the heading says the side in words (`inspect.ts`).
 */
import type { ComponentChildren } from 'preact';
import { PLANET_SYMBOL, type BuildingKind, type Planet } from '../engine/engine';
import type { Readout } from './inspect';
import { Sign } from './mapArt';

/** What a card's plate shows: her sigil's strokes, the Heart's ring and dot (on honey for the hive's cells, on paint for the Heart), a planet's symbol, or on a building's cell the building's own mark, faint where she has stopped it. */
export type Mark = { readonly side: 'hive' | 'shell'; readonly building: BuildingKind; readonly stopped: boolean } | { readonly side: 'shell'; readonly sigil: readonly string[] } | { readonly side: 'hive' | 'heart' } | { readonly side: 'planet'; readonly planet: Planet };

/** The side's symbol in a 100-unit box: her sigil in line, or the Heart's ring and dot. */
function Symbol({ mark, width }: { mark: Mark; width: number }) {
  if (mark.side === 'planet') return null;
  if ('building' in mark) {
    return (
      <svg class={mark.stopped ? 'stopped' : undefined} viewBox="-5 -5 10 10" fill="none" stroke="currentColor" stroke-width={width / 7} stroke-linecap="round" stroke-linejoin="round" focusable="false">
        <Sign kind={mark.building} />
      </svg>
    );
  }
  return (
    <svg viewBox="-50 -50 100 100" fill="none" stroke="currentColor" stroke-width={width} stroke-linecap="round" stroke-linejoin="round" focusable="false">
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

/** The plate at the card's left, and the same symbol behind the card. */
function Plates({ mark }: { mark: Mark }) {
  const sign = mark.side === 'planet' ? PLANET_SYMBOL[mark.planet] : null;
  return (
    <>
      <div class="plate" aria-hidden="true">
        {sign ?? <Symbol mark={mark} width={6} />}
      </div>
      <div class="ghost" aria-hidden="true">
        {sign ?? <Symbol mark={mark} width={7} />}
      </div>
    </>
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

export function Card({ readout: r, mark, actions }: { readout: Readout; mark: Mark; actions?: ComponentChildren }) {
  return (
    <>
      <Plates mark={mark} />
      <div class="inspector-read">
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
        {r.lead && (
          <div class="inspector-lead">
            <p class="lab">
              <span class="label">{r.lead.label}</span>
              {r.lead.beside !== null && <span class="beside">{r.lead.beside}</span>}
              <span class="value">{r.lead.value}</span>
            </p>
            {r.lead.fill !== null && (
              <div class="meter" aria-hidden="true">
                <i style={{ width: `${(r.lead.fill * 100).toFixed(1)}%` }} />
              </div>
            )}
          </div>
        )}
        {r.facts.length > 0 && (
          <dl class="inspector-facts">
            {r.facts.map((f) => (
              <div key={f.label} class="fact">
                <dt>{f.label}</dt>
                {f.value !== '' && <dd>{f.value}</dd>}
              </div>
            ))}
          </dl>
        )}
        {r.more && (
          <dl class="inspector-more">
            <div class="fact">
              <dt>{r.more.label}</dt>
              <dd>{r.more.value}</dd>
            </div>
          </dl>
        )}
      </div>
    </>
  );
}
