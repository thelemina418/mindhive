/**
 * Keeps the game in the browser, so it opens without a connection (ADR 0044;
 * #679). Plain script, served as it is written: it names no build, so it is
 * the same file from one build to the next.
 *
 * Online, the page always comes from the network, so the newest build opens.
 * It is kept only once every file it names is, and the last one kept is what
 * opens when the network doesn't answer. So the copy kept is the last build
 * that ran, and doesn't meet a save newer than it can read.
 */
const CACHE = 'mindhive';
/** The one page there is. */
const PAGE = '/';
/** How long the network has to answer before the copy opens, in ms: a train's connection hangs more often than it fails. */
const PATIENCE = 4000;
/** A built file's address, which holds its contents' hash: one kept never goes out of date. */
const BUILT = /\/assets\/[\w.-]+/g;

/** The built files `text` names, each once. */
const named = (text) => [...new Set(text.match(BUILT) ?? [])];

/** A built file, from the copy kept or else the network, which is then kept. */
async function file(path) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(path);
  if (kept) return kept;
  const response = await fetch(path);
  // Kept before it is handed over: a build whose script runs is a build whose script is kept.
  if (response.ok && !response.redirected) await cache.put(path, response.clone()).catch(() => {});
  return response;
}

/** Keeps `page` and every file it names, theirs too, then lets go of any other build's. Throws, keeping the last page, when one can't be had. */
async function keepOne(page) {
  const html = await page.clone().text();
  const wanted = new Set(named(html));
  if (!wanted.size) throw new Error('not the game');
  /** Has `paths` kept, all at once, then what they name: a stylesheet's fonts, the script's woodcuts. */
  const fetchAll = (paths) =>
    Promise.all(
      paths.map(async (path) => {
        const response = await file(path);
        if (!response.ok || response.redirected) throw new Error(`no ${path}`);
        if (!/\.(css|js)$/.test(path)) return;
        const more = named(await response.clone().text()).filter((name) => !wanted.has(name));
        for (const name of more) wanted.add(name);
        await fetchAll(more);
      }),
    );
  await fetchAll([...wanted]);
  const cache = await caches.open(CACHE);
  await Promise.all([...wanted].map(async (path) => { if (!(await cache.match(path))) throw new Error(`no room for ${path}`); }));
  await cache.put(PAGE, page);
  for (const { url } of await cache.keys()) {
    const { pathname } = new URL(url);
    if (pathname !== PAGE && !wanted.has(pathname)) await cache.delete(pathname);
  }
}

/** Pages are kept one at a time, so none lets go of a file another is waiting on. */
let last = Promise.resolve();
const keep = (page) => (last = last.catch(() => {}).then(() => keepOne(page)));

/** The page asked for: the network's, or the copy kept when it fails or takes too long. */
async function open(event) {
  const kept = await (await caches.open(CACHE)).match(PAGE);
  const network = fetch(event.request);
  // Next's way to its sign-in is a redirect: handed to the browser, never kept.
  const copy = network.then((response) => (response.ok && !response.redirected ? response.clone() : null));
  event.waitUntil(copy.then((page) => page && keep(page)).catch(() => {}));
  if (!kept) return network;
  const waited = new Promise((done) => setTimeout(done, PATIENCE, kept));
  return Promise.race([network.then((response) => (response.status >= 500 ? kept : response)).catch(() => kept), waited]);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch(PAGE, { cache: 'no-cache', redirect: 'error' }).then((page) => (page.ok ? keep(page) : Promise.reject(new Error('no page')))));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request;
  const { origin, pathname } = new URL(url);
  if (method !== 'GET' || origin !== self.location.origin) return;
  if (mode === 'navigate' && pathname === PAGE) event.respondWith(open(event));
  else if (pathname.startsWith('/assets/')) event.respondWith(file(pathname));
});
