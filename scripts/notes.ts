/** Prints the newest release's notes as Markdown, for its page on GitHub (#697): `npm run -s notes`. */
import { asMarkdown, RELEASES } from '../src/ui/patchNotes';

console.log(asMarkdown(RELEASES[0]!));
