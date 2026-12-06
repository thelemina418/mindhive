# Mindhive

An incremental game in which a hive (the mind) grows through real-world focus sessions: planetary glyphs channel elemental qi across a single hex grid, and paths on the Tree of Life connect them.

## Language

### The board

**Hive**:
The single-layer hex grid where all production happens. Its full extent is visible from the start, although most of it is sealed, occupied or under fog.
_Avoid_: Board (in player-facing copy), grid, comb, layer

**Cell**:
One hex of the hive. Cells are rare, precious and unlocked slowly.
_Avoid_: Tile, slot, hex

**Heart**:
The fixed central cell of the hive, from which the hive grows outward in rings. In Rubedo, Spirit that reaches it fills the Philosopher's Stone instead of making honey. On the Tree it is Kether's seat from the crossing on: the hive climbs outward to light Kether beyond the Abyss, then finds it at the centre (ADR 0014). Kether is never its name in copy.
_Avoid_: Kether cell, queen, core, origin

**Planet**:
One of the seven classical planets (♄ ♃ ♂ ☉ ♀ ☿ ☽). Each planet is a type that cells' contents belong to. The planets unlock gradually, starting with ☉ and ☽.
_Avoid_: Class, color, faction

**Path**:
One of the 22 connections on the Tree of Life, most between two planets. A path becomes active where its two ends touch on the hive: a glyph of one borders a glyph of the other, or Conduits alone join them. Its strength grows with the number of such touching pairs. In Rubedo an end may also be one of three anchors, touched by a glyph of the other end on it or beside it, or joined to it by Conduits alone: the Heart (Kether), touched from beside it; the Supernals cell (Chokmah), touched on it or beside it; or ring 5 (Malkuth), touched on any other ring-5 cell. Each path is named by its Hebrew letter and tarot trump.
_Avoid_: Chord, synergy, combo, link

**Path names**:
Each path is named by its Hebrew letter, following the Golden Dawn attributions. Nigredo: Samekh ☉–☽ (Temperance), Ayin ☉–☿ (Devil), Nun ☉–♀ (Death), Resh ☿–☽ (Sun), Tzaddi ♀–☽ (Star), Peh ☿–♀ (Tower). Albedo: Teth ♃–♂ (Strength), Lamed ♂–☉ (Justice), Yod ♃–☉ (Hermit), Kaph ♃–♀ (Wheel of Fortune), Mem ♂–☿ (Hanged Man). Citrinitas: Zain ♄–☉ (Lovers), Cheth ♄–♂ (Chariot). Rubedo: Beth Heart–♄ (Magician), Gimel Heart–☉ (High Priestess), Aleph Heart–Supernals (Fool), Daleth Supernals–♄ (Empress), Heh Supernals–☉ (Emperor), Vav Supernals–♃ (Hierophant), Tav ☽–ring 5 (Universe), Shin ☿–ring 5 (Judgement), Qoph ♀–ring 5 (Moon).
_Avoid_: Numbering paths, naming them by their trump alone

**Glyph**:
A planetary piece placed in a cell. It has a planet, a principle and an element affinity, and is placed from that planet's allowance.
_Avoid_: Module, unit, tower, piece

**Sigil**:
A non-planetary occult piece placed in a cell, such as a conduit or a ward, that shapes the hive's geometry. Sigils come from their own scarce allowance.
_Avoid_: Wire, spacer, connector, module

**Sanctum**:
A qliphah that holds a locked planet, marked with that planet's glyph. Conquering it unseals the planet for good. One sanctum holds the **Supernals** instead of a planet: conquering it crosses the **Abyss**.
_Avoid_: Boss, vault, gate

**Averse shell**:
A named greater qliphah in a Citrinitas hive, the averse of a planet or a sign. There are eighteen: six **planetary shells** and twelve **zodiacal shells**. Each fall is a milestone, counted when it falls, in whatever order the hive reaches them, and leaves its planet or sign **rectified**. ♄ has no shell: its averse, Satariel, is its sanctum.
_Avoid_: Boss, elite, named qliphah, miniboss

