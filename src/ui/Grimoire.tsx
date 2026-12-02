import { signal, type Signal } from '@preact/signals';
import type { JSX } from 'preact';
import { TreeOfLife, TreePathRows } from './GrimoireTree';
import { inHue } from './ElementSymbol';
import { OPENING_TEXT } from './Opening';
import { textPresentation } from './glyph';
import { grimoireSections, inRubedo, isPath, PLANET_SYMBOL, type Action, type CONCEPTS, type Concept, type GameState, type PathName, type Planet, TUNING } from '../engine/engine';

/** One Grimoire entry's words: at most about 80, and one small diagram where it helps. */
export interface Entry {
  readonly title: string;
  readonly body: string;
  readonly diagram?: JSX.Element;
}

const SQRT3 = Math.sqrt(3);
/** Centre-to-corner size of a diagram hex. */
const R = 12;

/** A flat-top hex at (x, y) with an optional mark inside. */
function Hex({ x, y, mark, heart }: { x: number; y: number; mark?: string; heart?: boolean }) {
  const points = [0, 1, 2, 3, 4, 5]
    .map((i) => `${(x + R * Math.cos((Math.PI / 3) * i)).toFixed(1)},${(y + R * Math.sin((Math.PI / 3) * i)).toFixed(1)}`)
    .join(' ');
  return (
    <g class={heart ? 'heart' : undefined}>
      <polygon class="outline" points={points} />
      {mark && (
        <text x={x} y={y} text-anchor="middle" dominant-baseline="central">
          {inHue(mark, true)}
        </text>
      )}
    </g>
  );
}

/**
 * A row of hexes from a source on the left to the Heart on the right, the
 * qi's way drawn as a line beneath (tinted once a glyph has tinted it); each
 * cell marked by `marks`, the last being the Heart.
 */
function Row({ marks, label, tinted = false }: { marks: readonly string[]; label: string; tinted?: boolean }) {
  const step = R * 1.5 * 1.2;
  const width = step * (marks.length - 1) + 2 * R + 8;
  const y = R + 4;
  return (
    <svg class="diagram" viewBox={`0 0 ${width.toFixed(0)} ${(2 * R + 18).toFixed(0)}`} role="img" aria-label={label}>
      {marks.map((mark, i) => (
        <Hex x={R + 4 + i * step} y={y} mark={mark} heart={i === marks.length - 1} />
      ))}
      <line class={tinted ? 'qi tinted' : 'qi'} x1={R + 4} y1={2 * R + 12} x2={R + 4 + (marks.length - 1) * step} y2={2 * R + 12} />
    </svg>
  );
}

/** Two glyphs of a path's planets, touching, with the path drawn between them. */
function PathDiagram() {
  const h = R * SQRT3;
  const sun = { x: R + 2, y: h + 2 };
  const moon = { x: R * 2.5 + 2, y: h / 2 + 2 };
  return (
    <svg class="diagram" viewBox={`0 0 ${(R * 3.5 + 4).toFixed(0)} ${(h * 1.5 + 4).toFixed(0)}`} role="img" aria-label="☉ and ☽ touching, linked by a path">
      <Hex x={sun.x} y={sun.y} mark="☉" />
      <Hex x={moon.x} y={moon.y} mark="☽" />
      <line class="path" x1={sun.x} y1={sun.y} x2={moon.x} y2={moon.y} />
    </svg>
  );
}

