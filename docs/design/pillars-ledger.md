# Pillars, the fable and the Focus Engine: ledger

*Written by AI with the author, from a design grilling on 2026-12-26, in three rounds. What it settled binds through the glossary, the ADRs and spec 10. Nothing here is built.*

## Round 1, settled

- **Two homes.** The fable, the Pillars and the Tree are decided for Mindhive. The Focus Engine and the hive network are a project of their own: this grilling gives them a one-page outline in `focus-kit`, and nothing in them holds up the deeper hive's build.
- **Focus Pillar** is the engine's word for a lasting domain of a person's life. There are seven, one a planet, and the set is left open for others later. Mindhive shows a Pillar as its planet and never writes "Pillar" on a screen: on the Tree of Life the word already means Severity, Mercy and the Middle. Another game may draw the same Pillars its own way.
- **A focus session begins by choosing one of the seven planets.** There is no session on none. The session records the planet.
- **A habit is an optional label under a planet**: any number to a planet, moved at any time, put on a session before it or after it. Time belongs to the planet it was focused under, so moving a habit moves no past time. This replaces ADR 0011 and ADR 0028, whose rule kept "my running is ♂" true: choosing the planet at each session does that now.
- **The premise**: the shells are attention scattered and captured; the hive is attention gathered. A beaten shell is not destroyed. It is **banished** to its own habitation, the sphere it covered is **redeemed**, and what the player builds stands where it was.
- **A shell is "it", never "she" or "her"**, in copy, specs and code. The author: shells "have a disincarnate chaotic nature - should feel less like you're pushing against someone than against entropy".
- *(ADR 0042, 2026-12-29, replaced this and what the ledger says below of the rites, of Hekate's lines and of alchemical stages.)* **The Opening is Hekate's**: a wilderness, one drop of honey, and her voice. The drop is the player's attention, and becomes the Heart. She is a voice only, never drawn. One plain line still says what the game is and how a session works.
- **Propylaia stays the gate at the Tree's foot**, and all ten spheres keep their shells. The Tree is there from the start, dark. Each banished shell lights its sphere, and a serpent rises along the way climbed.
- **The first shared focus state serves the author alone**, on their own devices, with no accounts. Mindhive still works by itself in a browser, and sharing comes to other players later, as an option.

## Round 2, settled

- **A shell has no will.** Its hostile words change, and no rule with them: **Alarm** is **Unrest**, **Raid** is **Surge**, and "a rival hive" is "a hive come apart". Husk, demon, front and strike stay. The line over the map reads `Unrest 14 · 2 husks in 1:47`.
- **A shell's heart is the drop of attention it swallowed**, the same drop the hive began with, so the two hearts mirror each other. Royal jelly is attention won back. The Goal reads `Banish Lilith`, and the report `Lilith banished · 41 min in`.
- **A banished shell gathers again**, since entropy creeps back, and can be banished again. Its sphere stays redeemed for good.
- **Propylaia is passed, not banished.** The Goal reads `Pass the gate`, and Hekate opens the way. It plays as it did.
- **The rituals are the game's own rhythm**: beginning a focus session, tending, a breather, the swarm. Hekate teaches each once, the first time it is done. This is the parked tutorial (#507), with her lines (#347). Buttons keep their plain names; the mystery stays in her lines.
- **The climb is told by the lit spheres, the serpent and Hekate alone.** No alchemical stage is named, and nothing is added to learn.
- **Each planet's line can be the player's own**, in place of `Suits`. It is also what a dashboard or an agent reads.
- **Meaning first on the planner, the hive's gain below it, at today's numbers.** ☉ keeps counting all focus. A Pillar added beyond the seven feeds ☉ alone.
- **What the engine shares**: the Pillar, the phase (focus, breather or neither), when it began, its planned length, whether it is paused, and an optional label. Ended sessions are the history. Each game works out all else for itself.
- **Any of the player's devices may begin, pause, end or switch.** An agent only reads, unless the player asks it to act. Switching Pillar ends one session and begins the next, so a session has one Pillar.

## Round 3, settled

- **The engine is a small always-on service on a machine of the player's own**, reachable only on their private network: one plain web address for devices, and an MCP server for agents, reading the same state. Not WebMCP, which is a Chrome trial and lives in an open page.
- **Once connected, the engine owns sessions and history, and Mindhive follows it.** When the machine can't be reached Mindhive keeps its own time, as now, and sends the session later. Time that overlaps counts once. Mindhive's history becomes the engine's first history.
- **Focus begun away from the game is played when the game next opens**, with one return report for all of it since the last tending.
- **Time to the planned length is trusted; past it the player is asked**, on whichever device they come back to. #509 is still fixed in Mindhive by itself.
- **Intentions and the Almanac's rows belong to planets**, habits a breakdown inside. Intentions that meet on a planet are added.
- **The hive network only reinforces**, by mood and the right information. It never blocks, nags or polices. Hushing notifications in focus fits.
- **The dashboard listens first**: the active Pillar's symbol and hue, the clock, the player's own line, and what they chose to see for it. A desktop's theme and wallpaper would be a good second.
- **Hekate's lines are drafted for the author to rewrite**, the Opening and the four rites first.
- **The order**: sessions given to planets; then the shells' words; then the abilities and Samael as planned; then the Opening, the rites, the dark Tree and the Serpent. The engine runs beside them as its own project, once the first is in.

The author confirmed the whole on 2026-12-26. The terms are in `GLOSSARY.md`, the reasons in ADRs 0037 and 0038, the rules in `docs/spec/10-pillars-and-the-climb.md`.
