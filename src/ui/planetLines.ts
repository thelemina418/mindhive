/**
 * Each planet's one line of mythology and the practices it suits, as the
 * session planner shows them (spec 09, The panel; philosophy.md, Words 7;
 * #477). Approved by the author on 2026-12-25; all seven are here and nowhere else.
 */
import type { Planet } from '../engine/engine';

export interface PlanetLine {
  /** Who the planet is, in one line. */
  readonly myth: string;
  /** The practices it suits, read after `Suits`. */
  readonly suits: string;
}

export const PLANET_LINES: Readonly<Record<Planet, PlanetLine>> = {
  Saturn: { myth: 'The old god of sowing, whose temple kept the treasury of Rome.', suits: 'upkeep: cleaning, repairs, money, putting in order' },
  Jupiter: { myth: 'King of the sky, who gives with an open hand and makes things larger.', suits: 'making and building, study, teaching, long plans' },
  Mars: { myth: 'The god of war, who first stood guard over the farmer’s fields.', suits: 'training, sport, the hard task you have put off' },
  Sun: { myth: 'He crosses the whole sky each day, and everything lives by his light.', suits: 'your main work, whatever feeds the rest' },
  Venus: { myth: 'Born of the sea foam; grass grew wherever she stepped.', suits: 'people, beauty, music, cooking, a garden' },
  Mercury: { myth: 'The messenger, who goes between the gods, the living and the dead.', suits: 'reading, writing, languages, code' },
  Moon: { myth: 'She dies and comes back each month, and draws the sea after her.', suits: 'meditation, magick, dreams, a journal' },
};
