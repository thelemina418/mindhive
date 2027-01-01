import { begin, bounty, carriedDeedsOn, carriedOn, CONCEPTS, FLAGGED, groundOf, heartOf, initialState, isPlanet, isShellId, layOut, shellById, type Deeds, type GameState, type Orders } from '../engine/engine';
import { D } from '../engine/num';
import { encode } from './codec';
import { OLD_AIM_ENTRY, withAim, withOnlyUsable } from './aim-migration';
import { OLD_BEELINE_ENTRY, withBeeline } from './beeline-migration';
import { envelopeSeed } from './envelope-seed';
import { withCells } from './cells-migration';
import { withCombs } from './combs-migration';
import { OLD_DEMON_ENTRY, withDemons, withWoken } from './demons-migration';
import { withoutCutLayers } from './cut-migration';
import { withLevers } from './lever-migration';
import { withPropylaia } from './propylaia-migration';
import { withPowers } from './queen-migration';
import { withScout } from './scout-migration';
import { isOldVows, withVigil } from './vigil-migration';
import { withDemonRules } from './gamaliel-migration';
import { withHeart, withQueue } from './heart-migration';
import { withMagic } from './magic-migration';
import { withPollen } from './pollen-migration';
import { withPlanets } from './planet-migration';
import { withHeroes, withRenown, withUpgrades } from './hero-migration';
import { withHalt } from './halt-migration';
import { withAutoSwarm } from './auto-swarm-migration';
import { withKeptSlots, withSecondSlot } from './second-hive-migration';
import { withLimit } from './limit-migration';
import { withMovingDay } from './moving-day-migration';
import { withOrders, withReportCounts } from './early-migrations';
import { withAbilitiesTaken } from './abilities-migration';
import { withResearch } from './research-migration';
import { withJoined, withStory } from './story-migration';
import { withOneVow } from './one-vow-migration';
import { withWaxLaid } from './wax-migration';
import { withSurges } from './shell-words-migration';
import { withWorks } from './works-migration';
import { deedsFit, isPlain } from './shape';

/**
 * The save's envelope and how an older one is brought up to the current version: the migrations, one per version. What is written to storage and exported, as JSON. `format` tells the
 * rewrite's saves from the game as built's, whose envelopes had none (ADR
 * 0017). `state` is the GameState with every `Num` replaced by
 * `{ "$num": [sign, layer, mag] }`. `revision` rises by one with every write,
 * so a newer save can be told from an older.
 */
export interface SaveBlob {
  readonly format: typeof FORMAT;
  readonly version: number;
  readonly revision: number;
  /** Wall-clock ms of the write. */
  readonly savedAt: number;
  readonly state: unknown;
}

/** The rewrite's save format. */
export const FORMAT = 'hive';

/** The version a save is written at. Bump it, and add a migration, whenever the saved state's shape changes in a way old saves cannot load. */
export const SAVE_VERSION = 68;

/**
 * Migrations, keyed by the version they upgrade from: `MIGRATIONS[n]` turns a
 * version-n blob into a version-(n+1) blob, but 14 to 18, which each turn
 * straight into 19. A migration may meet a malformed
 * state; it passes it on and the shape check rejects it.
 */
