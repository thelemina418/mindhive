/** Mellivora (#347): the honey badger, whose loose hide shrugs off stings, tearing the Oak open for a mouthful. Before it is freed, and after: the last branches of the Oak, and what can be seen from them. */
import { worker } from './creatures';
import { shed, snake } from './figures';
import { both, leaf } from './growing';
import { BLACK, block, clipped, curve, cut, fill, hexagon, HONEY, mix, numbers, PAPER, path, placed, plate, rays, ribbon, rimmed, stroke, wedge, type Point } from './line';

const MASK = 'M-118 -34C-104 -52 -60 -58 0 -58C60 -58 104 -52 118 -34C126 10 104 62 66 96C44 118 26 130 0 130C-26 130 -44 118 -66 96C-104 62 -126 10 -118 -34Z';
const JAW = 'M-58 92C-46 156 -28 184 0 186C28 184 46 156 58 92C36 122 -36 122 -58 92Z';
const NOSE = 'M-30 66C-28 52 28 52 30 66C30 84 12 94 0 96C-12 94 -30 84 -30 66Z';

/** The badger's head, face on: its mantle white, all else of it black, its jaws open. */
function badger(): string {
  const rnd = numbers(29);
  const mantle = path([...curve([[-250, 190], [-204, 60], [-176, -60], [-120, -150], [0, -186], [120, -150], [176, -60], [204, 60], [250, 190]], 10)]);
  // The mantle's hair, combed back from the brow.
  const hair = Array.from({ length: 130 }, () => {
    const [a, r] = [Math.PI * rnd(1.03, 1.97), rnd(0.42, 0.94)];
    const at = (k: number): Point => [168 * k * Math.cos(a), -14 + 168 * k * Math.sin(a)];
    return wedge([at(r), at(r + 0.09), at(r + rnd(0.14, 0.24))], 1.7);
  }).join('');
  const edge = both(cut(Array.from({ length: 11 }, (_, i) => { const x = 8 + i * 10.6; const y = -56 + 0.0012 * x * x; return `M${x - 7} ${y - 12}L${x + 7} ${y - 12}L${x + 5} ${y + rnd(14, 24)}Z`; }).join('')));
  const fur = both(Array.from({ length: 24 }, () => { const [a, r] = [rnd(0.2, 0.95), rnd(88, 106)]; const p: Point = [r * Math.cos(a), 2 + r * 0.98 * Math.sin(a)]; return wedge([p, [p[0] + 5 * Math.cos(a), p[1] + 9], [p[0] + 3, p[1] + rnd(16, 24)]], 1.5); }).join('').replace(/^/, '<path fill="' + PAPER + '" d="') + '"/>');
  const teeth = 'M-46 104L-37 140L-26 112ZM46 104L37 140L26 112ZM-22 113L-17 124L-11 115ZM22 113L17 124L11 115ZM-9 115L-4.5 125L0 116ZM9 115L4.5 125L0 116Z';
  const lower = 'M-34 172L-27 138L-18 176ZM34 172L27 138L18 176Z';
  return (
    block(mantle, 10) +
    cut(mantle) +
    clipped('mantle', mantle, fill(hair, BLACK)) +
    both(block('M104 -58C104 -80 122 -92 140 -86C158 -78 160 -54 148 -40C138 -30 122 -26 110 -30Z', 6) + stroke('M122 -68C134 -76 146 -66 142 -50', 3.4)) +
    block('M-150 206L-128 160L-116 172L-104 134L-88 150L-72 112H72L88 150L104 134L116 172L128 160L150 206Z') +
    block(JAW, 10) +
    rimmed(JAW, 4) +
    block(MASK, 12) +
    rimmed(MASK, 4) +
    edge +
    fur +
    fill('M-50 100C-40 118 40 118 50 100C46 146 26 172 0 174C-26 172 -46 146 -50 100Z', BLACK) +
    cut(teeth + lower) +
    both(cut('M44 8C58 -4 78 -2 86 10C76 22 56 24 44 8Z') + `<circle cx="66" cy="9" r="8" fill="${BLACK}"/><circle cx="68.5" cy="6.5" r="2.4" fill="${PAPER}"/>` + stroke('M34 -4C52 -20 78 -18 94 0', 3.4) + stroke('M30 40C36 48 42 52 50 54M24 48C30 58 36 62 42 64', 2.6)) +
    cut(NOSE) +
    both(fill('M8 72C16 66 24 68 24 76C18 82 10 82 8 72Z', BLACK)) +
    stroke('M0 96V112', 3)
  );
}

