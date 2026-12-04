# Each honey upgrade does one thing on the layout

Partly supersedes ADR 0004: its pacing rules stand, its sign-to-ruler multiplier does not.

The zodiac was illegible and gave the player no choice. Each sign had two indirect effects (+0.25 to its ruler's route multiplier, +0.1 to its element's honey), and the 36 decans added a third layer, acting only through shapes and bought on top of them. Since each level's cost grew ×1.6 while its benefit grew linearly (ADR 0004), the cheapest level was almost always the best buy, whatever the layout: auto-buy did exactly that, and in play every sign's next level converged to the same price, so the column carried no information. A UI pass could have shown the effects, but could not have made one purchase better than another (#199).

So each system now has one job, and each purchase does one thing that depends on the layout:

- **Element levels** set what each element of qi is worth: Fire, Water, Air, Earth, and raw qi on a slower curve. From the start.
- **Signs**, from Albedo, act on qi of their element in the way their **modality** names: cardinal generates (each glyph tinting that element adds qi), fixed multiplies (once per route), mutable spreads (the element keeps part of its worth after another tint, and is drained less). The three reward a wide, a deep and a mixed hive. Any open sign may be bought at any time; there is no fixed order.
- **Dignity** alone strengthens a planet. Signs no longer strengthen their ruler; the ruler only opens the sign.
- **Decans** are found, not bought: a decan lights wherever its ruler's glyphs form its shape. A geometry factor, as ADR 0004 allows.

We considered keeping the signs as fixed stages of each element track (cardinal, then fixed, then mutable). We rejected it as too restrictive: the point is an open choice driven by the layout. We considered a new currency, and a third honey layer for Citrinitas to replace bought decans, and rejected both, since the complaint was too many purchases.

Two things make the choice legible, and are part of this decision rather than polish: every purchase shows the honey/s it would add to the current layout (#201), and the map shows tint, amount and placement deltas (#202). Auto-buy buys whatever adds the most honey/s for its price on the current layout, so Citrinitas automates the choice the player learned in Albedo.

ADR 0004's two rules still hold: anything bought repeatedly with honey grows production polynomially in its level, and a geometry factor never depends on a level. The whole honey economy is re-derived once, together with Dignity's steps (#192), under ADR 0005. A save from before it has its sign and decan levels cleared and the honey spent on them refunded.