**Planetary shell**:
The averse shell of one of the six planets other than ♄, on ring 4's corners: Gamaliel ☽, Samael ☿, A'arab Zaraq ♀, Thagirion ☉, Golachab ♂, Gamchicoth ♃. Their resistance rises in that order from ring 4's own. The Supernals sanctum accepts Spirit only once the hive's six have fallen.
_Avoid_: Corner shell, greater shell

**Zodiacal shell**:
The averse shell of one of the twelve signs, at its ring's ordinary resistance: Ba'airiron ♈, Adimiron ♉, Tzalalimiron ♊, Shichiriron ♋, Shalehbiron ♌, Tzaphiriron ♍, A'abiriron ♎, Necheshthiron ♏, Nachashiron ♐, Dagdagiron ♑, Bahimiron ♒, Nashimiron ♓. Six lie on ring 3's corners and six on the middle cell of each side of ring 4, sign to cell drawn from the seed; one whose cell is a sanctum's moves to the next free cell along its ring.
_Avoid_: Lesser shell, sign shell

**Rectified**:
The state of a planet or sign whose averse shell has fallen in this hive, until the swarm. A rectified sign's levels count for a multiple in its effect, at the same cost; qi on a route through a rectified planet's glyphs is multiplied, once however many of them it passes (the planet's own multiplier, raised).
_Avoid_: Buffed, blessed, boosted, empowered

**Fog**:
The veil over unmapped cells, those beyond the current arc. Their extent shows through it, and the fog as a whole says what maps it, but its cells cannot be inspected or acted on.
_Avoid_: Darkness, void, unexplored

**Qliphah** (pl. **Qliphoth**):
A shell, the hostile presence that occupies sealed cells. Conquering it is how the hive gains cells.
_Avoid_: Enemy, monster, blocker

**Drain**:
The share of the qi leaving a glyph that the qliphoth beside it take: 5% for each sealed cell bordering the glyph, up to all of it. Conduits and the Heart are never drained.
_Avoid_: Leak, loss, damage, tax

**Target**:
The one qliphah, bordering the hive, that the hive is set to conquer. Every glyph bordering it diverts qi into it during focus sessions and breathers. The player chooses it only in tending, and not while an honesty report is owed. In every arc the hive always has a target while some glyph would divert into a bordering qliphah: whenever it has none, the hive chooses one itself, the bordering qliphah with the least resistance left that some glyph would divert into. A target the player chooses stays until it is conquered or the player chooses another.
_Avoid_: Focus, aim, selection, enemy

**Element-locked**:
Describes a qliphah that accepts diverted qi of one tint only. Its element's symbol shows inside its broken stroke.
_Avoid_: Shielded, immune

**Source**:
A glyph that emits raw qi of its own, such as Sol. Every route starts at a source.
_Avoid_: Emitter, generator, producer, spawner

**Route**:
The shortest unbroken chain of occupied cells along which a source's qi travels to the Heart. Among routes of equal length, qi takes the one past the target, then the one least drained.
_Avoid_: Path (a path is a Tree connection), line, pipe, chain

**Stranded**:
Describes a source with no route to the Heart. Its qi produces no honey.
_Avoid_: Disconnected, orphaned, idle

**Conduit**:
The first sigil: a cell that carries routes and paths but has no principle and no tint, and is never drained. It joins glyphs into one chain without changing their qi, and can run along the qliphoth where a glyph would be drained. Unsealing ☿ grants one Conduit for good; the Queen row adds more.
_Avoid_: Wire, spacer, bridge

**Variety names**:
Each variety has a proper name (Sol, Luna, Hermes, Aphrodite…), which is always shown next to its planet glyph.

**Second variety**:
A planet's second kind of glyph, available in Albedo from that planet's level 3. It comes alongside the level's +1 allowance, never instead of it: a planet's allowance is shared by all its varieties, and the player chooses which to place.
_Avoid_: Upgrade, evolution, replacement

**Thoth**:
☿'s second variety (Mercury, Air). It conducts in a straight line across one empty cell: a route may jump that cell, which counts as no distance for routing and path reach.
_Avoid_: Bridge, teleport, Hermes II

**Selene**:
☽'s second variety (Salt, Water). During a focus session it fixes Tide from every route beside it, not only the one through it. During a breather, glyphs beside it are not drained.
_Avoid_: Luna II, full moon, tide pool

**Helios**:
☉'s second variety (Sulphur, raw). A source like Sol whose qi shines in a straight line across any number of empty cells to the first glyph or sigil, or to the Heart: that line is one step, and the cells it crosses are not on the route.
_Avoid_: Beam, laser, Sol II

**Shemesh**:
☉'s third variety (Sulphur, Fire), granted at ☉ level 7 in Citrinitas. A source like Sol. The qi it sends into the Heart (its own, and any route's it passes on) arrives as **Spirit**, so it works only from ring 1. It is not a **Meeting**.
_Avoid_: Sol III, Spirit glyph, quickener