export const MIGRATIONS: Readonly<Record<number, (blob: SaveBlob) => SaveBlob>> = {
  // 2 brings the map (spec 02): a fresh Lilith, seeded from the envelope.
  1: (blob) => ({ ...blob, version: 2,
    state: isPlain(blob.state) ? { ...blob.state, map: encode(layOut(envelopeSeed(blob.savedAt, blob.revision), LILITH)) } : blob.state,
  }),
  // 3 brings the hive's life (spec 02, The simulation): a fresh brood, nothing carried; the tally is version 20's.
  2: (blob) => ({
    ...blob, version: 3,
    state: isPlain(blob.state) ? { ...blob.state, hive: (({ tally: _, ...hive }) => hive)(initialState().hive) } : blob.state,
  }),
  // 4 brings the front's word (spec 02): nothing played yet, no ground gained or lost.
  3: (blob) => ({
    ...blob, version: 4,
    state: isPlain(blob.state) && isPlain(blob.state.hive) ? { ...blob.state, hive: { ...blob.state.hive, played: 0, gained: null, lost: null } } : blob.state,
  }),
  // 5 brings the return report (spec 03): the ground taken and lost so far, Lilith's fall, and no start kept for a session or report under way.
  4: (blob) => ({ ...blob, version: 5, state: withReportCounts(blob.state) }),
  // 6 brings the Grimoire (spec 03): nothing read, nothing flagged; the next pass of time flags what the hive already shows. A literal, not NO_GRIMOIRE: a migration writes version 6's shape whatever a new game's becomes.
  5: (blob) => ({ ...blob, version: 6, state: isPlain(blob.state) ? { ...blob.state, grimoire: { seen: [], flagged: [] } } : blob.state }),
  // 7 brings the orders and buildings (spec 04): the default orders, the bees cast as they were, the default plan, no buildings and nothing deployed or lost. Literals, as version 7 wrote them.
  6: (blob) => ({ ...blob, version: 7, state: withOrders(blob.state) }),
  // 8 brings strength (spec 05): no levels of any kind, no allowance points bought. A literal, as version 8 wrote it. A report owed is untouched: it reads no strength.
  7: (blob) => ({
    ...blob, version: 8,
    state: isPlain(blob.state) ? { ...blob.state, strength: { levels: { brood: 0, stingers: 0, wax: 0 }, points: 0 } } : blob.state,
  }),
  // 9 brings the ladder (spec 06): every older save attempts Lilith, the only shell before it, bound to no vows; her fall, if she has fallen, is recorded and paid.
  8: (blob) => ({ ...blob, version: 9, state: withLadder(blob.state) }),
  // 10 brings the carried plate (spec 07): owed if the save's planet time already reaches a planet level, else never. Planet time of the wrong shape is passed on for the shape check to reject.
  9: (blob) => ({ ...blob, version: 10, state: withCarried(blob.state) }),
  // 11 brings the spur, the nectary and the nurse (spec 07): none of either kind deployed or lost, in the hive's counts by kind and a return report's start's, and a nurse share of 0 with no nurses hatched. Shapes that don't fit are passed on for the shape check to reject.
  10: (blob) => ({ ...blob, version: 11, state: withNurses(withNewKindCounts(blob.state)) }),
  // 12 brings the carried plate's achievements (spec 08): owed if the save's built deeds award any, else never. Deeds of the wrong shape are passed on for the shape check to reject.
  11: (blob) => ({ ...blob, version: 12, state: withCarriedDeeds(blob.state) }),
  // 13 brings placement and sites (spec 04, Placement and sites; ADR 0018): the build plan dropped, no site made from it, no Temenos mark (an attempt in progress already had its Temenos building), and the build plan's Grimoire entry gone from those read.
  12: (blob) => ({ ...blob, version: 13, state: withSites(blob.state) }),
  // 14 renames the threshold shell Propylaia (ADR 0020): her old id in the ladder, its defeats and the bivouac's choice, and her Grimoire entry's old name among those read, become hers. Nothing else moves.
  13: (blob) => ({ ...blob, version: 14, state: withPropylaia(blob.state) }),
  // 19 brings the tended hive (spec 02, 04, 05 The tended hive; #350): an attempt in progress begins again on the same shell, and one plate says so. Versions 15 to 18 were written only by the tended hive's branch before #350, so each begins again the same way.
  14: tendedHive,
  15: tendedHive,
  16: tendedHive,
  17: tendedHive,
  18: tendedHive,
  // 20 brings the tally (#348): nothing counted, in the hive and in the start a session or report kept, under any tally already there.
  19: (blob) => ({ ...blob, version: 20, state: withTally(blob.state) }),
  // 21 renames the orders' `capped` to `onlyUsable`, the tick box No more soldiers than the front can use (GLOSSARY.md, Room avoids "cap"): its value kept, under what is there.
  20: (blob) => ({ ...blob, version: 21, state: withOnlyUsable(blob.state) }),
  // 22 brings the sheet (ADR 0024; #366): every older save follows the system's setting, as a new game did then. A literal, as version 22 wrote it.
  21: (blob) => ({ ...blob, version: 22, state: isPlain(blob.state) ? { ...blob.state, sheet: 'system' } : blob.state }),
  // 23 names the push the aim and takes the rally marker in as its fourth choice (ADR 0025; #383).
  22: (blob) => ({ ...blob, version: 23, state: withAim(blob.state) }),
  // 24 keeps the cells that changed hands, for the ticks on the session's line across a reload: none kept before it.
  23: (blob) => ({ ...blob, version: 24, state: isPlain(blob.state) && isPlain(blob.state.hive) ? { ...blob.state, hive: { ...blob.state.hive, changes: [] } } : blob.state }),
  // 25 keeps each change's cell, for a pip on the session's line to point to it (#400): the changes kept before it keep no cell, drawn but not pointed to.
  24: (blob) => ({ ...blob, version: 25 }),
  // 26 makes the comb a deposit's own build-up and names the allowance propolis (spec 04, Combs and propolis; #442).
  25: (blob) => ({ ...blob, version: 26, state: withCombs(blob.state) }),
  // 27 retires the pause between attempts and plans the next in tending (spec 06, Between shells; #443): a save in it swarms on load to the shell it had chosen.
  26: (blob) => ({ ...blob, version: 27, state: withScout(blob.state) }),
  // 28 takes every vow at a level and reads Unwalled as Vigil I (spec 06, Vows in levels; #444).
  27: (blob) => ({ ...blob, version: 28, state: withVigil(blob.state) }),
  // 29 brings the talismans (#445): none placed before it, every planet's points in hand.
  28: (blob) => ({ ...blob, version: 29, state: isPlain(blob.state) ? { ...blob.state, talismans: [] } : blob.state }),
  // 30 keeps the propolis each building or site was placed for, a further copy of a kind costing more (spec 04, Late buildings; #447): every one before it holds its kind's, as it was placed for.
  29: (blob) => ({ ...blob, version: 30, state: isPlain(blob.state) ? { ...blob.state, propolisHeld: isPlain(blob.state.propolisHeld) ? blob.state.propolisHeld : {} } : blob.state }),
  // 31 brings Somnium's pick and Regnum's cells (#448): no blessing picked before it, and the attempt under way begun on none. The virtues themselves are derived, never saved.
  30: (blob) => ({ ...blob, version: 31, state: isPlain(blob.state) ? { ...blob.state, somnium: Array.isArray(blob.state.somnium) ? blob.state.somnium : [], regnum: Array.isArray(blob.state.regnum) ? blob.state.regnum : [] } : blob.state }),
  // 32 brings Teth's soldiers (#449): none hatched before it. Whether a path is open is derived, never saved.
  31: (blob) => ({ ...blob, version: 32, state: isPlain(blob.state) && isPlain(blob.state.hive) ? { ...blob.state, hive: { ...blob.state.hive, sworn: typeof blob.state.hive.sworn === 'number' ? blob.state.hive.sworn : 0 } } : blob.state }),
  // 33 brings the demons' names (#454): the Grimoire's entry for them read under its old name is its Demon entry (`withDemons`).
  32: (blob) => ({ ...blob, version: 33, state: withDemons(blob.state) }),
  // 34 replaces the rally marker with the beeline (spec 04, The beeline; #455): a marker set is a beeline of that one cell (`withBeeline`).
  33: (blob) => ({ ...blob, version: 34, state: withBeeline(blob.state) }),
  // 35 keeps the demons an attempt has woken (spec 02, Demons): none before (`withWoken`).
  34: (blob) => ({ ...blob, version: 35, state: withWoken(blob.state) }),
  // 36 drops what the deeper hive cuts, and pays back the jelly Temenos cost (spec 09; #474).
  35: (blob) => ({ ...blob, version: 36, state: withoutCutLayers(blob.state) }),
  // 37 starts the hive afresh on the shell it was attacking, on the seven levers (spec 09, Saves; #475).
  36: (blob) => ({ ...blob, version: 37, state: withLevers(blob.state) }),
  // 38 lets cells rise without end and brings the builders' priority (spec 09, Cells; #476).
  37: (blob) => ({ ...blob, version: 38, state: withCells(blob.state) }),
  // 39 brings her surges and the chandlers who lay the wax, and takes out scaffolds and the walls to keep (spec 09, Push back; #479).
  38: (blob) => ({ ...blob, version: 39, state: withWaxLaid(blob.state) }),
  // 40 brings the Shrine and the melissae, and Gamaliel's own holds and surges (spec 09, The two arms; #482).
  39: (blob) => ({ ...blob, version: 40, state: withMagic(blob.state) }),
  // 41 brings a Queen power a lever and pays back what the old ones cost, and marks the shell it scouted (spec 09, What lasts; #480).
  40: (blob) => ({ ...blob, version: 41, state: withPowers(blob.state) }),
  // 42 brings Gamaliel's own holds and surges, and a Vepar that sends with her surges (spec 09, Demons; #483).
  41: (blob) => ({ ...blob, version: 42, state: withDemonRules(blob.state) }),
  // 43 takes the buildings off the map, into the Heart (ADR 0036; #520).
  42: (blob) => ({ ...blob, version: 43, state: withHeart(blob.state) }),
  // 44 makes the training queue a list of the next bees, in place of a rank of the castes (#521).
  43: (blob) => ({ ...blob, version: 44, state: withQueue(blob.state) }),
  // 45 brings the hive screen's single keys, on, as a new game has them (#524).
  44: (blob) => ({ ...blob, version: 45, state: isPlain(blob.state) ? { ...blob.state, keys: true } : blob.state }),
  // 46 brings the Works (spec 09, Works; #536): none on any cell, and none counted.
  45: (blob) => ({ ...blob, version: 46, state: withWorks(blob.state) }),
  // 47 gives a session to a planet, with a habit as its label (ADR 0037; #531).
  46: (blob) => ({ ...blob, version: 47, state: withPlanets(blob.state) }),
  // 48 names a shell's raids its surges, in the counts and the Grimoire's pages read (spec 10, The shells' words; #532).
  47: (blob) => ({ ...blob, version: 48, state: withSurges(blob.state) }),
  // 49 brings the Heroes (spec 09, Heroes; #537): none leads the hive under way.
  48: (blob) => ({ ...blob, version: 49, state: isPlain(blob.state) ? { ...blob.state, hero: null } : blob.state }),
  // 50 keeps the Heroes won and their trees (#538): one that leads the hive under way counts as picked.
  49: (blob) => ({ ...blob, version: 50, state: withHeroes(blob.state) }),
  // 51 starts each Hero with two abilities, and buys each upgrade by itself.
  50: (blob) => ({ ...blob, version: 51, state: withUpgrades(blob.state) }),
  // 52 grows a Hero with its own renown (#555): the jelly its tree cost comes back.
  51: (blob) => ({ ...blob, version: 52, state: withRenown(blob.state) }),
  // 53 adds the order to stop at the thorns, which no hive had been given.
  52: (blob) => ({ ...blob, version: 53, state: withHalt(blob.state) }),
  // 54 makes auto-swarm its own setting, off, with a shell always marked (#577).
  53: (blob) => ({ ...blob, version: 54, state: withAutoSwarm(blob.state) }),
  // 55 makes the stop at the thorns a limit on unrest, which may be a number (#580).
  54: (blob) => ({ ...blob, version: 55, state: withLimit(blob.state) }),
  // 56 takes down the Yard and the Rampart, and makes Raising day Moving day (#601).
  55: (blob) => ({ ...blob, version: 56, state: withMovingDay(blob.state) }),
  // 57 drops auto-swarm for the second hive's slot, not bought (#602).
  56: (blob) => ({ ...blob, version: 57, state: withSecondSlot(blob.state) }),
  // 58 has each of two hives keep its slot (#611).
  57: (blob) => ({ ...blob, version: 58, state: withKeptSlots(blob.state) }),
  // 59 brings the way numbers are written (#613): an older save takes the letters, as a new game does (#616).
  58: (blob) => ({ ...blob, version: 59, state: isPlain(blob.state) ? { ...blob.state, numbers: 'letters' } : blob.state }),
  // 60 brings pollen, the Dance floor and its scouts (#485).
  59: (blob) => ({ ...blob, version: 60, state: withPollen(blob.state) }),
  // 61 keeps the abilities a hive has taken (#486).
  60: (blob) => ({ ...blob, version: 61, state: withAbilitiesTaken(blob.state) }),
  // 62 makes the three vows one, in rising levels (#623).
  61: (blob) => ({ ...blob, version: 62, state: withOneVow(blob.state) }),
  // 63 keeps what of the story has been told (#533).
  62: (blob) => ({ ...blob, version: 63, state: withStory(blob.state) }),
  // 64 has each Hero join as it is met (ADR 0043).
  63: (blob) => ({ ...blob, version: 64, state: withJoined(blob.state) }),
  // 65 makes the Grimoire a dozen pages (#677): every one is new, so none is read.
  64: (blob) => ({ ...blob, version: 65, state: withPages(blob.state) }),
  // 65 brings the profile (#690): an older save has given no name, and wears the first skin. A literal, as version 66 wrote it.
  65: (blob) => ({ ...blob, version: 66, state: isPlain(blob.state) ? { ...blob.state, profile: { name: '', skin: 'ink', pose: 'calm', wears: 'none', ground: 'honey', hours: true } } : blob.state }),
  // 67 brings the Queen power over a new hive's honey: an older save has given nothing for it.
  66: (blob) => ({ ...blob, version: 67, state: isPlain(blob.state) && isPlain(blob.state.queen) ? { ...blob.state, queen: { ...blob.state.queen, stores: 0 } } : blob.state }),
  // 68 brings research (#716): the hive keeps its pollen and abilities, and queues nothing.
  67: (blob) => ({ ...blob, version: 68, state: withResearch(blob.state) }),
};

