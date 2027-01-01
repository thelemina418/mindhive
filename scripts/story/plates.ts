/** The story's plates (ADR 0042), each a scene cut from black. */
import { shed, snake } from './figures';
import { onGuard, warrior } from './heroes';
import { worker } from './creatures';
import { ACHERONTIA } from './acherontia';
import { AETHINA } from './aethina';
import { combRestored, oldComb } from './comb';
import { theCrossroads } from './crossroads';
import { HOLLOWS } from './hollows';
import { MELLIVORA } from './mellivora';
import { MEROPS } from './merops';
import { PHILANTHUS } from './philanthus';
import { block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, path, placed, plate, rimmed, stroke, wedge, within, type Point } from './line';
import { atWork, lullaby, theTemple, theWinter } from './meetings';
import { crowned, hekateComes, theOak } from './opening';
import { passage } from './seal';
import { TITLE_PLATE } from './title';

/** The ground, pale and bare, from `y` down. */
const waste = (y: number): string => cut(`M-10 ${y}C120 ${y - 7} 340 ${y + 5} 490 ${y - 3}V620H-10Z`);
/** The line where ground and tree meet, and the roots' knuckles along it. */
const meeting = (y: number): string => block(wedge([[-20, y], [120, y - 3], [288, y + 3], [400, y - 3], [500, y]], 6));

const ARCH_FOOT = 452;
/** The Gate's opening, `grow` wider all round. */
const arch = (grow: number, foot = ARCH_FOOT): string => `M${118 - grow} ${foot}V240C${118 - grow} ${130 - grow} ${180 - grow * 0.4} ${84 - grow} 240 ${64 - grow * 1.3}C${300 + grow * 0.4} ${84 - grow} ${362 + grow} ${130 - grow} ${362 + grow} 240V${foot}Z`;

/** The roots that make the Gate: pale wood, and a few cuts that follow its arch. */
function arched(rnd: (a: number, b: number) => number): string {
  let grain = '';
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      for (let t = rnd(-0.1, 0.1); t < 1; ) {
        const to = Math.min(1, t + rnd(0.34, 0.6));
        const line: Point[] = [];
        for (let q = Math.max(0, t); q <= to; q += 0.03) {
          const grow = 42 + i * 38 + 4 * Math.sin(q * 11 + i * 2);
          line.push(q < 0.55 ? [240 + s * (122 + grow + within((0.2 - q) / 0.2) ** 2 * 40), mix(ARCH_FOOT + 6, 240, q / 0.55)] : [240 + s * (122 + grow) * Math.cos(((q - 0.55) / 0.45) * (Math.PI / 2)), 240 - (176 + grow * 1.1) * Math.sin(((q - 0.55) / 0.45) * (Math.PI / 2))]);
        }
        if (line.length > 4) grain += block(wedge(line, rnd(3.4, 5.4)));
        t = to + rnd(0.06, 0.14);
      }
  return cut('M-200 -200H700V800H-200Z') + grain;
}

/** The Gate, the door among the Oak's roots: once it is freed, its comb whole and its bees coming home, and as the Warrior kept it. */
function theGate(as: 'freed' | 'kept'): string {
  const comb = Array.from({ length: 7 }, (_, j) => Array.from({ length: 7 }, (_, i): Point => [240 + (i - 3 + (j % 2) / 2) * 27 * Math.sqrt(3), 96 + j * 40.5])).flat().filter(([x, y]) => Math.abs(x - 240) < 104 * Math.sqrt(Math.max(0, 1 - ((y - 190) / 128) ** 2)));
  const home = comb.map((c) => (Math.hypot(c[0] - 240, c[1] - 176) < 58 ? fill(path(hexagon(c, 24.5)), HONEY) : stroke(path(hexagon(c, 23.5)), 4))).join('');
  const bees = ([[326, 300, -40, 1.15], [318, 392, -24, 1.3]] as const).map(([x, y, turn, s]) => placed(worker(), [x, y], turn, s)).join('');
  const going =
    shed(curve([[250, 566], [306, 548], [362, 570], [416, 550], [474, 564]]), 15) +
    snake(curve([[-20, 560], [40, 584], [110, 574], [180, 586], [226, 552], [206, 506], [164, 480], [164, 440], [196, 412]]), { widest: 19, neck: 15, step: 16, rim: 7, head: 1.6, turn: -28, crowned: 0.62 });
  return plate(arched(numbers(101)) + block(arch(0), 3) + clipped('arch', arch(2), as === 'kept' ? watched(numbers(7)) + placed(onGuard(), [240, ARCH_FOOT + 2], 0, 0.86) : home) + waste(ARCH_FOOT) + meeting(ARCH_FOOT) + (as === 'kept' ? '' : bees + going));
}

/** What was behind the Warrior all the while: eyes, close together and no two pairs alike. */
function watched(rnd: (a: number, b: number) => number): string {
  const taken: (readonly [number, number, number])[] = [];
  let d = '';
  for (let i = 0; i < 2400 && taken.length < 16; i++) {
    const size = mix(27, 10, within(i / 1400) ** 0.45);
    // Whole inside the arch.
    const y = rnd(110, 430);
    const room = 112 * within((y - 70) / 150) ** 0.6 - size * 1.7;
    const x = 240 + rnd(-room, room);
    if (Math.abs(x - 240) < 60 + size * 1.7 && y > 200 - size) continue;
    if (taken.some(([a, b, s]) => Math.hypot(a - x, (b - y) * 1.5) < (s + size) * 1.4)) continue;
    taken.push([x, y, size]);
    const lean = rnd(-9, 9);
    d += [-1, 1].map((s) => placed(cut(`M${-size * 0.72} 0Q0 ${-size * 0.95} ${size * 0.72} ${s * -size * 0.1}Q0 ${size * 0.7} ${-size * 0.72} 0Z`) + (size > 6 ? block(`M0 ${-size * 0.3}V${size * 0.2}`, size * 0.24) : ''), [x + s * size * 0.92, y + s * lean * size * 0.02], lean + s * 8)).join('');
  }
  return d;
}

/** The Warrior at the Gate, and the snake held off at the sting's point. */
function atSting(): string {
  const rnd = numbers(101);
  return plate(
    placed(arched(rnd) + block(arch(12, 600)) + rimmed(arch(6, 600), 2.4), [-72, 6], 0, 1.3) +
      placed(warrior([244, 466], 196), [92, 22]) +
      snake(curve([[290, 650], [240, 606], [170, 618], [100, 596], [66, 544], [84, 486], [78, 440], [92, 410]]), { widest: 20, neck: 15, step: 16, rim: 8, head: 1.56, turn: -8, crowned: 0.62 }),
  );
}

/** Every plate, by the name of its file, the title page's picture, and her sigil as it passes. */
export const PLATES: Readonly<Record<string, () => string>> = {
  ...TITLE_PLATE,
  'the-oak': theOak,
  'hekate-comes': hekateComes,
  crowned,
  'gate-after': () => theGate('freed'),
  'warrior-sting': atSting,
  'warrior-watch': () => theGate('kept'),
  'architect-work': atWork,
  'architect-temple': theTemple,
  'matriarch-cells': lullaby,
  'matriarch-winter': theWinter,
  crossroads: theCrossroads,
  'old-comb': oldComb,
  'comb-restored': combRestored,
  ...HOLLOWS,
  ...ACHERONTIA,
  ...MEROPS,
  ...AETHINA,
  ...PHILANTHUS,
  ...MELLIVORA,
  passage,
};
