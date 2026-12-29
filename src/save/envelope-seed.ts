/**
 * A seed for a save that has no map, derived from its envelope's `savedAt`
 * and `revision` (FNV-1a over both), so laying one out stays pure: the same
 * save always gets the same Lilith.
 */
export function envelopeSeed(savedAt: unknown, revision: unknown): number {
  let h = 0x811c9dc5;
  for (const ch of `${String(savedAt)}:${String(revision)}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}