/** A version 64 state with none of the Grimoire's old entries read, and of its flags the two still asked. A literal, as version 65 wrote it. */
function withPages(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.grimoire) || !Array.isArray(state.grimoire.flagged)) return state;
  return { ...state, grimoire: { seen: [], flagged: state.grimoire.flagged.filter((f: unknown) => f === 'Deposit' || f === 'Beeline') } };
}

/** The order's choices before version 23, when it was the push. */
const OLD_PUSHES: readonly unknown[] = ['wide', 'deposits', 'heart'];
/** The Grimoire's entry for propolis before version 26 (`withCombs` renames it). */
const OLD_PROPOLIS_ENTRY = 'Allowance';

/** Nothing counted, as version 20 wrote it: a literal, whatever a new attempt's tally becomes. */
const EMPTY_TALLY = encode({
  made: D(0),
  hatched: 0,
  nursesHatched: 0,
  buildersHatched: 0,
  levels: 0,
  builtUp: { nursery: 0, lodge: 0, armoury: 0, comb: 0, chandlery: 0, nectary: 0 },
  builtUpHoney: D(0),
  waited: 0,
  waxLaid: 0,
  scaffolds: 0,
  scaffoldHoney: D(0),
  wallsEmptied: 0,
  husksCame: 0,
  husksDied: 0,
  lostTo: {},
  trained: 0,
  trainedByHive: 0,
  trainingHoney: D(0),
  harried: 0,
});

