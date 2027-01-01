# 10: Pillars, the shells' words and the climb

*Settled with the author in a design grilling on 2026-12-26 (`docs/design/pillars-ledger.md`; ADRs 0037 and 0038). Part 1 is built (#531); parts 2 and 3 are not. It wins over specs 00 to 09 where they differ. No part of it moves the pace.*

Three builds, in this order. The abilities and Samael (spec 09) come between the second and the third.

## 1. A session is given to a planet

*Built by #531.*

- **The planner opens on the seven planets**, each with its symbol, its hue and what it means; one is always chosen before `Begin`. The planet last focused under is chosen already, so `Begin focus` still starts at once from a complete plan.
- **Meaning first.** The chosen planet shows its line of mythology and its own line, then, below, what it strengthens and the way to its next free level. The numbers are as they were.
- **Own line**: the player's words for what the planet means in their life, edited where it is read. While it is empty the planet's `Suits` line stands in its place, and clearing it brings that back.
- **A habit is an optional label.** The planner offers the chosen planet's habits and a new one. The Almanac's history sets, changes or clears a session's label after it. Moving a habit to another planet is immediate, and leaves past sessions on the planet they were focused under.
- **Re-attuning at the swarm goes**, with the Tree's rows for it and what waits in the save.
- **A session under a planet counts that planet's free levels half again**, ☉'s in a session under ☉. A session under ☉ credits ☉ alone; under any other, that planet and ☉.
- **The Almanac is by planet**: its focus time, its days and its intention, with its habits as a breakdown inside. History names the planet, then the label if there is one.
- **The return report's header** names the planet, then the label: `50 min of focus · ☿ Mercury · Writing`.
- **The save.** The plan's planet is its habit's, or none chosen where it had no habit. An intention moves from its habit to its planet, those of several active habits added; an archived habit's is dropped. A habit waiting to move at the swarm moves at once. A session running in the save keeps its habit's planet, ☉ for none. No second of credited time changes planet.
- **The plain player** chooses the seven in turn, as its seven habits were worked. Its times stand.

### As built

- **With no planet chosen**, in a new game or a save whose plan had no habit, the planner lists what each of the seven means under their tiles, and `Choose a planet` stands where the breather's line will. Nothing else asks.
- **Choosing a planet brings back the habit its last session had**, so a practice kept under it needs one press. `No habit` clears it.
- **A habit's name is taken once across all seven**, so a name says one thing in history. A planet has as many as the player likes.
- **A past session is offered only its own planet's habits**, and `Add habit` while it has none. Its planet and its minutes can't be changed.
- **A planet's page in the Almanac counts what was given to it** *(a row until #659)*. ☉'s is its own sessions, not all focus, though its level is from all of it. It has its last 30 days, its intention, and its habits with their time; a habit's time stays on the planet it was focused under when the habit moves.
- **The own line** holds 120 characters. Enter keeps it, Esc leaves it as it was. The planet's card in the Inspector shows it too.
- **Intentions that meet on a planet** are added, to a day at the most.

## 2. The shells' words

| Now | Becomes |
|---|---|
| she, her, hers, of a shell | it, its, the shell's |
| `Alarm 14 · 2 husks in 1:47` | `Unrest 14 · 2 husks in 1:47` |
| Raid, `Her raids` | Surge, `Surges` |
| a rival hive | a hive come apart |
| `Take Lilith’s heart` | `Banish Lilith` |
| `Lilith falls · 41 min in` | `Lilith banished · 41 min in` |
| `Take Propylaia’s heart` | `Pass the gate` |
| `Propylaia falls · 47 min in` | `The gate opens · 47 min in` |

- In copy and in the code's names, but for the migrations, which read old saves by their old words. `src/words.test.ts` keeps the old ones out, Hekate's "she" excepted.
- Where a sentence holds a demon or a cell as well as the shell, the shell is named (ADR 0038).
- Husk, demon, front, strike and hold stay.
- *Built (#532).* Beside the table: `Lilith is banished` once its heart is taken, `Swarms to Samael after Gamaliel`, and `banished 1` on the Tree; of Propylaia, `The gate is open`, and `passed 1` (`src/engine/shell-words.ts`). The panel's bell is three waves. The save is version 48.

## 3. The story, the cards and the Tree

*Rewritten on 2026-12-29 ([ADR 0042](../adr/0042-the-story-is-told-in-plates.md)): Hekate is drawn, the rites are no longer hers to teach, and each hollow has a gate's name.*

### The story

- **Plates**: a woodcut and the words under it or beside it, one at a time, with `Next`, `Back` and `Skip`. They teach nothing.
- **The title page** *(#674)* is what a game with no focus in it opens on: the bee in its cell with the twelve gates round it, as an old treatise's first leaf, the name, `A game you play by doing your own work.`, how that goes in three short sentences, and `Begin` or `Restore a save`, which reads a save's file. Under them it says what early access holds, that it is free, and where the save is kept (#632). On a phone all of it is one view. It is the one place that says what the game is, so the story needn't.
- **The Opening** is three *(the author, 2027-01-01: eight were too many before any play, so the desk, the waste, the sigil and the Gate's fire are gone)*: the Oak and what became of it; Hekate, coming out of the hollow in its trunk, who says what she saw and then who she is; and the snake in a ring round its comb, its eyes shut and Hekate its crown, asked for one breath, which is enough to make the first cell from. `Begin` leaves it for the first screen, Hekate's sigil passing over it first, and `Skip` goes straight there. It is never shown again by itself.
- **What it is about is mending the Oak**, a hollow at a time *(the author, 2027-01-01)*. What is told at a freed hollow says what has come back to life there, and where whoever was in it goes, for most of them have a place in a well Oak. It is not told as an initiation: a gate's name (`The First Gate: Calcination`) is in the Grimoire alone.
- **At each hollow**, one plate as the hive first comes to it and one once it is freed, over the hollow's own name. Each is told once, by itself, in tending, after the reports are closed. The Gate has only the second, for the Opening leads straight to its map. A hollow freed before tells nothing as a hive comes to it again. As a hive begins in another hollow Hekate's sigil passes over the screen after what is told there, and gives way to the map (`Passage.tsx`).
- **As each Hero is met** ([ADR 0043](../adr/0043-each-hero-is-met-in-the-story.md)), two plates of what it and Hekate say, each line after the name of who says it, after what the hollow tells. The Warrior is at the Gate, the Architect at Galleria and the Matriarch at Braula. A plain card then says that the Hero can now lead a hive, what it does, and that who leads is picked at the crossroads before the swarm (`Joined.tsx`).
- **As the old comb is restored** *(#693)*, one plate tells of it, at the crossroads (spec 09, **The old comb**).
- **As the crossroads are first opened** *(#347)*, one plate says what they are: Hekate's hall under the Oak, a door in it to every world, and whoever has come in by one round a hearth of honey. A save past the Gate already is told it too. The plain card follows it.
- **All that has been told may be read again** from the Oak's sheet.
- **A save that had already freed a hollow** when this arrived is not told it late.

**As built** (#533, #662): the Opening, the plates of the Gate and of every hollow from Galleria to Mellivora (#347), and the three meetings. `src/ui/storyWords.ts` holds the words and `scripts/story/` cuts the pictures (`npm run story`); `src/engine/story.ts` says what is owed, by `told`, which the save keeps from version 63. Nothing is told past Mellivora yet; a telling is added to `STORIES` and `TELLINGS`.

### The cards

The tutorial (#507, #675): plain cards, one at a time, and one on the crossroads; the words that name a control in bold. Each is in ink, with a ring round what it names *(#668)*. The two about the Buildings stand under them, in the panel. The others are in the Inspector's block until a cell is pressed, and so are those two on a phone *(#640)*, where they ring the `Hive` tab, and in a low window. A cell only pointed at doesn't take the block from a card, and one read during a session is let go as it ends, so closing the report never puts the card away *(the author, 2027-01-01)*. Which is shown is read from what has been done (`src/engine/cards.ts`), so nothing is stored and a save past what a card tells of never shows it. Those that ask for a building are for a hollow's first hive.

| Card | From | Until |
|---|---|---|
| Raise your first buildings *(2027-01-01)* | the first screen | its honey is spent, or the first session begins |
| Start a focus session | the first honey is spent | the first session begins |
| Spend what the hive made | the first session's end, and again wherever the breather's card is due *(the author, 2027-01-01)* | the honey covers no building, or the second begins |
| Back to your own work *(#681)* | the honey after the first session is spent | the second begins |
| Take a breather | a breather waiting, after two sessions, and the honey spent | one is taken, or five sessions are done |
| The front has stalled | a stall at the Gate, after two sessions, with the Armoury full and the honey to raise it | it is raised |
| Your planets keep your time | the first planet level, after two sessions | the next session begins |
| Swarm to the next hollow | the first hollow is freed | the first swarm |
| Place a Work *(#688)* | the Lodge allows one, after two sessions, on the first two hollows | one is placed |
| Give your royal jelly *(#681)* | Galleria, with none given and enough for a power | some is given |
| The hollow strikes back | Galleria | the Chandlery is raised past the level it lands with |
| Some ground blocks strikes | Braula | the Shrine is raised, so too |
| Send for pollen | Acherontia | the Dance floor is raised, so too, or there is something to study |
| Give your scouts something to study *(#716)* | something may be studied and nothing is queued, at Acherontia, with no ability had | something is queued, or an ability had |
| Give your royal jelly to the Queen, at the head of the crossroads *(#688)* | the first hollow is freed, or as on Galleria | some is given |
| Plan your next hive, there too | some is given | the first swarm |
| Choose who leads your next hive, there too *(the author, 2027-01-01)* | a second or third Hero has been met, and the hollow is freed | it is chosen, or the hive swarms |

The Queen comes first at the crossroads *(the author, 2026-12-30: a player who swarms past the powers has been let down, and the numbers aren't what to change)*. That card holds the page's one honey-coloured button, `Choose a power`, and `Swarm` is outlined until a power is had. The sheet says who each power makes faster and at what, how many the royal jelly covers, and which takes ground the soonest. Swarming without giving any is never stopped; its sheet says what is being left undone.

### The first hive

A new game's hive begins with an Armoury and a Lodge at level 1 and 720 honey (`newGame`, #668): enough for the Heart, the Nursery and a second level of any one building, so there are three things to raise before the first session *(the author, 2027-01-01; 300 before)*. With neither standing, a first session could take no ground, whatever was bought; with them it takes three or four cells in 25 minutes. A first session makes about 5,000 honey, so the 420 more is felt at the start alone, and the plain player of the pace runs doesn't have it. No other attempt begins so.

### The Tree

- **The Oak opens with the crossroads, once the Gate is passed** *(the author, 2026-12-30; it was to be there from the start)*. It is a woodcut of the trunk, the hollows knotholes in it, and the Gate is the door among its roots *(the author, 2027-01-01: as a twelfth hollow it had no place in the figure, which is the Tree of Life's ten and Da'ath)*. Each hollow freed is filled with honey, and the Serpent, the story's snake, has climbed out of the door to the next one (#534). The window keeps one size whichever hollow is chosen.

**As built** (#534): how far it has come is `climbed` (`src/ui/ShellTree.tsx`), read from the shells already beaten and stored nowhere. The trunk and the snake's twelve stages are cut by `npm run story` from `scripts/story/oak.ts`; it is black at first, lighter with each skin, white from Aethina's fall and gold at the top. The Gate is never chosen again, so nothing on the Oak reads it.

### Where early access ends

*(the author, 2026-12-30; #630)* Mellivora is the last hollow. Its second plate looks across the gap, and that is where the story stops for now. Nosema stands on the Oak, named and closed: `opens in a later update`. The crossroads say so once, at their head, until the hive leaves Mellivora. What is left to play is the hollows again, under their vows, and a second hive. A save with a hive on Nosema or past it, or a hollow freed there, plays on.

### The profile card

*(the author, 2026-12-30; #690)* The player's own snake, as the plates draw it but seen from the side: a name, a skin, a pose, something to wear and what is behind it. It is a small cell at the strip's end, there with the Almanac, that opens the profile: the card, what changes it, and the card as a picture of 1200 × 630 to save or to share.

- **Looks are earned, a few there from the start.** Skins: ink from the start, white from Aethina, gold from the top of the Oak, as the story sheds them. Poses: calm and tasting the air; asleep from Braula, striking from Acherontia. Worn: nothing or leaves; a bee from the Gate, a moon from Galleria, a crown from Mellivora. Behind it: honey; the Oak from the Gate, and each hollow's ground from that hollow: one large plain shape in two tones of its hue, light behind the ink snake and dark behind the white and the gold (`src/ui/youGrounds.ts`; the author, 2027-01-01, in place of the story's prints, whose own snake and bee showed behind the player's). One not had says which hollow gives it, and no hollow is named or shown before it is met. What is on stays on in a game started over.
- **The card says** the name, since when the hive has been kept, the hours of focus, the hollows freed and the sessions, each planet's share and the last 26 weeks. With the Oak behind it, the Oak stands at the card's left as far as it is climbed, and the snake in a cell by the name.
- **Focus time may be kept back** with one switch: the hours, the sessions and the weeks go. No habit, intention or planned time is ever on it.
- **It is a picture and nothing else.** It is drawn in the browser and leaves it only when the player sends it.

## Not here

The Focus Engine, the hive network and the dashboard: a project of their own, outlined in `focus-kit`. Mindhive works by itself without them, always.
