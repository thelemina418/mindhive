/**
 * The save's envelope and how an older one is brought up to the current
 * version: the migrations, one per version.
 */

/**
 * What is written to storage and exported, as JSON. `format` tells the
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
export const SAVE_VERSION = 1;

/**
 * Migrations, keyed by the version they upgrade from: `MIGRATIONS[n]` turns a
 * version-n blob into a version-(n+1) blob. A migration may meet a malformed
 * state; it passes it on and the shape check rejects it.
 */
export const MIGRATIONS: Readonly<Record<number, (blob: SaveBlob) => SaveBlob>> = {};
