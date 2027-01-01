/**
 * The profile card's picture (#690), 1200 × 630 as a shared link's is, drawn
 * on a canvas so that what the page shows is what is saved. Its left is the
 * snake over a hollow's print or plain honey, or the Oak as far as it is
 * climbed, the snake then in a cell beside the name; its right is what
 * `cardSays` says. The same on both sheets, as the woodcuts are.
 */
import { PLANET_SYMBOL, shellById, type Planet, type Profile } from '../engine/engine';
import type { CardSays } from './cardSays';
import { HOLLOW, PLACES, SPAN } from './oakPlaces';
import { SNAKES } from './ShellTree';
import { lookOf, mix } from './sigils';
import oak from './story/oak.svg';
import { CELL_AT, CELL_PATH, layers, PRINT, printOf, RAYS, RAYS_LIGHT, SHEET, WASH } from './you';

export const CARD = { wide: 1200, high: 630 } as const;
/** How many pixels each of its own is saved in. */
export const SHARP = 2;
/** Where the game is, as the card's foot says. */
const SITE = 'mindhive.thelemina.dev';

const EDGE = 10;
/** The picture at its left. */
const LEFT = { x: EDGE, y: EDGE, wide: 432, high: CARD.high - 2 * EDGE } as const;
/** The words at its right: their left, their right and their foot. */
const AT = 490;
const END = 1150;
const FOOT = 592;

type Pictures = ReadonlyMap<string, HTMLImageElement>;

const fetched = new Map<string, Promise<HTMLImageElement>>();
function picture(href: string): Promise<HTMLImageElement> {
  let one = fetched.get(href);
  if (one === undefined) {
    one = new Promise((done, fail) => {
      const image = new Image();
      image.onload = () => done(image);
      // Asked for again the next time: a connection may be back.
      image.onerror = () => (fetched.delete(href), fail(new Error('a picture of the card did not load')));
      image.src = href;
    });
    fetched.set(href, one);
  }
  return one;
}

/** Everything the card of `profile` is drawn with, once it is here. */
export async function gather(profile: Profile, climbed: number): Promise<Pictures> {
  const hrefs = [...layers(profile), ...[printOf(profile)?.print ?? []].flat(), ...(profile.ground === 'oak' && climbed > 0 ? [SNAKES[climbed - 1]!] : [])];
  const symbols = Object.values(PLANET_SYMBOL).join('');
  const [images] = await Promise.all([
    Promise.all(hrefs.map(picture)),
    document.fonts.load('600 50px Jost'),
    document.fonts.load('400 22px Jost'),
    document.fonts.load("400 18px 'Noto Sans Symbols'", symbols),
    document.fonts.load("400 18px 'Noto Sans Symbols 2'", symbols),
  ]);
  return new Map(hrefs.map((href, i) => [href, images[i]!]));
}

/** The colours it is drawn in, the stylesheet's own (style.css): the light sheet's on both, for it leaves the page. */
function colours() {
  const style = getComputedStyle(document.documentElement);
  const of = (name: string) => style.getPropertyValue(name).trim();
  const [ink, paper] = [of('--on-honey'), of('--on-shell')];
  return { ink, paper, soft: mix(ink, paper, 0.28), honey: of('--honey'), black: of('--wood-black'), light: of('--wood-paper'), planet: (planet: Planet) => of(`--planet-${planet.toLowerCase()}`) };
}
type Colours = ReturnType<typeof colours>;

/** A cell of radius `r` about (x, y), standing on a point, or on a side. */
function cell(x: number, y: number, r: number, onSide = false): Path2D {
  const path = new Path2D();
  for (let i = 0; i < 6; i++) {
    const turn = (i * Math.PI) / 3 + (onSide ? 0 : Math.PI / 6);
    path.lineTo(x + r * Math.cos(turn), y + r * Math.sin(turn));
  }
  path.closePath();
  return path;
}

/** A hollow's sigil about (x, y), `size` across. */
function sigil(c: CanvasRenderingContext2D, strokes: readonly string[], x: number, y: number, size: number, colour: string) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.strokeStyle = colour;
  c.lineWidth = 7;
  c.lineJoin = c.lineCap = 'round';
  for (const d of strokes) c.stroke(new Path2D(d));
  c.restore();
}

