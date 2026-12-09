/**
 * The living map, in one direction: the real engine's ground, front and
 * posts, drawn by `art.tsx`, with pan and zoom from the shipped map
 * (`viewport.ts`, `mapNavigation.ts`), the pointer's lift, and the flourishes.
 */
import type { Signal } from '@preact/signals';
import { depthOf, front, fullShellHold, HEART, heartOf, hiveFront, mapCells, neighbours, notches, pushedOn, recoveryOn, shellOf, shellRecoveryOn, strikes, TUNING, type GameState } from '../../src/engine/engine';
import { centre, R } from '../../src/ui/geometry';
import { navigationFor, navigationRef, type Navigator } from '../../src/ui/mapNavigation';
import { viewBox, type Frame, type Viewport } from '../../src/ui/viewport';
import { BeeMark, Detail, Ground, hex, shellFill, Sigil, Silhouette, type Contest, type Look } from './art';
import type { Direction } from './directions';
import { markPoint, type Swarm } from './marks';
import { DIRS, edgeTo, type Flourish, type World } from './sim';

const PAD = R * 1.3;

export function frameOf(state: GameState): Frame {
  const places = mapCells(shellOf(state));
  const xs = places.map((p) => centre(p).x);
  const ys = places.map((p) => centre(p).y);
  return { bounds: { x: Math.min(...xs) - PAD, y: Math.min(...ys) - PAD, width: Math.max(...xs) - Math.min(...xs) + 2 * PAD, height: Math.max(...ys) - Math.min(...ys) + 2 * PAD } };
}

/** Every cell's look, keyed. */
export function looks(w: World, flourishes: readonly Flourish[]): Map<string, Look> {
  const s = w.state;
  const shell = shellOf(s);
  const heart = heartOf(shell);
  const onFront = new Set(front(s));
  const hf = new Set(hiveFront(s));
  const struck = strikes(s);
  const places = mapCells(shell);
  const depths = places.filter((p) => s.map.cells[p.key]?.side === 'shell').map((p) => depthOf(p.key));
  const lo = Math.min(...depths, 1);
  const hi = Math.max(...depths, 2);
  const out = new Map<string, Look>();
  for (const p of places) {
    const cell = s.map.cells[p.key];
    if (!cell) continue;
    const faces = (side: 'hive' | 'shell') => neighbours(shell, p.key).filter((n) => s.map.cells[n]?.side === side).map((n) => edgeTo(p.key, n));
    let contest: Contest | null = null;
    if (onFront.has(p.key)) {
      const strike = struck[p.key];
      contest = { share: cell.hold.toNumber() / fullShellHold(shell, p.key).toNumber(), count: strike === undefined ? 0 : notches(strike, shellRecoveryOn(s, p.key)), faces: faces('hive') };
    } else if (hf.has(p.key)) {
      contest = { share: cell.hold.toNumber() / TUNING.holds.hive, count: notches(pushedOn(shell, s.map.cells, p.key), recoveryOn(s, p.key)), faces: faces('shell') };
    }
    const fl = flourishes.find((f) => f.key === p.key && (f.kind === 'raised' || f.kind === 'heart'));
    const herHeartFallen = p.key === heart && w.heartFallen;
    if (herHeartFallen) contest = null;
    out.set(p.key, {
      side: herHeartFallen ? 'hive' : cell.side,
      depth: (depthOf(p.key) - lo) / (hi - lo),
      yield: cell.yield,
      heart: p.key === HEART ? 'hive' : p.key === heart ? 'shell' : null,
      fallen: w.heartFallen || (p.key === heart && cell.side === 'hive'),
      contest,
      building: s.buildings[p.key] ?? null,
      site: w.sites[p.key] ?? null,
      ...(fl ? { fresh: fl.kind as 'raised' | 'heart' } : {}),
    });
  }
  return out;
}

/** The cells a pointed cell affects: a fort's covered cells, a spur's struck, a nectary's deposits, a front cell's attackers. */
export function related(w: World, key: string): string[] {
  const s = w.state;
  const shell = shellOf(s);
  const cells = s.map.cells;
  const kind = s.buildings[key] ?? w.sites[key];
  const ns = neighbours(shell, key);
  if (kind === 'fort') return [key, ...ns.filter((n) => cells[n]?.side === 'hive')];
  if (kind === 'spur') return ns.filter((n) => cells[n]?.side === 'shell');
  if (kind === 'nectary') return ns.filter((n) => (cells[n]?.yield ?? 1) > 1);
  if (kind === 'comb') return [];
  const side = cells[key]?.side;
  return ns.filter((n) => cells[n] && cells[n]!.side !== side);
}

const at = (key: string) => {
  const [q, r] = key.split(',').map(Number);
  const c = centre({ q: q!, r: r! });
  return `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)})`;
};