/** A forepaw, its five claws hooked into what it tears, for the right of the plate. */
const paw = (): string => {
  const arm = 'M70 -70C40 -46 8 -34 -6 -10C-16 14 -8 40 14 48C40 54 78 44 170 0V-116Z';
  const claws = Array.from({ length: 5 }, (_, i) => placed(block('M6 -7C-14 -12 -40 -6 -56 16C-38 8 -16 8 6 8Z', 7) + cut('M6 -7C-14 -12 -40 -6 -56 16C-38 8 -16 8 6 8Z'), [2 + i * 5.5 - (i > 2 ? (i - 2) * 3 : 0), -8 + i * 14], -20 + i * 3)).join('');
  return block(arm, 10) + rimmed(arm, 4) + cut([[[26, -28], [44, -36], [62, -50]], [[20, -8], [44, -14], [70, -28]], [[24, 16], [50, 10], [78, -4]], [[30, 34], [56, 28], [84, 14]]].map((l) => wedge(l as unknown as Point[], 2.4)).join('')) + claws;
};

/** Torn: the trunk pulled apart, and Mellivora in the gap of it. */
function mellivoraBefore(): string {
  const rnd = numbers(83);
  const rip = (y: number, s: -1 | 1): number => 240 + s * (64 + 96 * Math.exp(-(((y - 360) / 120) ** 2)) + 8 * Math.sin(y / 11 + s) + 5 * Math.sin(y / 5));
  const heights = Array.from({ length: 130 }, (_, i) => -10 + i * 5);
  const open = path([...heights.map((y): Point => [rip(y, -1), y]), ...heights.map((y): Point => [rip(y, 1), y]).reverse()]);
  let bark = '';
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 9; i++)
      for (let y = rnd(-70, 0); y < 620; ) {
        const to = y + rnd(60, 170);
        const line: Point[] = [];
        for (let q = y; q <= to; q += 18) line.push([240 + s * (82 + i * 19 + (82 - i * 8) * Math.exp(-(((q - 360) / 130) ** 2)) + 3 * Math.sin(q / 24 + i)), q]);
        bark += wedge(line, rnd(3, 6));
        y = to + rnd(6, 24);
      }
  let comb = '';
  for (let j = 0; j < 11; j++) for (let i = -5; i <= 5; i++) { const at: Point = [240 + (i + (j % 2) / 2) * 32, 320 + j * 27.7]; comb += block(path(hexagon(at, 17)), 2) + stroke(path(hexagon(at, 14.5)), 3); }
  const honey: Point = [240, 432];
  // Splinters, out of the tear.
  const chips = Array.from({ length: 15 }, (_, i) => { const s = i % 2 ? 1 : -1; const at: Point = [240 + s * rnd(150, 226), rnd(410, 588)]; const a = rnd(0, 3); return wedge([at, [at[0] + 10 * Math.cos(a), at[1] + 10 * Math.sin(a)], [at[0] + 24 * Math.cos(a + 0.2), at[1] + 24 * Math.sin(a + 0.2)]], 4); }).join('');
  const stinging = ([[92, 92, 30], [150, 38, 62], [330, 34, 118], [398, 96, 152], [64, 176, 6], [424, 184, 176], [240, 22, 92]] as const).map(([x, y, turn]) => placed(worker(), [x, y], turn, 0.86)).join('');
  return plate(
    cut(bark) +
      block(open, 10) +
      rimmed(open, 3.4) +
      clipped('torn', open, comb) +
      placed(badger(), [240, 206], 0, 1.02) +
      stinging +
      block(path(hexagon(honey, 50)), 8) +
      cut(path(hexagon(honey, 48))) +
      fill(path(hexagon(honey, 41)), BLACK) +
      fill(path(hexagon(honey, 36)), HONEY) +

      placed(paw(), [352, 404]) +
      placed(paw(), [128, 404], 0, [-1, 1]) +
      block(chips, 6) +
      cut(chips) +
      snake(curve([[330, 660], [270, 596], [190, 608], [110, 596], [78, 560], [92, 526], [110, 508]]), { widest: 17, neck: 13, step: 14, rim: 6, head: 1.24, turn: -26, crowned: 0.6, skin: 'white' }),
  );
}