/** The fixed entries. Plain, dry sentences in glossary terms (philosophy.md, Words). Paths have no entries of their own: they live on the Tree's (spec 15). */
const FIXED: Record<Exclude<(typeof CONCEPTS)[number], PathName>, Entry> = {
  Heart: {
    title: 'Heart',
    body: 'The fixed central cell of the hive. Qi that reaches the Heart becomes honey. The hive grows outward from it in rings. Nothing is placed on the Heart.',
    diagram: (
      <svg class="diagram" viewBox="0 0 30 30" role="img" aria-label="The Heart">
        <Hex x={15} y={15} heart />
      </svg>
    ),
  },
  Qliphoth: {
    title: 'Qliphoth',
    body: 'A qliphah is a shell that holds a sealed cell. A sealed cell takes no glyph and carries no qi. Conquering a qliphah adds its cell to the hive. A qliphah that holds a planet is a sanctum, and conquering it unseals that planet.',
  },
  'Element lock': {
    title: 'Element lock',
    body: 'Some qliphoth are element-locked: the element’s symbol shows inside the broken stroke, in its hue. A locked qliphah accepts only qi of that tint; any other element, or raw qi, passes it by. Raw qi is not Fire for a lock, though it counts as Fire for honey. Bring the right tint to its border to conquer it. Sanctums are never locked. A lock is Water, Air or Earth, and Fire only in hives founded once ♂ is unsealed.',
  },
  Sanctum: {
    title: 'Sanctum',
    body: 'A sanctum is a qliphah that holds a planet, marked with that planet’s dim glyph. Target it like any other qliphah. Conquering it unseals the planet for good: one of its glyphs joins the allowance, its levels add more, and habits can be attuned to it.',
  },
  Conquest: {
    title: 'Conquest',
    body: 'In tending, choose a qliphah that borders the hive as the target. During focus and breathers, every glyph beside the target diverts its tithe of the qi leaving it into the target’s resistance. Diverted qi makes no honey. Every qliphah beside a glyph also drains its qi, targeted or not. Once the target has taken its full resistance, its cell joins the hive.',
  },
  Tithe: {
    title: 'Tithe',
    body: 'The tithe sets how much of its qi each glyph beside the target diverts: Light a quarter, Even half, Heavy three quarters. A heavier tithe conquers sooner and makes less honey while it does. Ares and the Queen row’s conquest multiplier act on top of it. Set it in tending, on the three steps beside the Conquest bar. Every swarm keeps it.',
  },
  Sun: {
    title: '☉ Sun',
    body: '☉ glyphs are sources. Sol emits raw qi and multiplies the qi passing through it. Its qi makes honey only if a chain of occupied cells leads from it to the Heart.',
  },
  Moon: {
    title: '☽ Moon',
    body: '☽ glyphs hold qi back for later. During focus, Luna fixes a share of the qi passing through it into Tide, and tints the rest Water.',
  },
  Mercury: {
    title: '☿ Mercury',
    body: '☿ is unsealed. Hermes passes the qi entering it on without loss, and tints it Air. Habits can now be attuned to ☿, and ☿ levels grant more Hermes glyphs.',
  },
  Venus: {
    title: '♀ Venus',
    body: '♀ is unsealed. Aphrodite tints the qi passing through it Earth, and draws the qi of a source beside it into its own route. Habits can now be attuned to ♀, and ♀ levels grant more Aphrodite glyphs.',
  },
  Conduit: {
    title: '◇ Conduit',
    body: 'A Conduit is a sigil from the ☿ sanctum. It joins the glyphs beside it into one chain, so routes reach across it and glyphs it joins touch for paths, without changing their qi: it has no principle and no tint. The qliphoth never drain it, so it can run along the qliphoth where a glyph would lose qi. It diverts nothing, and adds nothing to a route’s honey. Unsealing ☿ grants one for good, in every hive after it.',
    diagram: <Row marks={['☉', '◇', '']} label="Qi from a ☉ source carried by a Conduit to the Heart" />,
  },
  // Titled Routes (spec 12), kept under its concept id so saves and the Goal's hint still find it.
  Route: {
    title: 'Routes',
    body: 'A route is the shortest chain of occupied cells qi follows from a source to the Heart, each glyph on it applying its principle once. Each planet’s signs act once on every route that passes one of its glyphs, however many it passes, so a route that winds through more planets collects more. A glyph beside the Heart can cut a route short, past planets it would meet. A source with no route is stranded, and makes no honey.',
    diagram: <Row marks={['☉', '☽', '']} label="Qi from a ☉ source through a ☽ glyph to the Heart" />,
  },
  Tint: {
    title: 'Tint',
    body: 'A glyph gives its element to the qi passing through it, and the last tint wins. Qi that reaches the Heart becomes honey, plus its element’s triplicity bonus. Raw qi counts as Fire.',
    diagram: <Row marks={['☉', '🜄', '']} label="Raw qi tinted Water on its way to the Heart" tinted />,
  },
  // Not listed (spec 15): its words are the Tree entry's second paragraph.
  Paths: {
    title: 'Paths',
    body: 'A path connects two planets on the Tree of Life. It is active where they touch: a glyph of each side by side, or joined by Conduits alone. More pairs, more strength. Each active path changes how the hive works: conquest on the paths of ♂, reach and rings on those of ♃. Two join ♄: crystals on Zain (♄–☉), conquest on Cheth (♄–♂). The strip beside the planets lists this arc’s paths; click a letter to read it in the Inspector.',
    diagram: <PathDiagram />,
  },
  Tree: {
    title: 'The Tree',
    body: 'The Tree of Life: ten sephiroth joined by 22 paths. Seven sephiroth are the planets. The Heart stands for the top one, the Supernals cell for the second, and ring 5 for the lowest. A path in full gold is active now; a faint one can be lit in this arc; a broken one waits for a later arc. Each path revealed has a row below; click it on the Tree to find its row.',
  },
  Tide: {
    title: 'Tide',
    body: 'Tide is qi fixed by ☽ glyphs during focus. It makes no honey while held. The next breather releases it at a steady rate, as honey.',
  },
  Breather: {
    title: 'Breather',
    body: 'A focus session long enough banks a breather. Take it before the next focus session and step away from the screen: the hive runs at ×2 and releases the Tide held. One breather is banked at a time.',
  },
  'Away time': {
    title: 'Away time',
    body: `Working in other apps hides the hive’s tab, and that time counts as focus. Only time that looks forgotten is held until you answer: in a planned session, hidden time past the plan; in an untimed one, a hidden stretch longer than ${TUNING.awayStretch / 60} minutes, all of it. Answer Working and it is credited, with the honey and conquest it held; answer Not working and it is dropped. Nothing can be bought until you answer.`,
  },
  Zodiac: {
    title: 'Zodiac',
    body: `The zodiac is a row of twelve signs, bought with honey in tending, a level at a time. Each sign has a ruler, the planet it strengthens: each level adds +${Math.round(TUNING.zodiac.rulerBonus * 100)}% to its ruler’s multiplier, which applies once on every route through that planet’s glyphs. The three signs of one element form a triplicity, and each level adds +${Math.round(TUNING.zodiac.triplicityBonus * 100)}% honey to qi of its element. Raw qi counts as Fire. A sign whose ruler is sealed cannot be bought.`,
  },
  Thoth: {
    title: '☿ Thoth',
    body: 'Thoth is the second ☿ variety, granted at ☿ level 3. It conducts in a straight line across one empty cell: a route may jump that cell, which counts as no distance, and glyphs either side of the jump touch for paths. It passes qi on without loss and tints it Air. Thoth and Hermes share the ☿ allowance; choose which to place.',
  },
  Selene: {
    title: '☽ Selene',
    body: `Selene is the second ☽ variety, granted at ☽ level 3. During focus she fixes ${Math.round(TUNING.salt * 100)}% of the qi on every route beside her into Tide, not only on the route through her, and tints the qi passing through her Water. She fixes from each route once. During a breather she fixes nothing, but the glyphs beside her, and she herself, are not drained. Selene and Luna share the ☽ allowance; choose which to place.`,
  },
  Helios: {
    title: '☉ Helios',
    body: `Helios is the second ☉ variety, granted at ☉ level 3. It is a source like Sol, emitting raw qi and multiplying it ×${TUNING.sulphur}, but its qi shines in a straight line across empty cells to the first glyph or sigil, or to the Heart, as one step. A qliphah stops the line. Glyphs at either end of the line touch for paths. Helios and Sol share the ☉ allowance; choose which to place.`,
  },
  Ishtar: {
    title: '♀ Ishtar',
    body: `Ishtar is the second ♀ variety, granted at ♀ level 3. She diverts into the target from up to ${TUNING.ishtarReach} cells away, where every other glyph must border it. Set back from the qliphoth, she escapes their drain and still feeds the conquest. She passes qi on without loss and tints it Water. Ishtar and Aphrodite share the ♀ allowance; choose which to place.`,
  },
  Swarm: {
    title: 'Swarm',
    body: 'Once ☿ and ♀ are unsealed, the hive can swarm from tending. It pays royal jelly and leads into the bivouac, where the next hive waits to be founded with new qliphoth, each a little harder. Honey, Tide, placement, conquests and sign levels reset. Planet levels, attunements, focus time, unsealed planets, royal jelly and the Queen row are kept: an unsealed planet’s sanctum waits as an ordinary qliphah.',
  },
  'Royal jelly': {
    title: 'Royal jelly',
    body: `Royal jelly is paid by each swarm and kept across all of them. It counts the cells the hive conquered, each sanctum as ${1 + TUNING.jelly.sanctum}, and grows gently with the honey the hive made: every tenfold of honey adds a tenth. It is rounded down. Honey held does not count, only honey made, so spending honey costs no jelly.`,
  },
  'Queen row': {
    title: 'Queen row',
    body: `The Queen row spends royal jelly on what no swarm takes away. Starting honey opens each new hive with honey. The honey multiplier adds ${Math.round(TUNING.queen.multiplier.step * 100)}% honey at the Heart per level. The conquest multiplier counts diverted qi ${TUNING.queen.conquest.step} more times against resistance per level. Conduit adds a Conduit to every hive. The starting kit opens cells beside the Heart as conquered; they pay no jelly. Each level costs more. In the bivouac, click buys one; shift-click buys all jelly covers.`,
  },
  Bivouac: {
    title: 'Bivouac',
    body: 'A swarm leads into the bivouac. The old hive is gone; the next one is drawn faintly from its seed. Here, and only here, royal jelly is spent on the Queen row, each purchase shown at once. No focus session or breather begins here; a banked breather waits. Found the hive ends it, and the new hive opens with everything bought. Auto-swarm passes through by itself.',
  },
  Mars: {
    title: '♂ Mars',
    body: '♂’s sanctum is on ring 3, on a cell that borders two cells of ring 2, so two glyphs can divert into it. Conquering it unseals ♂ for good: its first glyph and its allowance, attunement for habits, and the signs it rules, ♈ Aries and ♏ Scorpio. From then on, new hives may hold qliphoth locked to Fire.',
  },
  Ares: {
    title: '♂ Ares',
    body: `♂ is unsealed. Ares is a Sulphur glyph that tints the qi passing through it Fire. It helps only conquest: qi it diverts into the target counts ×${TUNING.ares} against the qliphah’s resistance, while the qi taken from its route, and so the honey forgone, is no more than any other glyph’s. It never multiplies honey. Ares is the glyph that can open a Fire-locked qliphah. Habits can now be attuned to ♂, and ♂ levels grant more Ares glyphs.`,
  },
  Enyalios: {
    title: '♂ Enyalios',
    body: 'Enyalios is the second ♂ variety, granted at ♂ level 3 once the Abyss is crossed. It charges: besides the target beside it, it diverts into a target at the end of any straight line of empty cells from it, however long. Anything on the line stops the charge. It passes qi on without loss and tints it Fire. Ares and Enyalios share the ♂ allowance; choose which to place.',
  },
  Madim: {
    title: '♂ Madim',
    body: `Madim is the third ♂ variety, granted at ♂ level 7 once the Abyss is crossed. A source the qliphoth kindle: it emits ${TUNING.madimKindling} raw qi/s for each sealed cell beside it, none with none, then multiplies it like Sol and tints it Fire. Those qliphoth drain it too, and it dims as they are conquered. Ares, Enyalios and Madim share the ♂ allowance; choose which to place.`,
  },
  Jupiter: {
    title: '♃ Jupiter',
    body: '♃’s sanctum is on a corner of ring 3, a cell that borders only one cell of ring 2, so a single glyph can divert into it. Conquering it unseals ♃ for good: its first glyph and its allowance, attunement for habits, and the signs it rules, ♐ Sagittarius and ♓ Pisces.',
  },
  Zeus: {
    title: '♃ Zeus',
    body: `♃ is unsealed. Zeus is a Sulphur glyph that tints the qi passing through it Air. The qi on any route that passes Zeus, or a glyph beside Zeus, is multiplied ×${TUNING.zeus}. Each route takes this once, however many such glyphs or Zeuses it passes. It comes from where Zeus stands, never from a level. Habits can now be attuned to ♃, and ♃ levels grant more Zeus glyphs.`,
  },
  Marduk: {
    title: '♃ Marduk',
    body: `Marduk is the second ♃ variety, granted at ♃ level 3 in Rubedo. His Sulphur is Zeus’s, reaching farther: the qi on any route that passes within two cells of Marduk is multiplied ×${TUNING.zeus}, once per route, and never again with a Zeus. It comes from where Marduk stands, never from a level. He tints passing qi Fire. Zeus, Marduk and Tzedek share the ♃ allowance; choose which to place.`,
  },
  Tzedek: {
    title: '♃ Tzedek',
    body: 'Tzedek is the third ♃ variety, granted at ♃ level 7 in Rubedo, and carries Spirit. Where a meeting is at Tzedek or beside him, the meeting widens: the qi leaving Tzedek and every glyph beside him is Spirit, so more routes send Spirit into the Heart to fill the Stone. Only a true meeting widens. He tints passing qi Air. Zeus, Marduk and Tzedek share the ♃ allowance; choose which to place.',
  },
  Saturn: {
    title: '♄ Saturn',
    body: '♄’s sanctum lies on ring 4, past the hive’s edge, on a cell bordering two cells of ring 3. It is mapped once ♂ and ♃ are unsealed and the swarms have paid enough royal jelly. Once the hive borders it, target it like any sanctum; its resistance is far greater. Conquering it unseals ♄ for good: its first glyph and allowance, attunement for habits, and its signs, ♑ Capricorn and ♒ Aquarius.',
  },
  Kronos: {
    title: '♄ Kronos',
    body: '♄ is unsealed, and Citrinitas begins. Kronos is a Salt glyph that tints the qi passing through it Earth. Its Salt fixes no Tide. Habits can now be attuned to ♄, and ♄ levels grant more Kronos glyphs. The hive ♄ fell in keeps its shape; hives founded from now on reach further.',
  },
  Shabbathai: {
    title: '♄ Shabbathai',
    body: `Shabbathai is the second ♄ variety, granted at ♄ level 3. Where Kronos closes the sides along its ring, Shabbathai closes the rest: qi steps to and from it only along its ring, turning a route sideways. Like Kronos, it leaves a crystal where its qi passes. Its Salt fixes no Tide; it tints passing qi Air. Shabbathai and Kronos share the ♄ allowance; choose which to place.`,
  },
  Kaiwan: {
    title: '♄ Kaiwan',
    body: 'Kaiwan is the third ♄ variety, granted at ♄ level 7 in Rubedo. It closes the sides toward the Heart: qi steps to it from outward or along its ring, never inward, so a route through it turns along its ring, joining a Kronos spoke to a Shabbathai ring. It leaves a crystal where its qi passes. Its Salt fixes no Tide; it tints passing qi Earth. Kronos, Shabbathai and Kaiwan share the ♄ allowance; choose which to place.',
  },
  Decans: {
    title: 'Decans',
    body: 'Each sign holds three decans of ten degrees, each ruled by a planet in the old Chaldean order. All 36 are revealed at once when ♄ is unsealed, and stay revealed in every later hive. They are bought with honey, and a swarm clears their levels as it clears the signs’. A decan acts only where its ruler’s glyphs form its shape: a line, a triangle or a ring. A route through that shape carries more of its ruler’s qi.',
  },
  Spirit: {
    title: '🜀 Spirit',
    body: 'Spirit, the fifth element, has formed. It forms at a meeting: a glyph or Conduit with qi passing through, where the qi leaving it and the qi leaving the cells beside it carry Fire, Water, Air and Earth between them. All the qi leaving a meeting is Spirit, and no glyph tints it again. At the Heart it makes honey like any qi, with no triplicity bonus. The Heart’s Inspector shows how much arrives.',
  },
  Shemesh: {
    title: '☉ Shemesh',
    body: 'Shemesh is the third ☉ variety, granted at ☉ level 7. Like Sol it is a Sulphur source, and it tints its qi Fire. The qi it sends into the Heart arrives as Spirit: its own and any route’s it passes on, so it must stand beside the Heart. That Spirit makes honey with no triplicity bonus. Sol, Helios and Shemesh share the ☉ allowance; choose which to place.',
  },
  Levanah: {
    title: '☽ Levanah',
    body: 'Levanah is the third ☽ variety, granted at ☽ level 7. Like Luna it is Salt, fixing a share of the qi through it into Tide, and it tints qi Water. Its Water reflects across a cell: for meetings, Levanah and the cells two steps from it in a straight line count as beside each other, whatever lies between. Routes are not changed. Luna, Selene and Levanah share the ☽ allowance; choose which to place.',
  },
  Kokab: {
    title: '☿ Kokab',
    body: 'Kokab is the third ☿ variety, granted at ☿ level 7. Like Hermes it passes qi on without loss, tinting it Air. The qi leaving it carries every tint its route has taken on the way, not only the last. So a single route through Fire, Water and Earth glyphs, then Kokab, is a meeting at Kokab, with nothing beside it. Hermes, Thoth and Kokab share the ☿ allowance; choose which to place.',
  },
  Nogah: {
    title: '♀ Nogah',
    body: 'Nogah is the third ♀ variety, granted at ♀ level 7. Like Aphrodite it passes qi on without loss, tinting it Earth. It links to the six cells two steps away that lie between the straight lines, as if they were beside it, so a route can step there in one and a path counts them as touching. Aphrodite, Ishtar and Nogah share the ♀ allowance; choose which to place.',
  },
  Abyss: {
    title: 'Abyss',
    body: 'Beyond ring 4 lies the Abyss, a dark ring between the hive and the Supernals, the three highest sephiroth. One cell of it is their sanctum, marked by three dim points. It accepts only Spirit: no other qi is diverted into it, whatever paths stand. Its resistance is far beyond any ring. It can be targeted once it borders the hive and the six planetary shells have fallen. Conquering it crosses the Abyss, for good.',
  },
  'Averse shells': {
    title: 'Averse shells',
    body: "Eighteen qliphoth in every hive past ♄ are the averse of a planet or a sign, the glyph upside down. Six planetary shells hold ring 4's corners: Gamaliel ☽, Samael ☿, A'arab Zaraq ♀, Thagirion ☉, Golachab ♂, Gamchicoth ♃. ♄'s averse, Satariel, held its sanctum. Twelve zodiacal shells, one for each sign, stand on rings 3 and 4. They fall in whatever order the hive reaches them. A fallen shell rectifies its planet or sign until the swarm.",
  },
  Stone: {
    title: "Philosopher's Stone",
    body: "The last work. Now that the Abyss is crossed, Spirit that reaches the Heart no longer makes honey: it fills the Philosopher's Stone instead, so every Spirit route sent inward is honey forgone. The Stone fills in four stages, Black, White, Yellow and Red, each in turn. It fills only in focus and breathers, a breather at ×2, and hidden time only once answered Working. Every swarm keeps it, so the work spans many hives.",
  },
  'Auto-swarm': {
    title: 'Auto-swarm',
    body: 'Past the Abyss the hive can swarm by itself. Set a threshold in royal jelly on the Auto-swarm control. Whenever a focus session or breather ends, or a report is answered Working, the hive swarms if a swarm would pay that much. It passes through the bivouac, buying Queen levels cheapest first, then founds the hive. A report owed waits for its answer. The setting is kept by every swarm.',
  },
  Multiplicatio: {
    title: 'Multiplicatio',
    body: 'The Stone, once made, multiplies itself. A new Stone begins at Black. Every Stone made multiplies the qi every glyph emits, each by more than the last, so honey, Spirit and Tide all grow with it, and every swarm keeps the multiplier. Each Stone asks for more Spirit than the last, more than its multiplier gives, so each takes longer. The work has no end.',
  },
  Dignity: {
    title: 'Dignity',
    body: "A planet's standing in this hive. Every hour of focus on its habit since the hive was founded adds to it, and away time only once answered Working. The qi on every route through one of its glyphs is multiplied by its Dignity, once however many of its glyphs the route passes, and the first hours count for most. ☉ has none: all focus feeds its level, and none its standing. A swarm clears every planet's Dignity; planet levels stay.",
  },
};