/** The snake and what is behind it, on the woodcuts' own sheet. */
function snake(c: CanvasRenderingContext2D, profile: Profile, pictures: Pictures, { honey, light }: Colours) {
  const behind = printOf(profile);
  const all = [-SHEET.wide, -SHEET.high, 3 * SHEET.wide, 3 * SHEET.high] as const;
  c.fillStyle = honey;
  c.fillRect(...all);
  if (behind === null) {
    c.globalAlpha = RAYS_LIGHT;
    c.fillStyle = light;
    c.fill(new Path2D(RAYS));
  } else {
    // The print is a little shorter than the snake's sheet: drawn to cover it.
    const cover = SHEET.high / PRINT.high;
    c.drawImage(pictures.get(behind.print)!, (SHEET.wide - PRINT.wide * cover) / 2, 0, PRINT.wide * cover, PRINT.high * cover);
    c.globalAlpha = WASH;
    c.fillStyle = profile.ground === 'oak' ? honey : behind.hue;
    c.fillRect(...all);
  }
  c.globalAlpha = 1;
  for (const href of layers(profile)) c.drawImage(pictures.get(href)!, 0, 0, SHEET.wide, SHEET.high);
}

/** The snake in its cell, `wide` across, its top left at (x, y). */
function head(c: CanvasRenderingContext2D, profile: Profile, pictures: Pictures, colours: Colours, x: number, y: number, wide: number) {
  const scale = wide / (CELL_AT.r * Math.sqrt(3));
  c.save();
  c.translate(x + wide / 2, y + CELL_AT.r * scale);
  c.scale(scale, scale);
  c.translate(-CELL_AT.x, -CELL_AT.y);
  const outline = new Path2D(CELL_PATH);
  c.save();
  c.clip(outline);
  snake(c, profile, pictures, colours);
  c.restore();
  c.lineWidth = 12;
  c.strokeStyle = colours.black;
  c.stroke(outline);
  c.restore();
}

/** The Oak, its hollows freed in honey, and the snake as far up it as it is. */
function theOak(c: CanvasRenderingContext2D, says: CardSays, climbed: number, pictures: Pictures, { honey, black, light }: Colours) {
  const [x, y, wide, high] = SPAN;
  c.drawImage(pictures.get(oak)!, x, y, wide, high);
  for (const { id, freed } of says.hollows) {
    // The Gate is the door, drawn with the trunk.
    if (id === 'propylaia') continue;
    const [cx, cy] = PLACES[id];
    const outline = cell(cx, cy, HOLLOW, true);
    c.fillStyle = freed ? honey : black;
    c.fill(outline);
    c.lineWidth = freed ? 3 : 1.5;
    c.strokeStyle = light;
    c.stroke(outline);
    if (freed) sigil(c, lookOf(shellById(id)).sigil, cx, cy, 42, black);
  }
  if (climbed > 0) c.drawImage(pictures.get(SNAKES[climbed - 1]!)!, x, y, wide, high);
}

/** The picture at the card's left. */
function left(c: CanvasRenderingContext2D, profile: Profile, says: CardSays, climbed: number, pictures: Pictures, colours: Colours) {
  c.save();
  c.beginPath();
  c.rect(LEFT.x, LEFT.y, LEFT.wide, LEFT.high);
  c.clip();
  c.fillStyle = colours.black;
  c.fillRect(LEFT.x, LEFT.y, LEFT.wide, LEFT.high);
  if (profile.ground === 'oak') {
    const [x, y, wide, high] = SPAN;
    const scale = LEFT.high / high;
    c.translate(LEFT.x + (LEFT.wide - wide * scale) / 2, LEFT.y);
    c.scale(scale, scale);
    c.translate(-x, -y);
    theOak(c, says, climbed, pictures, colours);
  } else {
    const scale = LEFT.high / SHEET.high;
    c.translate(LEFT.x + (LEFT.wide - SHEET.wide * scale) / 2, LEFT.y);
    c.scale(scale, scale);
    snake(c, profile, pictures, colours);
  }
  c.restore();
}

/** Writes `text` with its foot at `y`, made smaller until it fits in `room`. */
function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, weight: number, colour: string, room = END - x) {
  c.fillStyle = colour;
  c.font = `${weight} ${size}px Jost, sans-serif`;
  const wide = c.measureText(text).width;
  if (wide > room) c.font = `${weight} ${(size * room) / wide}px Jost, sans-serif`;
  c.fillText(text, x, y);
}

function figures(c: CanvasRenderingContext2D, says: CardSays, y: number, { ink, soft }: Colours) {
  let x = AT;
  for (const { figure, word } of says.figures) {
    write(c, figure, x, y, 50, 600, ink);
    const wide = c.measureText(figure).width;
    write(c, word, x, y + 28, 20, 400, soft);
    x += Math.max(wide, c.measureText(word).width) + 44;
  }
}

