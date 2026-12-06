/**
 * Development builds only (main.tsx guards the import with
 * `import.meta.env.DEV`, so production compiles it out): `?speed=30` plays
 * the host's time thirty times faster from the moment the page opens.
 */
export function speeded(wall: () => number, search: string): () => number {
  const factor = Number(new URLSearchParams(search).get('speed'));
  if (!Number.isFinite(factor) || factor <= 0) return wall;
  const start = wall();
  return () => start + (wall() - start) * factor;
}
