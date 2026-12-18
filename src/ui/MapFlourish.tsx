/**
 * One flourish's overlay on the map (`flourish.ts`): under 600 ms, never
 * looping, never a flash. A building lost: its mark swells and fades. Her
 * heart falling: a ring widens from it as her sigil sinks. A cell taken
 * waggles where it stands (`ShellMap`'s `data-waggle`), and a building
 * raised rises on its cell (`Building`'s `rising`), so neither draws an
 * overlay. Under reduced motion map-motion.css draws none of them.
 */
import { R } from './geometry';
import type { Flourish } from './flourish';
import { Building, Sigil } from './mapArt';

export function FlourishMark({ f, at, sigil }: { f: Flourish; at: string; sigil: readonly string[] }) {
  if (f.kind === 'lost' && f.building) {
    return (
      <g transform={at} class="fl" data-flourish="lost">
        <g class="fl-lost">
          <Building kind={f.building} ghost />
        </g>
      </g>
    );
  }
  if (f.kind === 'heart') {
    return (
      <g transform={at} class="fl" data-flourish="heart">
        <circle class="fl-ring" r={R * 0.9} />
        <g class="fl-sink shell-heart">
          <Sigil strokes={sigil} size={R * 0.62} width={0.42} />
        </g>
      </g>
    );
  }
  return null;
}