/** The twelve hollows, `inRow` to a row, the first row's top at `y`: those freed in their hue under their sigil. */
function hollows(c: CanvasRenderingContext2D, says: CardSays, y: number, inRow: number, { ink, paper }: Colours) {
  const gap = 8;
  const wide = Math.min((END - AT - gap * (inRow - 1)) / inRow, 72);
  const r = wide / Math.sqrt(3);
  says.hollows.forEach(({ id, freed }, i) => {
    const x = AT + wide / 2 + (i % inRow) * (wide + gap);
    const at = y + r + Math.floor(i / inRow) * (2 * r + gap);
    const outline = cell(x, at, r - 2);
    c.globalAlpha = freed ? 1 : 0.35;
    c.fillStyle = freed ? lookOf(shellById(id)).hue : paper;
    c.fill(outline);
    c.lineWidth = freed ? 3 : 2;
    c.strokeStyle = ink;
    c.stroke(outline);
    c.globalAlpha = 1;
    if (freed) sigil(c, lookOf(shellById(id)).sigil, x, at, wide * 0.58, paper);
  });
}

/** Each planet's share of the focus time, side by side. */
function planets(c: CanvasRenderingContext2D, says: CardSays, y: number, { ink, paper, planet: hue }: Colours) {
  const gap = 3;
  const least = 28;
  const room = END - AT - gap * (says.planets.length - 1) - least * says.planets.length;
  let x = AT;
  for (const { planet, share } of says.planets) {
    const wide = least + room * share;
    c.fillStyle = hue(planet);
    c.fillRect(x, y, wide, 34);
    c.fillStyle = planet === 'Sun' || planet === 'Moon' ? ink : paper;
    c.font = "400 20px 'Noto Sans Symbols', 'Noto Sans Symbols 2'";
    c.textAlign = 'center';
    c.fillText(PLANET_SYMBOL[planet], x + wide / 2, y + 24);
    c.textAlign = 'left';
    x += wide + gap;
  }
}

/** The weeks' focus as bars standing on a line at `foot`, the fullest `high`. */
function weeks(c: CanvasRenderingContext2D, bars: readonly number[], foot: number, high: number, { ink, honey }: Colours) {
  const gap = 5;
  const wide = (END - AT - gap * (bars.length - 1)) / bars.length;
  bars.forEach((share, i) => {
    if (share === 0) return;
    const [x, tall] = [AT + i * (wide + gap), Math.max(4, share * high)];
    c.fillStyle = honey;
    c.fillRect(x, foot - tall, wide, tall);
    c.lineWidth = 1.5;
    c.strokeStyle = ink;
    c.strokeRect(x + 0.75, foot - tall + 0.75, wide - 1.5, tall);
  });
  c.fillStyle = ink;
  c.fillRect(AT, foot, END - AT, 2);
}

/** Draws the whole card over `canvas`, however large that is, with the `pictures` gathered for it. */
export function drawCard(canvas: HTMLCanvasElement, profile: Profile, says: CardSays, climbed: number, pictures: Pictures): void {
  const c = canvas.getContext('2d');
  if (c === null) return;
  const all = colours();
  const { ink, paper, soft, black } = all;
  const onOak = profile.ground === 'oak';
  const scale = canvas.width / CARD.wide;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = black;
  c.fillRect(0, 0, CARD.wide, CARD.high);
  c.fillStyle = paper;
  c.fillRect(LEFT.x + LEFT.wide + 8, EDGE, CARD.wide - LEFT.x - LEFT.wide - 8 - EDGE, LEFT.high);
  left(c, profile, says, climbed, pictures, all);
  // On the Oak the snake itself is small, so its cell stands beside the name.
  const cellWide = says.weeks === null ? 170 : 120;
  if (onOak) head(c, profile, pictures, all, AT, 44, cellWide);
  const [x, y] = onOak ? [AT + cellWide + 26, 44 + cellWide * 0.6] : [AT, 98];
  write(c, says.name, x, y, 58, 600, ink);
  write(c, says.since, x, y + 36, 22, 400, soft);
  c.textAlign = 'right';
  write(c, SITE, END, FOOT, 19, 400, soft, 300);
  c.textAlign = 'left';
  if (says.weeks !== null) {
    figures(c, says, onOak ? 268 : 212, all);
    if (!onOak) hollows(c, says, 274, 12, all);
    if (says.planets.length > 0) planets(c, says, onOak ? 338 : 362, all);
    weeks(c, says.weeks, 562, onOak ? 160 : 140, all);
    write(c, 'focus, week by week', AT, FOOT, 19, 400, soft);
  } else {
    figures(c, says, onOak ? 350 : 222, all);
    if (!onOak) hollows(c, says, 290, 6, all);
    if (says.planets.length > 0) planets(c, says, onOak ? 440 : 496, all);
  }
}

/** The card as a picture to keep, at its own size. */
export async function cardPicture(profile: Profile, says: CardSays, climbed: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD.wide * SHARP;
  canvas.height = CARD.high * SHARP;
  drawCard(canvas, profile, says, climbed, await gather(profile, climbed));
  return new Promise((done, fail) => canvas.toBlob((picture) => (picture === null ? fail(new Error('no picture')) : done(picture)), 'image/png'));
}