/**
 * A version 19 state with the hive's tally (#348): nothing counted in the
 * hive, nor in the start a session or report kept, so a report under way
 * counts from the load. Written under what is there (`tendedHive`'s rule),
 * so a tally a save already holds, as one older than 19 gets from
 * `attempt`, is kept.
 */
function withTally(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const counted = (holder: unknown): unknown => (isPlain(holder) ? { tally: EMPTY_TALLY, ...holder } : holder);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  return { ...state, hive: counted(state.hive), session: start(state.session), report: start(state.report) };
}

/**
 * A version 14 (to 18) blob with the tended hive's version 19 (#350). Every
 * field an attempt holds is written afresh by the engine (`begin`,
 * `attempt`), not as literals: the attempt begins again, as the engine
 * begins one now, so a half-played hive is never migrated onto warmth and
 * walls. Everything permanent is passed on untouched.
 *
 * Mid-attempt, the attempt on the shell attempted begins again as leaving
 * the bivouac begins one: the same seed, the attempt's own vows, the push (the
 * aim, from version 23) kept and the rally marker cleared, as the swarm clears
 * the beeline (#455); and the plate is owed. In the bivouac the choice is kept
 * and the attempt cleared as the swarm clears it, with no plate.
 *
 * Either way a session's or report's start is dropped (it counted an
 * attempt that no longer is: the report shows its header and its breather
 * banked), and the Grimoire's entries read and flags appeared keep only
 * concepts that still are (the retired Fort and Spur go; Wax stays).
 *
 * Adding a field later: one the attempt or the orders hold reaches every
 * save older than 19 through `attempt` and `DEFAULT_ORDERS` with no code
 * here; the next version's migration writes it under what is there
 * (`{ field: default, ...holder }`), never over it, so it is harmless on a
 * state this one wrote. A permanent field is added by the next version's
 * migration alone.
 */
