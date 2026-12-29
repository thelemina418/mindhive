/** Set by the build (`vite.config.ts`): package.json's version, and the commit built, empty where git isn't there to ask. */
declare const __VERSION__: string;
declare const __COMMIT__: string;

/** The build as a player reports it: `0.1.0 · 1a2b3c4`. The version moves only at a release, so on Next the commit tells two builds apart. */
export const version = [__VERSION__, __COMMIT__].filter(Boolean).join(' · ');

/** The author's form (#631). It opens empty: what goes on it is the player's to write. */
export const FEEDBACK_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdGHRSNCPyNt2607z9Bnt1PEwehZKR8dc9vlv14r6CwQEBirg/viewform';
