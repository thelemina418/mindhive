/** The abilities' numbers (spec 09, Pollen and abilities; #486), as the author played them on the prototype but for the Dance floor's: `TUNING.abilities`. Split from tuning.ts for its length. */
export const ABILITY_TUNING = {
  /** The raised level a building's first pair is offered at, and the one the second of the pair waits for, where both may be taken. */
  level: 5,
  second: 25,
  /** The pollen a hive's first ability costs, and × this for each it has taken. */
  price: 10,
  dearer: 3,
  /** What a deposit gives, and what every other cell does, × this. */
  richGround: 1.5,
  openMeadow: 3,
  /** The hatching, × this. */
  broodSong: 4 / 3,
  /** Each building's room, × `room`; the share of the hive that stays workers. */
  quickStudies: { room: 4 / 3, stay: 0.25 },
  /** Added to what each level of the Heart's cell multiplies every caste's work by. */
  foundations: 0.015,
  /** Soldiers' strike at the first cell of their aim, × this. */
  spearhead: 2,
  /** The share of a strike rating that counts. */
  rams: 0.5,
  /** The walls a cell holds, × `holds`, and the wax a husk takes, × `takes`. */
  thickWax: { holds: 2, takes: 0.75 },
  /** The share of its full hold a husk that dies on wax burns off each of the shell's cells beside it. */
  burningWax: 1 / 8,
  /** What a melissa past the places does, of one in them. */
  choir: 0.5,
  /** The pollen a scout brings, and what a pollen cell taken pays, × this. */
  fullBaskets: 3,
  /** The strike and the magic on a cell where scouts are, × this. */
  waggleDance: 2,
};