/** The Abyss entry's coda, once it is crossed. */
const ABYSS_CODA = 'The Abyss is crossed. The Supernals are reached, and every hive keeps it.';

/** The Grimoire's first entry: the Opening's words, the same as the plate's (#85). */
const OPENING_ENTRY: Entry = { title: 'Opening', body: OPENING_TEXT };

/** The Tree's entry (spec 15): its own words, then the Paths words, the paths' diagram with them. */
const TREE_ENTRY: Entry = { ...FIXED.Tree, body: `${FIXED.Tree.body}\n\n${FIXED.Paths.body}`, diagram: <PathDiagram /> };

/** The words of any concept, a planet's variety-to-come entries included. */
export function entryFor(concept: Concept): Entry {
  if (concept === 'Opening') return OPENING_ENTRY;
  // The Tree holds the Paths words, and stands for every path (spec 15).
  if (concept === 'Tree' || isPath(concept)) return TREE_ENTRY;
  if (concept in FIXED) return FIXED[concept as keyof typeof FIXED];
  const [planet, level] = concept.split(' ') as [Planet, string];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${symbol} ${planet} · Lv ${level}`,
    body: `${symbol} level ${level} marks a new ${symbol} variety to come, which comes into play in a later arc. For now the level grants one more ${symbol} glyph of allowance, like any other level.`,
  };
}

/**
 * Brings the list's first unseen entry into view as the list mounts. The list
 * scrolls inside its pane, so an unseen entry sorted below the fold carried its
 * dot out of sight while the entry point's dot lit (#93). One function for
 * every render, so Preact calls it on mount only, not on each frame.
 */
const revealUnseen = (list: HTMLUListElement | null): void => {
  list?.querySelector('button[data-unseen]')?.scrollIntoView({ block: 'nearest' });
};

/** The count toggle's own state when no signal is handed in: off on every load, never saved. */
const COUNTS = signal(false);

export interface GrimoireProps {
  state: GameState;
  /** The entry opened, shown below the list: UI state, never saved. */
  entry?: Signal<Concept | null> | undefined;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether each section shows its nameless count of entries yet to appear: UI state, off by default. */
  counts?: Signal<boolean> | undefined;
}

/**
 * The Grimoire view: the appeared entries by title. Opening one shows it in
 * place and marks it seen; each unseen entry carries the quiet dot until then,
 * the first of them scrolled into view as the view opens.
 */
export function Grimoire({ state, entry, dispatch, now, counts = COUNTS }: GrimoireProps) {
  const sections = grimoireSections(state);
  const listed = sections.flatMap((x) => x.entries);

  const opened = entry?.value && listed.some((e) => e.concept === entry.value) ? entry.value : null;
  const open = (concept: Concept) => {
    if (entry) entry.value = concept;
    dispatch({ type: 'markSeen', concept, at: now() });
  };
  const counting = counts.value;
  const shown = opened ? entryFor(opened) : null;
  return (
    // Two panes on a wide screen: the entries at the left, the opened one at the right. On a phone, the list or the entry, with a way back.
    <section class="grimoire" aria-label="Grimoire" data-open={opened ? true : undefined}>
      <nav class="grimoire-index" aria-label="Entries">
        {/* Named for a screen reader; the bar's view button already names it on screen. */}
        <h2 class="visually-hidden">Grimoire</h2>
        <ul class="grimoire-list" ref={revealUnseen}>
          {sections.map(({ title, entries, hidden }) => (
            <li key={title} class="grimoire-section">
              <h3>{title}</h3>
              <ul>
                {/* Each entry not yet opened carries the quiet unseen dot, as the entry point does. */}
                {entries.map(({ concept, seen, nested }) => (
                  <li key={concept} data-nested={nested}>
                    <button type="button" aria-pressed={concept === opened} data-unseen={!seen || undefined} onClick={() => open(concept)}>
                      {inHue(textPresentation(entryFor(concept).title))}
                    </button>
                  </li>
                ))}
              </ul>
              {/* Nameless: how many, never which (PRODUCT.md, disclosure is binding). */}
              {counting && hidden > 0 && <p class="grimoire-to-come">· {hidden} yet to appear</p>}
            </li>
          ))}
        </ul>
        <button type="button" class="quiet grimoire-count-toggle" aria-pressed={counting} onClick={() => (counts.value = !counting)}>
          Count entries to come
        </button>
      </nav>
      <div class="grimoire-page">
        {shown && opened ? (
          <article class="grimoire-entry" aria-label={shown.title}>
            <button type="button" class="quiet back" onClick={() => entry && (entry.value = null)}>
              All entries
            </button>
            <h3>{inHue(textPresentation(shown.title))}</h3>
            {shown.diagram}
            {opened === 'Tree' && <TreeOfLife state={state} />}
            {shown.body.split('\n\n').map((paragraph) => (
              <p>{inHue(textPresentation(paragraph))}</p>
            ))}
            {/* Each revealed path's row, its strength read live (spec 15). */}
            {opened === 'Tree' && <TreePathRows state={state} />}
            {opened === 'Abyss' && inRubedo(state) && <p class="coda">{ABYSS_CODA}</p>}
          </article>
        ) : (
          <p class="grimoire-empty">Open an entry from the list to read it.</p>
        )}
      </div>
    </section>
  );
}
