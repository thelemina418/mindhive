/** `public/sw.js`, which keeps the game to open without a connection (ADR 0044; #679), run over a network and a cache of the test's own. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const SCRIPT = readFileSync('public/sw.js', 'utf8');
const ORIGIN = 'https://hive.test';

/** A build as it is served: its page, script, stylesheet, and the font only the stylesheet names. */
const build = (n: number): Record<string, string> => ({
  '/': `<script src="/assets/index-${n}.js"></script><link href="/assets/index-${n}.css">`,
  [`/assets/index-${n}.js`]: `build ${n}`,
  [`/assets/index-${n}.css`]: '@font-face{src:url(/assets/garamond.woff2)}',
  '/assets/garamond.woff2': 'font',
});

type Net = (path: string) => Promise<Response>;
const serving = (files: Record<string, string>): Net => async (path) => (path in files ? new Response(files[path]) : new Response('', { status: 404 }));
const down: Net = () => Promise.reject(new TypeError('no connection'));
const hanging: Net = () => new Promise(() => {});

/** The worker over `net`, installed. */
async function worker(first: Net) {
  let net = first;
  const held = new Map<string, Response>();
  const cache = {
    match: async (path: string) => held.get(path)?.clone(),
    put: async (path: string, response: Response) => void held.set(path, new Response(await response.text())),
    delete: async (path: string) => held.delete(path),
    keys: async () => [...held.keys()].map((path) => ({ url: ORIGIN + path })),
  };
  const heard = new Map<string, (event: unknown) => void>();
  const self = { addEventListener: (type: string, hear: (event: unknown) => void) => heard.set(type, hear), skipWaiting() {}, clients: { claim: async () => {} }, location: { origin: ORIGIN } };
  const fetched = (asked: string | { url: string }) => net(typeof asked === 'string' ? asked : new URL(asked.url).pathname);
  new Function('self', 'caches', 'fetch', SCRIPT)(self, { open: async () => cache }, fetched);
  /** Tells the worker of an event, and gives what it answers once all it waits on is done. */
  const tell = async (type: string, request?: object) => {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    heard.get(type)!({ request, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<Response>) => (answer = p) });
    const response = await answer;
    return { response, done: () => Promise.all(waits) };
  };
  const ask = (path: string, mode = 'cors', method = 'GET') => tell('fetch', { url: ORIGIN + path, mode, method });
  await tell('install').then(({ done }) => done()).catch(() => {});
  return {
    over: (next: Net) => void (net = next),
    /** Opens the page, and waits for it to be kept. */
    open: async () => {
      const { response, done } = await ask('/', 'navigate');
      if (net !== hanging) await done();
      return response!;
    },
    ask,
    kept: () => [...held.keys()].sort(),
  };
}

const text = async (r: Response) => r.text();

afterEach(() => void vi.useRealTimers());

describe('opening without a connection (ADR 0044; #679)', () => {
  it('keeps the page and every file it names on the first visit, a stylesheet’s font too', async () => {
    const sw = await worker(serving(build(1)));
    expect(sw.kept()).toEqual(Object.keys(build(1)).sort());
    sw.over(down);
    expect(await text(await sw.open())).toBe(build(1)['/']);
    expect(await text((await sw.ask('/assets/index-1.js')).response!)).toBe('build 1');
  });

  it('opens the newest build while there is a connection, and that one afterwards without, the old one let go', async () => {
    const sw = await worker(serving(build(1)));
    sw.over(serving(build(2)));
    expect(await text(await sw.open())).toBe(build(2)['/']);
    sw.over(down);
    expect(await text(await sw.open())).toBe(build(2)['/']);
    expect(sw.kept()).toEqual(Object.keys(build(2)).sort());
  });

  it('opens the copy when the connection hangs', async () => {
    const sw = await worker(serving(build(1)));
    vi.useFakeTimers();
    sw.over(hanging);
    const opened = sw.open();
    await vi.advanceTimersByTimeAsync(4000);
    expect(await text(await opened)).toBe(build(1)['/']);
  });

  it('opens the copy when the server fails', async () => {
    const sw = await worker(serving(build(1)));
    sw.over(async () => new Response('', { status: 503 }));
    expect(await text(await sw.open())).toBe(build(1)['/']);
  });

  it('keeps the last whole build when a new one can’t all be had', async () => {
    const sw = await worker(serving(build(1)));
    const { '/assets/index-2.css': _, ...torn } = build(2);
    sw.over(serving(torn));
    await sw.open();
    sw.over(down);
    expect(await text(await sw.open())).toBe(build(1)['/']);
    expect((await sw.ask('/assets/index-1.css')).response!.ok).toBe(true);
  });

  it('hands Next’s sign-in to the browser, and never keeps it or a page that isn’t the game', async () => {
    const sw = await worker(serving(build(1)));
    const signIn = Object.defineProperties(new Response(null), { type: { value: 'opaqueredirect' }, status: { value: 0 }, ok: { value: false } });
    sw.over(async () => signIn);
    expect(await sw.open()).toBe(signIn);
    sw.over(async () => new Response('<p>Sign in</p>'));
    await sw.open();
    sw.over(down);
    expect(await text(await sw.open())).toBe(build(1)['/']);
  });

  it('leaves alone what isn’t the page or a built file', async () => {
    const sw = await worker(serving(build(1)));
    expect((await sw.ask('/share.png')).response).toBeUndefined();
    expect((await sw.ask('/other', 'navigate')).response).toBeUndefined();
    expect((await sw.ask('/', 'navigate', 'POST')).response).toBeUndefined();
  });
});