**Levanah**:
☽'s third variety (Salt, Water), granted at ☽ level 7 in Citrinitas. It fixes Tide like Luna. For **Meetings**, Levanah and the cells two steps from it in a straight line count as beside each other, whatever lies between; routes are unchanged.
_Avoid_: Luna III, mirror, reflector

**Kokab**:
☿'s third variety (Mercury, Air), granted at ☿ level 7 in Citrinitas. For **Meetings**, the qi leaving it carries every tint its route has taken so far, not only the last, so one route through Fire, Water and Earth glyphs, then Kokab, meets there.
_Avoid_: Hermes III, collector, prism

**Nogah**:
♀'s third variety (Mercury, Earth), granted at ♀ level 7 in Citrinitas. It links to the six cells two steps away that lie between the straight lines, each one step long for routing and path reach, whatever lies between.
_Avoid_: Aphrodite III, knight, bridge

**Ishtar**:
♀'s second variety (Mercury, Water). It diverts into the target from up to two cells away, so a glyph set back from the qliphoth, out of their drain, can still feed a conquest.
_Avoid_: Magnet, ranged, Aphrodite II

**Ares**:
♂'s first variety (Sulphur, Fire). The qi it diverts into the target counts ×2 against the qliphah's resistance; the doubling acts only on conquest, so it never reaches honey.
_Avoid_: Mars glyph, berserker, damage

**Enyalios**:
♂'s second variety (Mercury, Fire), granted at ♂ level 3 in Rubedo only. It charges: it diverts into the target from the end of any straight line of empty cells, however long, as well as from beside it. A glyph cut off from the qliphoth's drain can still feed a conquest down a clear line.
_Avoid_: Ares II, lancer, ranged

**Madim**:
♂'s third variety (Sulphur, Fire), granted at ♂ level 7 in Rubedo only. A source kindled by the qliphoth: it emits raw qi for each sealed cell beside it, and none with no qliphah beside it, so it burns brightest at the hive's edge and dims as the hive conquers around it.
_Avoid_: Ares III, torch, fire source

**Zeus**:
♃'s first variety (Sulphur, Air). The qi on any route passing Zeus or a glyph beside him is multiplied ×1.5, once per route however many such glyphs or Zeuses it passes. A geometry factor: it depends on the layout, never on a level.
_Avoid_: Jupiter glyph, aura, buff

**Marduk**:
♃'s second variety (Sulphur, Fire), granted at ♃ level 3 in Rubedo only. Zeus's factor reaching farther: the qi on any route passing within two cells of Marduk is multiplied ×1.5, once per route, and never again with a Zeus. A geometry factor.
_Avoid_: second Zeus, big aura, range buff

**Tzedek**:
♃'s third variety (Sulphur, Air), granted at ♃ level 7 in Rubedo only. The **Spirit carrier**: where a **Meeting** is at Tzedek or beside it, the meeting widens, and the qi leaving Tzedek and every glyph beside it is Spirit, so more routes carry Spirit into the Heart. Only a true meeting widens; a cell Tzedek widened widens nothing further.
_Avoid_: third Zeus, Spirit glyph, converter

**Kronos**:
♄'s first variety (Salt, Earth), granted when ♄ is unsealed and Citrinitas begins. Its Salt fixes no Tide. It works by restriction and crystallisation: it closes two of its sides to routes and leaves a crystal where its qi passes.
_Avoid_: Saturn glyph, blocker, wall

