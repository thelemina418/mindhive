/**
 * Hekate's lines (ADR 0020; spec 06, Propylaia and Hekate; #346): one or two
 * sentences each, shown once, when the thing a line names is first met
 * (`disclose`). They sit in the Inspector's block while no cell is inspected,
 * at its size, so they are never over the map, push nothing (DESIGN.md, The No-Shift
 * Rule) and stop no play; a cell pointed at or selected takes the block, and
 * the lines wait under it.
 */
import type { HekateLine } from '../engine/engine';

export function Hekate({ lines }: { lines: readonly HekateLine[] }) {
  return (
    <aside class="inspector hekate" aria-label="Hekate">
      <div class="inspector-read">
        {lines.map((line) => (
          <p key={line.topic} data-topic={line.topic}>
            {line.text}
          </p>
        ))}
      </div>
    </aside>
  );
}
