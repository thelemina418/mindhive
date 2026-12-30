---
status: accepted
---
# The game opens without a connection, from the last build that ran

The save lives in the browser, but until now the page had to be fetched each time, so on a plane there was no game. A service worker (`public/sw.js`) now keeps the page and every file it names. Agreed with the author on 2026-12-30 (#679).

- **Online, the network's page opens, never the kept one.** Next changes several times a day, and what the author is asked to look at must be what opens. After four seconds without an answer the kept page opens.
- **A page is kept only once all its files are, and as it opens.** So the kept build is the last one that ran. An older one could meet a save it can't read, and would set it aside and begin a new game (#629).
- **Only the page and `/assets/` are its business.** Next's sign-in is a redirect, which goes to the browser and is never kept.
- **It is a plain file, the same from build to build.** It reads what to keep from the page itself, so there is no list to generate.

## Consequences

- **The game can be installed as an app**, with a manifest and icons in `public/`. On an iPhone or iPad an installed app has storage of its own, so a game begun in Safari has to be brought over as a copy.
- **A file the game fetches later has to be under `/assets/`** and named in the page, its script or its stylesheet, or it will be missing offline. Vite's imports are.
- **Only a built page starts the worker**, so `npm run dev` never serves a kept file.
- **To be rid of it**, ship a `sw.js` that deletes the `mindhive` cache and unregisters itself. Removing the file leaves it running in browsers that have it.

## Considered options

- **The kept page first, the new one fetched behind it.** It opens faster, but the build seen is always one visit old.
- **Workbox, through a Vite plugin.** A dependency and a generated list, for what the page already says.