**Shabbathai**:
♄'s second variety (Salt, Air), granted at ♄ level 3 in Citrinitas. Kronos's counterpart: it closes the sides Kronos leaves open, so routes step to and from it only along its own ring, and like Kronos it leaves a crystal where its qi passes. Its Salt fixes no Tide.
_Avoid_: second Kronos, gate, turnstile

**Kaiwan**:
♄'s third variety (Salt, Earth), granted at ♄ level 7 in Rubedo only. It closes the sides it shares with the ring inward of it, so routes never step from it toward the Heart: a route coming in through it must turn along its ring. It is the corner between a Kronos spoke and a Shabbathai ring. Like them it leaves a crystal where its qi passes, and its Salt fixes no Tide.
_Avoid_: third Kronos, elbow, valve

### Resources

**Qi**:
The vital force that flows through the hive. It comes in elemental kinds and behaves according to the alchemical principles.
_Avoid_: Charge, energy, mana, nectar

**Element**:
The kind of a portion of qi: 🜂 Fire, 🜄 Water, 🜁 Air, 🜃 Earth, and later 🜀 Spirit.
_Avoid_: Subtype, flavor, color

**Spirit**:
The rare fifth element (🜀), which crowns the four and unlocks in Citrinitas. It forms only at a **Meeting** (or at the Heart by ☉'s **Shemesh**). No glyph tints qi Spirit, and Spirit is never tinted again. It has its own hue, used for nothing else. At the Heart it makes honey with no triplicity bonus.
_Avoid_: Aether, quintessence (as UI terms)

**Meeting**:
A glyph or Conduit that qi passes through, where the qi leaving the cell itself and the qi leaving the occupied cells beside it carry Fire, Water, Air and Earth between them. The Heart and stranded cells count for nothing. All the qi leaving a meeting is Spirit.
_Avoid_: Fusion, combo, synergy

**Principle**:
What a glyph does to qi: ☿ Mercury conducts it, 🜍 Sulphur multiplies it, 🜔 Salt fixes it.
_Avoid_: Verb, action, mode, behaviour type

**Raw qi**:
Qi that no glyph has tinted yet. It is emitted by ☉ sources.
_Avoid_: Neutral qi, base qi

**Tint**:
The element a glyph gives to the qi passing through it. The last tint wins, except over Spirit, which keeps its own.
_Avoid_: Convert, transmute (in UI), dye

**Tide**:
Qi fixed by ☽ glyphs during a focus session and released during the next breather.
_Avoid_: Reserve, bank, storage

**Diversion**:
The qi that a glyph bordering the targeted qliphah sends into its resistance, rather than on toward the Heart, at the share the **tithe** sets. During away time it is held: answering Working applies it, Not working drops it.
_Avoid_: Attack, damage, siphon

**Tithe**:
The share of its qi a glyph bordering the target diverts into it, chosen by the player in tending at the map's edge: Light, Even or Heavy. It is a setting kept across swarms, never changed by the hive's own targeting.
_Avoid_: Aggression, stance, priority

**Resistance**:
How much qi a qliphah must absorb before it is conquered. What it has absorbed is kept when the target changes; qi beyond its resistance is lost, unless Regrowth's reward carries it on to the next target.
_Avoid_: HP, health, armor

**Honey**:
The single spendable currency, which the hive refines from qi.
_Avoid_: Gold, points, nous, money

### Progression

**Allowance**:
The number of glyphs (or sigils) of a given kind that the player may have placed at once. Allowance is granted by progression, never drafted or rolled.
_Avoid_: Inventory, hand, draft, supply

**Goal**:
The single line that always names the next thing worth reaching. Exactly one is shown at a time.
_Avoid_: Quest, objective, mission, task

**Planet level**:
A planet's lifelong standing, earned through credited focus time in sessions whose **Hour** it is; ☉'s is earned through all credited focus time. It grants that planet's allowance and glyph varieties, and only ever rises.
_Avoid_: Planet XP (in UI), rank, tier

**Conquest**:
The automatic, gradual overcoming of a targeted qliphah by the glyphs that border it, during focus sessions and breathers. A conquered cell belongs to the hive until the next swarm.
_Avoid_: Combat, attack, battle, clear

**Swarm**:
The prestige reset: the hive is refounded with a new arrangement of qliphoth, keeping real-life progress and prestige currency. Taken by the player in tending, or, in Rubedo, by **auto-swarm** under the same rules. A swarm leads into the **bivouac**, and the new hive is founded from there.
_Avoid_: Prestige, rebirth, ascension, era (in player-facing copy)

**Bivouac**:
The pause between a swarm and the founding of the next hive. The old hive is gone and the new one is not yet founded. Royal jelly is spent on the Queen row here and nowhere else, so its upgrades are in place from the new hive's first moment. A planet's practice changes here and nowhere else: re-attuning a habit, or giving a planet whose habit was archived a new one. Vows are taken and set aside here and nowhere else. Founding the hive ends it.
_Avoid_: Ascension, limbo, interlude, shop

**Crystal**:
A cell's lasting multiplier left by ♄. At the end of each credited focus session, a cell holding a Kronos with qi passing through it becomes a crystal. It is a mark on the cell, not an occupant. It stays when Kronos moves on, until the swarm, and a route through it takes ×1.5 once, however many crystals it passes.
_Avoid_: buff, stack, charge

**Milestone**:
A moment the player sees when something new becomes reachable: an unlock, a reveal, a new variety, a Grimoire entry, or the Goal line moving on. A measurable step, such as a ring falling, is a milestone only when the game marks it as such a moment; a number rising on its own is not. Most milestones recur in every hive; a recurring one counts when it opens something in that hive (a new ring to target, a new Goal line), and needs grant nothing.
_Avoid_: Beat (in docs), achievement, checkpoint

**Flat stretch**:
Credited time within one hive with no milestone. The pacing law allows none longer than 3h, in every arc; past that, add something to reach rather than flatten costs.
_Avoid_: Gap, dead zone, grind

**Royal jelly**:
The prestige currency, carried from hive to hive across swarms.
_Avoid_: Prestige points, arete, essence

**Vow**:
A hardship the player binds the hive to in the bivouac, such as stronger or more stubborn qliphoth, in return for more royal jelly when it swarms. Vows stack, their rewards multiplying, and stay taken across swarms, auto-swarm included, until the player sets them aside in a bivouac. The first four: **Regrowth** (every qliphah regrows a share of its resistance while the hive produces, so each conquest is a race), **Hardening** (each conquest hardens the qliphoth bordering it), **Wards** (one qliphah per ring takes diverted qi only from two glyphs at once) and **Weight** (every resistance multiplied).
_Avoid_: Challenge, heat, pact, modifier, difficulty

**Fulfilled**:
The lasting state of a vow once a hive bound by it has conquered every cell it maps. Fulfilling a vow grants its one permanent reward, once.
_Avoid_: Completed, cleared, beaten

**Queen row**:
The row of permanent upgrades bought with royal jelly, shown only in the **bivouac**: starting honey, a honey multiplier, a conquest multiplier, permanent Conduit allowance and a starting kit.
_Avoid_: Prestige shop, upgrade tree, perks

**Conquest multiplier**:
The Queen row item that makes qi diverted into the target count more times against its resistance. It adds no honey: the route loses only the qi itself.
_Avoid_: Damage boost, attack, power

**Starting kit**:
Ring-1 cells a new hive opens with already conquered, bought on the Queen row. They count toward no conquest and no royal jelly.
_Avoid_: Head start, bonus

**Abyss**:
The great divide between the seven planets and the Supernals, and the hardest wall in the game. On the map it is ring 5, drawn as a dark ring from the moment ♄ is unsealed, with the Supernals sanctum on it. Conquering that sanctum crosses the Abyss: a permanent fact, kept by every swarm. The hive it fell in still draws it; a hive founded in Rubedo maps ring 5 as cells to conquer, with the Supernals cell open on it. From the crossing on, ring 5 is also Malkuth, the hive's lifetime edge, where the Tree's lowest paths anchor (ADR 0014).
_Avoid_: Wall, barrier

**Supernals**:
The three highest sephiroth beyond the Abyss, and the sanctum that holds them: one ring-5 cell, marked by three dim points. It accepts only Spirit, and its resistance is far beyond any ring's. Its points light one by one, Binah, Chokmah, then Kether, as the Spirit it has absorbed climbs toward its resistance; each is a milestone, and only the last crosses the Abyss.
_Avoid_: Boss, final gate

**Philosopher's Stone**:
The final project of Rubedo. In Rubedo, Spirit that reaches the Heart fills it instead of making honey, through four stages in turn, and its progress is kept by every swarm. Completing it ends the designed game.
_Avoid_: Endgame, win condition

**Stage**:
One of the Philosopher's Stone's four, Black, White, Yellow and Red, filled in turn by Spirit at the Heart. In the first Stone, White, Yellow and Red each wait for an amount of royal jelly paid in all; until it is paid the Stone holds full at the stage before.
_Avoid_: Phase, level, tier

**Finale**:
The quiet screen shown once, the first time a Philosopher's Stone is made: one engraved image of the completed Stone and the line `The Stone is made.` A click or any key leaves it, and it never shows again.
_Avoid_: Victory screen, ending, credits

**Multiplicatio**:
The endless post-game after the Stone is completed. A new Stone begins at Black, and each Stone made multiplies the qi every source emits: after *n* Stones by `multiplier^(n(n+1)/2)`, past e308 (ADR 0007). Each Stone needs more Spirit than its multiplier gives, so each takes longer than the last. Derived from the Stones made, never an arc.
_Avoid_: Endgame, infinity mode, NG+

**Arc**:
One of the four macro stages of the whole game, named for the stages of the Magnum Opus: Nigredo, Albedo, Citrinitas, Rubedo. Each arc adds new gameplay and automates the old. The arc is derived from the state (Nigredo until the first swarm, Albedo from it while ♄ is sealed, Citrinitas once ♄ is unsealed, Rubedo from the moment the Abyss is crossed), never stored (ADR 0006). Rubedo keeps Citrinitas's automation, adds auto-swarm and reaches ring 5, the lifetime maximum (91 cells); the hive the Abyss fell in keeps its cells and radius 4.
_Avoid_: Act, chapter, layer, era

**Zodiac**:
The honey upgrades, in two layers: the **Elements** from the start, and from Albedo the **Signs**, each shown under its element. Each level does one thing to the qi on the layout as it stands, and each shows the honey per second it would add to that layout in a focus session (its **gain**), or that it would add none.
_Avoid_: Upgrade shop, skill tree, perks

**Element level**:
How much qi of one element is worth when it makes honey, bought with honey a level at a time. There are five: Fire, Water, Air, Earth, and raw qi, whose value rises more slowly. Cleared by a swarm.
_Avoid_: Element upgrade, tier, bonus

**Sign**:
One of the twelve zodiac purchases of the second layer (♈ to ♓), from Albedo. A sign acts on qi of its element, in the way its **modality** names. Each opens once its ruler is unsealed, and any open sign may be bought at any time, a level at a time, with honey. Cleared by a swarm.
_Avoid_: Upgrade, perk, node

**Decan**:
One of the 36 ten-degree divisions of the zodiac, three per sign, each ruled by a planet in the Chaldean order, from Citrinitas. All 36 are revealed at once when ♄ is unsealed and stay revealed for good. A decan is never bought: it lights by itself wherever its ruler's glyphs form its shape on the map, and acts only on routes through that shape.
_Avoid_: Sub-sign, perk, node

**Shape**:
The arrangement a decan asks of its ruler's glyphs: a line (three in a straight line), a triangle (three mutually adjacent) or a ring (six around one cell). A layout condition, never a level.
_Avoid_: Pattern, formation, combo

**Modality**:
How a sign acts on qi of its element. **Cardinal** (♈ ♋ ♎ ♑) generates: each glyph that tints qi that element adds qi of its own. **Fixed** (♉ ♌ ♏ ♒) multiplies: that element's qi is multiplied once per route. **Mutable** (♊ ♍ ♐ ♓) spreads: that element's qi keeps part of its worth after another tint, and is drained less. So the three reward a wide, a deep and a mixed hive.
_Avoid_: Mode, quality, type

**Ruler**:
The planet that rules a sign: the sign opens once its ruler is unsealed. A sign does not strengthen its ruler; **Dignity** strengthens a planet.
_Avoid_: Owner, parent

**Auto-buy**:
Citrinitas's zodiac automation, set at the map's edge beside the tithe: whenever honey is credited (a visible focus session ending, a breather ending, a report answered Working), element and sign levels are bought one at a time, each time the one that adds the most honey per second for its price on the layout as it stands, until none that adds any is affordable. Never with a report owed, and never the Queen row. A permanent toggle, on by default and kept across swarms.
_Avoid_: Autobuyer, auto-purchase, automation (alone)

**Auto-swarm**:
Rubedo's swarm automation, granted by the arc and never bought: the player sets a royal jelly threshold, and whenever honey is credited (a visible focus session ending, a breather ending, a report answered Working), the hive swarms by itself if the jelly the swarm would pay has reached it. The same swarm as the player's, resetting and keeping the same things, except that it passes straight through the **bivouac**: it buys Queen row levels one at a time, the cheapest affordable level first, then founds the hive, and auto-buy runs on the new hive. A swarm the player takes always stops in the bivouac. Never with a report owed, never in a focus session or a breather. A setting, off by default and kept across swarms.
_Avoid_: Autoswarm, auto-prestige, auto-reset

**Triplicity**:
The three signs of one element, one of each modality (Fire ♈♌♐, Earth ♉♍♑, Air ♊♎♒, Water ♋♏♓), shown under that element.
_Avoid_: Group, set, family

**Variety**:
A distinct kind of glyph within a planet, unlocked at milestone planet levels. The planet's allowance is shared by its varieties.
_Avoid_: Subtype, upgrade, variant, model

**Dignity**:
A planet's standing in this hive, built by credited focus time on its habit since the hive was founded, and cleared by a swarm. It rises in steps, the first after one short session, and each step is a milestone. It multiplies the qi on every route that passes one of that planet's glyphs, once however many it passes. Credited time joins it when it settles: a session's trusted time as the session ends, held away time once answered Working; so the hive's rates hold still through a session. Distinct from **Planet level**, which is lifelong, and from **Rectified**, which a fallen shell gives.
_Avoid_: Charge, heat, focus bonus, fed

**Attunement**:
The link between a habit and its one planet. Each planet, ☉ included, holds at most one habit. A habit is re-attuned only in the bivouac, and earned planet level stays where it was.
_Avoid_: Assignment, tag, category

### Play cadence

**Focus session**:
A period of real-world focused work on one habit, planned or untimed, during which the hive produces without player input.
_Avoid_: Flow session (flow is what qi does), run, work session

**Plan**:
The habit, **Hour** and length the next focus session will use, kept between sessions and saved as soon as any is changed. When the habit and length are set, Begin starts the session at once.
_Avoid_: Preset, draft, setup

**Plan draft**:
A plan as it is being chosen in the Begin focus sheet: it may name a habit not yet made and a length not yet readable, and Begin starts from it. The **Plan** is a Plan draft that Begin could start, holding only existing habits.
_Avoid_: Draft alone (the saved **Plan** is never a draft), choice, selection

**Hour**:
The planet a focus session levels, chosen in the plan apart from its habit: any unsealed planet but ☉. A new plan starts on its habit's planet, and changing the habit leaves the Hour as it is. A session with no habit still has an Hour. Always written with its planet (`Hour ♃`), never alone, so it is not read as a length of time.
_Avoid_: Fed, aim, focus planet, level planet

**Untimed**:
Describes a focus session with no planned length: its clock counts up instead of down.
_Avoid_: Open-ended, endless, free session

**Overrun**:
Describes a planned focus session that has run past its planned length. Its clock counts up from the plan, and all of the time counts toward the session, up to the longest session allowed. A setting, on by default.
_Avoid_: Overtime, extra time, bonus time

**Away time**:
Focus time while the hive's tab was hidden that is held, not credited, until the honesty report is answered: in a planned session, hidden time past the planned length; in an untimed session, any hidden stretch longer than 30 minutes. Hidden time otherwise counts as working. The qi the hive would have diverted into its target in that time is held too: answered as working, the time credits each planet with its own share and the held qi is absorbed by the target, which may conquer it; otherwise the held time and all it made are dropped.
_Avoid_: Idle time, AFK

**Breather**:
A timed step away from the screen, banked at the end of a focus session and taken before the next one. While it runs, the hive progresses more strongly than in a focus session and has breather-only effects.
_Avoid_: Break, rest, pause

**Habit**:
A real-world practice the player works on during focus sessions. A habit is only a name and its attuned planet, and is the one practice of that planet. An **archived** habit leaves the plan and the Almanac's rows but keeps its history, and can be restored.
_Avoid_: Task, activity, skill

**Intention**:
A player-set daily target of focus time for a habit. It is tracked in the Almanac and has no effect on the hive.
_Avoid_: Daily goal (Goal is the signpost line), quota, streak

**Tending**:
The interactive time between focus sessions, when the player spends honey, arranges the hive and buys upgrades. The hive does not produce during tending.
_Avoid_: Upgrade mode, shop, edit mode, build phase

**Waits**:
What a legal action is held back by: a **focus session**, a **breather**, the **bivouac**, or a report owed (**away time** not yet answered). An action that waits is drawn disabled and does nothing; it acts once the wait is over. An action that is not legal at all (a cell not free, honey short, nothing to end) does not wait: it is refused. Spending honey, targeting and beginning wait for all four; the Queen row is spent in the bivouac and nowhere else. Placing waits for all but a report owed. The standing settings (tithe, auto-buy, auto-swarm) wait for all but the bivouac.
_Avoid_: Locked, blocked, gated (for the cadence)

### Interface

**Grimoire**:
The voluntary reference where concepts are explained. Nothing forces the player into it.
_Avoid_: Encyclopedia, help, tutorial, codex, wiki

**Almanac**:
The planning view: habit performance, intentions and session history. Nothing in the Almanac affects the hive.
_Avoid_: Planner, dashboard, stats page, journal

**Inspector**:
The fixed panel that shows the full readout of whatever the player has clicked.
_Avoid_: Tooltip, popover, details drawer

**Session bar**:
The fixed bar at the top of every screen that reports the current mode of play (tending, in focus, paused, breather), shows the clock, and holds the one action that moves the cadence on. It reports state; its buttons name the action they perform. In a focus session the clock itself is the control that pauses and resumes.
_Avoid_: Header, toolbar, console

**Ledger**:
The strip beneath the session bar that shows the hive's stores, the conquest of the target and the Goal: honey, royal jelly, Spirit. It shows in every mode and every view. Production is read here, never in the session bar: honey per second for the mode producing now, or in tending what the layout would make in a focus session. It reports; the one action it holds is Swarm.
_Avoid_: Resource bar, HUD, stats

**Tending panel**:
The panel beside the map, beneath the Inspector, where the player spends honey during tending: the zodiac, and the Queen row in the bivouac. Each part appears when the game discloses it. The hive's standing settings (the tithe, auto-buy and auto-swarm) are set at the map's edge, not here.
_Avoid_: Shop, sidebar, upgrades menu

**Planet row**:
The row beneath the ledger that shows all seven planets in every mode, after the arc's name and what the next arc needs. Each unsealed planet shows its level progress, its allowance left out of its allowance and its **Dignity**, and its glyphs are picked up from it; a rectified planet is marked until the swarm. Each sealed planet shows as its dim glyph. In every mode, the planet that is the plan's or the running session's **Hour** is marked at its level, and its habit's planet at its Dignity. Sigils sit at its end, set apart. The path letters are not in it: they stand by the map. DESIGN.md, the CSS and the tests call its drawn line the *planet bar*; it is the same thing.
_Avoid_: Hotbar, inventory, planet panel

**Focus panel**:
What stands where the tending panel stands during a focus session: everything tending shows, prices and readouts included, with every action that spends, places or targets disabled. Nothing is hidden during focus; only acting waits for tending.
_Avoid_: Flow panel, session stats, live view

**Opening**:
The quiet screen shown once, before the first screen, that says in a few dry lines what the game is and how its cadence works. It stays as the Grimoire's first entry.
_Avoid_: Tutorial, onboarding, intro, tour