/** Mellivora asleep and full at last, stretched along a bough with its chin on it, 210 across. */
const sleeper = (): string => {
  const BODY = 'M-64 32C-70 -20 -30 -58 22 -58C68 -58 96 -26 98 8C99 24 90 34 76 34Z';
  const SADDLE = 'M-62 2C-52 -36 -20 -58 22 -58C68 -58 96 -26 98 8C74 -14 46 -22 18 -20C-14 -18 -38 -8 -62 2Z';
  const HEAD = 'M-18 -20C-42 -38 -74 -28 -92 -2C-104 4 -112 12 -110 22C-104 34 -72 36 -46 34C-20 32 -6 10 -18 -20Z';
  const CAP = 'M-17 -20C-42 -38 -72 -29 -88 -7C-66 -10 -38 -4 -12 10C-10 0 -12 -10 -17 -20Z';
  const LEG = 'M-30 22C-32 40 -34 52 -44 66C-40 74 -24 74 -18 66C-10 52 -6 40 -4 24Z';
  return (
    block('M84 8C104 10 116 30 112 58C104 62 96 58 94 50C92 38 84 32 74 30Z', 8) +
    cut('M84 8C104 10 116 30 112 58C104 62 96 58 94 50C92 38 84 32 74 30Z') +
    block(BODY, 9) +
    rimmed(BODY, 3.4) +
    cut(SADDLE) +
    stroke('M-26 -34L-14 -42M-4 -40L10 -44M22 -42L36 -40M46 -34L58 -26M66 -18L76 -8M4 -30L18 -32M32 -30L44 -26', 2.4, BLACK) +
    stroke('M34 24C38 6 56 0 70 10M46 28C52 20 62 18 70 24', 2.6) +
    block(LEG, 8) +
    rimmed(LEG, 3.2) +
    cut('M-43 64C-48 72 -48 82 -44 88C-42 80 -38 74 -35 70ZM-34 68C-36 78 -36 86 -31 92C-30 84 -28 76 -26 70ZM-25 68C-24 78 -23 84 -18 88C-18 80 -18 72 -18 66Z') +
    block(HEAD, 9) +
    rimmed(HEAD, 3.4) +
    cut(CAP) +
    block('M-46 -16C-44 -28 -28 -28 -26 -14C-28 -4 -42 -4 -46 -16Z', 3) +
    stroke('M-40 -15C-38 -21 -32 -20 -31 -14', 2) +
    stroke('M-80 7C-76 14 -66 14 -60 8M-94 25C-84 28 -74 28 -66 24', 3) +
    cut('M-110 20C-112 10 -100 6 -96 14C-98 22 -106 24 -110 20Z')
  );
};

