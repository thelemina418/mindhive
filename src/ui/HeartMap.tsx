/**
 * The map as chunk 01 has it: the Heart alone, an engraved pointy-top hex on
 * the dark ground. The shell and its ground come with spec 02.
 */

/** The Heart's hex, pointy-top, around the origin: its six corners as an SVG `points` list. */
const HEX = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 30);
  return `${(Math.cos(a) * 40).toFixed(2)},${(Math.sin(a) * 40).toFixed(2)}`;
}).join(' ');

export function HeartMap() {
  return (
    <svg class="map" viewBox="-120 -80 240 160" role="img" aria-label="The Heart">
      <polygon class="heart" points={HEX} />
      <polygon class="heart-inner" points={HEX} transform="scale(0.72)" />
    </svg>
  );
}
