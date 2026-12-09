/**
 * The living-hive map prototype (#306), dev only: the real engine on Lilith
 * at ×30 (`?speed=` overrides), three directions switched with 1 · 2 · 3.
 * Throwaway: its only output is the author's choice.
 */
import { render } from 'preact';
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import { cellLine } from '../../src/ui/inspect';
import { speeded } from '../../src/ui/speed';
import { FIT, type Viewport } from '../../src/ui/viewport';
import { glideTo, type Navigator } from '../../src/ui/mapNavigation';
import { DIRECTIONS, type DirId } from './directions';
import { Legend } from './Legend';
import { LivingMap } from './Map';
import { emptySwarm, settleMarks, type Swarm } from './marks';
import { begin, loseBuilding, step, toggleHeart, type World } from './sim';
import '../../src/ui/fonts.css';
import './proto.css';

const params = new URLSearchParams(location.search);
const speed = params.has('speed') ? location.search : '?speed=30';
const factor = Number(new URLSearchParams(speed).get('speed'));
const wall = () => performance.now();
const seed = Number(params.get('seed') ?? 7);

let world: World = begin(seed);
// `?warm=<minutes>` plays further in before the page opens (for screenshots).
const warm = Number(params.get('warm') ?? 0);
for (let m = 0; m < warm; m++) step(world, 60, 0);
world.flourishes = [];
let swarm: Swarm = emptySwarm();
let game = speeded(wall, speed);
let lastGame = game();
let lastWall = wall();
let paused = false;
const frame = signal(0);
const viewport = signal<Viewport>(FIT);
const fromHash = (): DirId => (['a', 'b', 'c'].includes(location.hash.slice(1)) ? (location.hash.slice(1) as DirId) : 'a');
const dir = signal<DirId>(fromHash());
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let nav: Navigator | null = null;
addEventListener('hashchange', () => (dir.value = fromHash()));

swarm = settleMarks(swarm, world.state, new Set(Object.keys(world.state.buildings)), 0, true);

function tick() {
  const w = wall();
  const g = game();
  const dt = (w - lastWall) / 1000;
  if (!paused) step(world, Math.min(120, (g - lastGame) / 1000), w);
  else step(world, 0, w);
  lastGame = g;
  lastWall = w;
  swarm = settleMarks(swarm, world.state, new Set(Object.keys(world.state.buildings)), paused ? 0 : dt, still());
  frame.value++;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

const setDir = (d: DirId) => {
  dir.value = d;
  history.replaceState(null, '', `${location.pathname}${location.search}#${d}`);
};
const actions = {
  lose: () => loseBuilding(world, wall()),
  heart: () => toggleHeart(world, wall()),
  restart: () => {
    world = begin(seed + Math.floor(Math.random() * 1000));
    swarm = settleMarks(emptySwarm(), world.state, new Set(Object.keys(world.state.buildings)), 0, true);
    game = speeded(wall, speed);
    lastGame = game();
  },
  pause: () => (paused = !paused),
  fit: () => nav && glideTo(nav, FIT),
};

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === '1' || k === '2' || k === '3') setDir((['a', 'b', 'c'] as const)[Number(k) - 1]!);
  else if (k === 'l') actions.lose();
  else if (k === 'h') actions.heart();
  else if (k === 'r') actions.restart();
  else if (k === 'f') actions.fit();
  else if (k === ' ') {
    e.preventDefault();
    actions.pause();
  }
});

function Page() {
  void frame.value;
  const [hover, setHover] = useState<string | null>(null);
  const [legend, setLegend] = useState(params.get('legend') !== '0');
  useEffect(() => {
    const h = () => setLegend((x) => !x);
    const onKey = (e: KeyboardEvent) => e.key.toLowerCase() === 'g' && h();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const d = DIRECTIONS[dir.value];
  const s = world.state;
  const pointed = hover ? [cellLine(s, hover), s.buildings[hover] ? `${s.buildings[hover]}` : world.sites[hover] ? `site · ${world.sites[hover]}` : null].filter(Boolean).join(' · ') : '';
  return (
    <main class={`proto dir-${d.id}`}>
      <LivingMap w={world} sw={swarm} dir={d} viewport={viewport} hover={hover} setHover={setHover} t={wall() / 1000} still={still()} nav={(n) => (nav = n)} />
      <header class="bar">
        <nav class="dirs">
          {(['a', 'b', 'c'] as const).map((id, i) => (
            <button key={id} type="button" class={id === d.id ? 'on' : ''} onClick={() => setDir(id)}>
              {i + 1} · {DIRECTIONS[id].name}
            </button>
          ))}
        </nav>
        <p class="caption">{d.caption}</p>
      </header>
      <div class="acts">
        <span class="clock">
          Lilith · ×{factor} · {Math.round(world.played / 60) + 20} min played{paused ? ' · paused' : ''}
        </span>
        <button type="button" onClick={actions.lose}>L · Lose a building</button>
        <button type="button" onClick={actions.heart}>H · {world.heartFallen ? 'Raise her heart' : 'Fell her heart'}</button>
        <button type="button" onClick={actions.fit}>F · Fit</button>
        <button type="button" onClick={actions.pause}>Space · {paused ? 'Play' : 'Pause'}</button>
        <button type="button" onClick={actions.restart}>R · Restart</button>
        <button type="button" onClick={() => setLegend(!legend)}>G · Legend</button>
      </div>
      {legend && <Legend dir={d} />}
      <p class="pointed">{pointed}</p>
    </main>
  );
}

render(<Page />, document.getElementById('app')!);