function tendedHive(blob: SaveBlob): SaveBlob {
  return { ...blob, version: 19, state: begunAgain(blob.state) };
}

/** A version 14 to 18 state with its attempt begun again, or cleared in the bivouac; one whose shell, seed, vows or orders don't fit is passed on for the shape check to reject. */
function begunAgain(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder) || !isPlain(state.map) || !isPlain(state.orders)) return state;
  const { shell } = state.ladder;
  const { seed } = state.map;
  // The push, or the aim on a state written with the engine's orders of version 23 on. The swarm clears a rally marker, as it clears the beeline (#455).
  const push = state.orders.push ?? state.orders.aim;
  const vows: unknown = state.vows;
  if (!isShellId(shell) || typeof seed !== 'number') return state;
  if (!isOldVows(vows) || ![...OLD_PUSHES, 'rally', 'beeline'].includes(push)) return state;
  const held = { map: { seed }, orders: { aim: push, beeline: null } as Pick<Orders, 'aim' | 'beeline'> };
  const inBivouac = isPlain(state.bivouac);
  const begun = begin(held, shell);
  const known = (list: unknown, among: readonly string[]): unknown => (Array.isArray(list) ? list.filter((c) => among.includes(c)) : list);
  const grimoire = isPlain(state.grimoire) ? { ...state.grimoire, seen: known(state.grimoire.seen, [...CONCEPTS, OLD_AIM_ENTRY, OLD_PROPOLIS_ENTRY, OLD_DEMON_ENTRY, OLD_BEELINE_ENTRY]), flagged: known(state.grimoire.flagged, [...FLAGGED, OLD_BEELINE_ENTRY]) } : state.grimoire;
  // A session's start is null with none kept; a report's is absent, as on a report from an older save.
  const session = isPlain(state.session) ? { ...state.session, from: null } : state.session;
  const report = isPlain(state.report) ? (({ from: _, ...rest }) => rest)(state.report) : state.report;
  return {
    ...state,
    ...(encode(begun as unknown as GameState) as object),
    grimoire,
    session,
    report,
    beganAgain: inBivouac ? 'never' : 'owed',
  };
}