/** Freed: the top of the Oak, and past it the gap, and a light over there with someone sitting in it. */
function mellivoraAfter(): string {
  const rnd = numbers(17);
  const light: Point = [386, 98];
  const trunk = ribbon(curve([[120, 640], [130, 560], [150, 490], [196, 420], [214, 350], [262, 296], [286, 258]], 16), (t) => mix(44, 3, t ** 0.8));
  const boughs = [
    ribbon(curve([[140, 520], [90, 480], [60, 420], [20, 392], [-20, 384]], 14), (t) => mix(22, 5, t)),
    ribbon(curve([[180, 446], [250, 468], [330, 470], [410, 500], [500, 496]], 14), (t) => mix(24, 13, t)),
    ribbon(curve([[204, 392], [160, 352], [148, 300], [118, 264]], 12), (t) => mix(12, 1.4, t)),
  ];
  const wood = [...boughs, trunk];
  const grain = wood.map((r) => Array.from({ length: Math.round(r.length / 13) }, () => { const [a, c] = [rnd(0.04, 0.82) * r.length, rnd(-0.62, 0.62)]; return r.half(a / r.length) < 6 ? '' : wedge([r.at(a, c), r.at(Math.min(r.length, a + 20), c), r.at(Math.min(r.length, a + rnd(34, 62)), c * 0.8)], 1.8); }).join(''));
  const branch = block(wood.map((r) => r.outline).join(''), 10) + wood.map((r) => rimmed(r.outline, 5)).join('') + wood.map((r) => block(r.outline)).join('') + cut(grain.join(''));
  const leaves = ([[118, 264, -34, 0.8], [146, 304, 60, 0.7], [152, 336, -84, 0.75], [40, 404, -10, 0.8], [66, 430, -70, 0.8], [16, 392, 170, 0.75], [460, 498, 172, 0.8], [440, 498, 20, 0.7]] as const).map(([x, y, turn, s]) => placed(leaf(), [x, y], turn, s)).join('');
  const stars = Array.from({ length: 46 }, () => { const at: Point = [rnd(8, 472), rnd(10, 330)]; const r = rnd(1.4, 4); return Math.hypot(at[0] - light[0], at[1] - light[1]) < 96 ? '' : path([[at[0], at[1] - r * 1.5], [at[0] + r * 0.36, at[1] - r * 0.36], [at[0] + r * 1.5, at[1]], [at[0] + r * 0.36, at[1] + r * 0.36], [at[0], at[1] + r * 1.5], [at[0] - r * 0.36, at[1] + r * 0.36], [at[0] - r * 1.5, at[1]], [at[0] - r * 0.36, at[1] - r * 0.36]]); }).join('');
  // Someone on a throne, too far off to say who.
  const throne = 'M-15 24V-14L-11 -20V4H11V-20L15 -14V24ZM-6 4C-8 -6 -5 -11 0 -11C5 -11 8 -6 6 4ZM0 -22A5.5 5.5 0 1 1 0 -11A5.5 5.5 0 1 1 0 -22ZM-6 -22L-7 -29L-3 -25L0 -31L3 -25L7 -29L6 -22Z';
  const round = curve([[66, 604], [104, 572], [160, 548], [204, 518], [204, 484], [166, 456], [140, 424], [158, 394], [210, 376], [248, 352], [240, 322], [204, 308], [198, 282], [232, 268], [288, 272], [312, 268]], 14);
  // Where it goes behind the trunk, the trunk is drawn again over it.
  const behind = [[[214, 498], [134, 432]], [[252, 334], [190, 300]]].map((l) => ribbon(curve(l as unknown as Point[], 12), () => 22).outline).join('');
  const over = clipped('over', behind, block(trunk.outline, 9) + rimmed(trunk.outline, 5) + block(trunk.outline) + cut(grain.at(-1)!));
  return plate(
    cut(stars) +
      cut(rays(light, 48, [58, 62], [108, 82], [2.6, 1.6])) +
      cut(path(hexagon(light, 50))) +
      fill(path(hexagon(light, 45)), BLACK) +
      fill(path(hexagon(light, 41)), HONEY) +
      placed(fill(throne, BLACK), light) +
      leaves +
      branch +
      snake(round, { widest: 17, neck: 14, step: 15, rim: 6, head: 1.5, turn: 4, as: 'asleep', crowned: 0.7, skin: 'white' }) +
      over +
      placed(sleeper(), [376, 446], 7, 0.98) +
      shed(curve([[250, 592], [320, 574], [400, 592], [490, 574]]), 12),
  );
}

export const MELLIVORA = { 'mellivora-before': mellivoraBefore, 'mellivora-after': mellivoraAfter };