/** One flourish's overlay. */
function FlourishMark({ f, dir, look, prevFill }: { f: Flourish; dir: Direction; look: Look | undefined; prevFill: string }) {
  if (!look) return null;
  if (f.kind === 'taken' || f.kind === 'retaken') {
    if (dir.cut === 'line') {
      return (
        <g transform={at(f.key)} class="fl">
          <polygon class="fl-fade" points={hex(0.95)} style={{ fill: prevFill }} />
          <polygon class={`fl-draw ${look.side}`} points={hex(0.95)} pathLength={1} />
        </g>
      );
    }
    if (dir.cut === 'comb') {
      return (
        <g transform={at(f.key)} class="fl">
          <polygon class="fl-hold" points={hex(0.88)} style={{ fill: prevFill, stroke: prevFill }} />
          <g class="fl-grow">
            <Ground dir={dir} look={look} />
          </g>
        </g>
      );
    }
    // The old side recedes from the edge it was taken from, toward the far edge.
    const e = f.edge < 0 ? 3 : (f.edge + 3) % 6;
    const [dq, dr] = DIRS[e]!;
    const far = centre({ q: dq, r: dr });
    const fx = far.x / 2;
    const fy = far.y / 2;
    return (
      <g transform={at(f.key)} class="fl">
        <g transform={`translate(${fx.toFixed(2)} ${fy.toFixed(2)})`}>
          <g class="fl-recede">
            <polygon transform={`translate(${(-fx).toFixed(2)} ${(-fy).toFixed(2)})`} points={hex(1)} style={{ fill: prevFill, stroke: prevFill, 'stroke-width': 0.6 }} />
          </g>
        </g>
      </g>
    );
  }
  if (f.kind === 'lost' && f.building) {
    return (
      <g transform={at(f.key)} class="fl">
        <g class="fl-lost">
          <Silhouette kind={f.building} mode={dir.building} />
        </g>
      </g>
    );
  }
  if (f.kind === 'raised' && f.building) {
    return (
      <g transform={at(f.key)} class="fl">
        <g class="fl-shed">
          <Silhouette kind={f.building} mode="site" />
        </g>
      </g>
    );
  }
  if (f.kind === 'heart') {
    return (
      <g transform={at(f.key)} class="fl">
        <circle class="fl-ring" r={R * 0.9} />
        <g class="fl-sink">
          <Sigil size={R * 1.55} width={1} cls="her-heart" />
        </g>
      </g>
    );
  }
  return null;
}

export interface MapProps {
  w: World;
  sw: Swarm;
  dir: Direction;
  viewport: Signal<Viewport>;
  hover: string | null;
  setHover: (k: string | null) => void;
  t: number;
  still: boolean;
  nav: (n: Navigator) => void;
}

export function LivingMap({ w, sw, dir, viewport, hover, setHover, t, still, nav: onNav }: MapProps) {
  const s = w.state;
  const shell = shellOf(s);
  const frame = frameOf(s);
  const nav = navigationFor(viewport, frame);
  onNav(nav);
  const ls = looks(w, w.flourishes);
  const places = mapCells(shell);
  const herGround = places.filter((p) => s.map.cells[p.key]?.side === 'shell');
  const rel = hover ? related(w, hover) : [];
  const hc = centre({ q: 10, r: 0 });
  const prevFill = (f: Flourish) => {
    const l = ls.get(f.key)!;
    return f.kind === 'taken' ? shellFill(dir, l.depth) : 'var(--hive-fill)';
  };
  return (
    <svg ref={navigationRef(nav)} class={`map dir-${dir.id}`} viewBox={viewBox(viewport.value, frame)} role="group" aria-label="The map" onPointerLeave={() => setHover(null)}>
      <defs>
        <clipPath id="her-ground">
          {herGround.map((p) => (
            <polygon key={p.key} transform={at(p.key)} points={hex(1.0)} />
          ))}
        </clipPath>
      </defs>
      <g class="grounds">
        {places.map((p) => {
          const l = ls.get(p.key);
          return l ? (
            <g key={p.key} transform={at(p.key)}>
              <Ground dir={dir} look={l} />
            </g>
          ) : null;
        })}
      </g>
      {/* Her sigil, echoed through her ground: cut away as the hive takes it. */}
      <g class="watermark" clip-path="url(#her-ground)">
        <g transform={`translate(${hc.x.toFixed(2)} ${(hc.y + 2).toFixed(2)})`}>
          <Sigil size={R * 9.4} width={dir.cut === 'line' ? 0.9 : 2.2} />
        </g>
      </g>
      <g class="details">
        {places.map((p) => {
          const l = ls.get(p.key);
          return l ? (
            <g
              key={p.key}
              transform={at(p.key)}
              data-cell={p.key}
              onPointerEnter={() => setHover(p.key)}
            >
              <polygon class="hit" points={hex(1)} />
              <Detail dir={dir} look={l} />
            </g>
          ) : null;
        })}
      </g>
      <g class="flourishes">
        {w.flourishes.map((f) => (
          <FlourishMark key={`${f.id}-${dir.id}`} f={f} dir={dir} look={ls.get(f.key)} prevFill={prevFill(f)} />
        ))}
      </g>
      <g class="related">
        {rel.map((k) => (
          <polygon key={k} transform={at(k)} points={hex(0.8)} />
        ))}
      </g>
      {hover && ls.get(hover) && (
        <g transform={at(hover)} class="lifted" key={`lift-${hover}`}>
          <g class={still ? 'lift still' : 'lift'}>
            <Ground dir={dir} look={ls.get(hover)!} />
            <Detail dir={dir} look={ls.get(hover)!} />
            <polygon class="lift-outline" points={hex(dir.cut === 'comb' ? 0.92 : 0.97)} />
          </g>
        </g>
      )}
      <g class="bees" aria-hidden="true">
        {sw.marks.map((m) => {
          const p = markPoint(m, t, still);
          return <BeeMark key={m.id} caste={m.caste} tier={m.tier} x={p.x} y={p.y} />;
        })}
      </g>
    </svg>
  );
}