/** A version 12 state with sites and the Temenos mark in place of the build plan: the standing buildings kept, no sites, the mark `none`, and `Build plan` no longer among the entries read. */
function withSites(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { buildPlan: _plan, ...rest } = state;
  const grimoire = isPlain(state.grimoire) && Array.isArray(state.grimoire.seen) ? { ...state.grimoire, seen: state.grimoire.seen.filter((c: unknown) => c !== 'Build plan') } : state.grimoire;
  return { ...rest, sites: {}, temenos: 'none', grimoire };
}

/** A version 10 state with spur and nectary counts of 0 beside comb's and fort's: the hive's, and the start a session or report under way kept. */
function withNewKindCounts(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const counts = (byKind: unknown): unknown => (isPlain(byKind) ? { ...byKind, spur: 0, nectary: 0 } : byKind);
  const counted = (kept: unknown): unknown => (isPlain(kept) ? { ...kept, deployed: counts(kept.deployed), buildingsLost: counts(kept.buildingsLost) } : kept);
  const start = (holder: unknown): unknown => (isPlain(holder) && isPlain(holder.from) ? { ...holder, from: counted(holder.from) } : holder);
  return { ...state, hive: counted(state.hive), session: start(state.session), report: start(state.report) };
}

/** A version 10 state with a nurse share of 0 in its orders and no nurse brood: the soldiers' share, the brood and the rest as they were. */
function withNurses(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const orders = isPlain(state.orders) ? { ...state.orders, nurses: 0 } : state.orders;
  const hive = isPlain(state.hive) ? { ...state.hive, nurseBrood: 0 } : state.hive;
  return { ...state, orders, hive };
}

