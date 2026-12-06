# 08: Rubedo and Multiplicatio (framework)

## Fixed

- The hive radius becomes 5 (91 cells, the lifetime maximum).
- **Kether at the Heart**: Spirit routed into the Heart fills the **Philosopher's Stone** through four colour stages (black, white, yellow, red), across several swarms. Stone progress survives swarms.
- **Automation**: auto-swarm when jelly gain passes a player-set threshold.
- **Completing the Stone** shows a quiet finale: no fanfare text, one engraved image, and the line `The Stone is made.` Then comes **Multiplicatio**.
- **Multiplicatio** is the endless post-game. Each further completion of the Stone multiplies the next. Numbers are expected to pass e308 and keep going; `fmt` already handles them.

## Improvise within

- The Rubedo varieties.
- The remaining paths, so that all 22 exist by the end.
- The scaling of Multiplicatio.

Guardrails as in 06.

## Pace targets

- The Stone is completed at about 250h cumulative.

## Amendments

These supersede issue #49 where it says otherwise.

- **The next Stone's size** (#54, ADR 0007). Stone *k* (the first is 1) needs the first Stone's Spirit × `growth^(k−1)` × `multiplier^(k(k−1)/2)`: its `growth^(k−1)` share, grown by the multiplier its Spirit is made at. Issue #49 gave the first's × `growth^(k−1)` alone, which no fixed `growth` keeps slower than the multiplier for every *k*. With the multiplier folded in, each Stone on the same hive takes `growth` times the hours of the last.
- **Numbers past e308** read as `fmt` prints them: `e1.2e308`, `ee399`, `ee1e12` (10^10^10^12). Issue #49's `ee12` is not a string `fmt` prints: 10^10^12 reads `e1e12`.
- **The anchor rule** (spec 15). An anchor is touched by a glyph of the path's other end on it or beside it, or joined to it by Conduits alone. Kether: a glyph beside the Heart. Chokmah: a glyph on or beside the Supernals cell. Malkuth: a glyph on any ring-5 cell other than the Supernals cell. Aleph (Heart–Supernals) is a deliberate Conduit run across the rings. This replaces the chain-based anchors of #56, #57 and #58.