/** A version 11 state with `carriedDeeds`: owed if its built deeds award an achievement, else never owed. */
function withCarriedDeeds(state: unknown): unknown {
  if (!isPlain(state) || !deedsFit(state.deeds)) return state;
  return { ...state, carriedDeeds: carriedDeedsOn(state.deeds as Deeds | null) };
}

/** A version 9 state with `carried`: owed if its planet time already reaches a planet level, else never owed. */
function withCarried(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.planetTime)) return state;
  const planetTime = Object.fromEntries(Object.entries(state.planetTime).filter(([p, s]) => isPlanet(p) && typeof s === 'number'));
  return { ...state, carried: carriedOn({ planetTime }) };
}

/** Lilith, the shell every save before version 9 was laid out as. */
const LILITH = shellById('lilith');

/**
 * A version 8 state with spec 06's ladder: attempting Lilith, no Queen
 * powers, bound to no vows, out of the bivouac, and no royal jelly, unless her heart is held. Then her defeat is
 * recorded, with no vows, at the credited time saved, and her first bounty
 * paid (spec 06, Save). The bounty is the engine's, so a save migrated pays
 * what her first defeat pays in play. A return report's start keeps the
 * royal jelly there was then, so the report shows no tribute. Each session
 * in the history records the planet its time was credited to: its habit's
 * now, ☉ for none, as no habit could be re-attuned before version 9.
 */
function withLadder(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const habits: unknown[] = Array.isArray(state.habits) ? state.habits : [];
  const planetOf = (habit: unknown): unknown => {
    const kept = habits.find((h) => isPlain(h) && h.id === habit);
    return isPlain(kept) ? kept.planet : 'Sun';
  };
  const cells = isPlain(state.map) && isPlain(state.map.cells) ? state.map.cells : {};
  // Lilith's heart on the ground the map was laid out on: before #304 her rectangle's (`groundOf`).
  const heart = cells[heartOf(groundOf(LILITH, cells))];
  const fell = isPlain(heart) && heart.side === 'hive';
  const jelly = fell ? bounty(LILITH, []) : 0;
  // A return report's start keeps the royal jelly then: none if she fell after it, else all there is (no tribute was paid before version 9).
  const fellAt = isPlain(state.hive) && typeof state.hive.fellAt === 'number' ? state.hive.fellAt : null;
  const start = (from: unknown): unknown =>
    isPlain(from) ? { ...from, jelly: encode(D(fellAt !== null && typeof from.played === 'number' && fellAt > from.played ? 0 : jelly)) } : from;
  return {
    ...state,
    ladder: { shell: 'lilith', defeats: fell ? [{ shell: 'lilith', vows: [], credited: state.credited }] : [] },
    jelly: encode(D(jelly)),
    queen: { fecund: 0, viaticum: 0, quickening: 0, temenos: 0 },
    vows: [],
    bivouac: null,
    session: isPlain(state.session) ? { ...state.session, from: start(state.session.from) } : state.session,
    report: isPlain(state.report) ? { ...state.report, from: start(state.report.from) } : state.report,
    history: Array.isArray(state.history) ? state.history.map((e: unknown) => (isPlain(e) && e.kind === 'session' ? { ...e, planet: planetOf(e.habit) } : e)) : state.history,
  };
}
