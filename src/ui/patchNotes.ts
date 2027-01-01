/**
 * What each release brought, newest first (#697): read in the game
 * (`PatchNotes.tsx`), and printed by `npm run -s notes` as the text of the
 * release on GitHub, so the two say the same. `**` marks a strong word.
 */
export interface Release {
  /** As package.json has it, without the `v`. */
  version: string;
  name: string;
  when: string;
  opening: readonly string[];
  parts: readonly { title: string; points: readonly string[] }[];
}

export const RELEASES: readonly Release[] = [
  {
    version: '0.3.0',
    name: 'Restoring the Oak',
    when: 'January 2027',
    opening: ['The story has been drawn again and told more simply, the first hive is easier to find your way around, and two things about building a hive have changed.'],
    parts: [
      {
        title: 'The story',
        points: [
          '**Every picture is new**, in larger and plainer shapes, with the little snake always seen from the side.',
          '**It is about restoring the Oak**, one hollow at a time. There is less to read before you play.',
          '**When you meet a Hero, the game says so**, and shows you where to choose who leads your next hive.',
        ],
      },
      {
        title: 'Building a hive',
        points: [
          '**Starting honey is a new Queen power.** Each level gives every later hive ten times the honey to begin with.',
          '**Each ability costs three times the last.** The first in a hive is still 10 pollen. Abilities you already have stay.',
          '**A building’s second ability waits for level 25**, once an acorn lets it have both.',
        ],
      },
      {
        title: 'Finding your way',
        points: [
          '**The first hive shows the whole screen from the start**, and points at what to press.',
          '**All that royal jelly buys is in one place**, on the Queen’s sheet. The old comb is there too.',
          '**A phone on its side has a layout of its own**, with the map beside the hive.',
          '**Husks fly smoothly**, and the paths of a large surge can be told apart.',
          'A tutorial card that comes up as a session ends now stays until you have read it.',
        ],
      },
    ],
  },
  {
    version: '0.2.2',
    name: 'A clearer way in',
    when: 'December 2026',
    opening: ['A small update for anyone opening the game for the first time, and for anyone playing on a phone.'],
    parts: [
      {
        title: 'What changed',
        points: [
          '**The title page says how the game is played**, and what early access holds.',
          '**Buttons on a phone are easier to press.** The smallest have grown, or answer to a wider touch.',
          '**A screen reader finds its way better**: the Hive screen and the story now have the landmarks and headings it moves by.',
        ],
      },
    ],
  },
  {
    version: '0.2.1',
    name: 'On a phone',
    when: 'December 2026',
    opening: ['The game now has a layout made for a phone. On a computer nothing has moved.'],
    parts: [
      {
        title: 'On a phone',
        points: [
          '**The screens are at your thumb.** Map, Hive, Crossroads, Almanac and Grimoire stand at the foot, with Begin focus above them. Choosing a session fits on one screen.',
          '**The map fills the screen**, and opens where the bees are at work. Tap a cell and its card comes up from the foot.',
          '**A session is quiet**: the clock, the map, Pause and End. The rest is a tap away.',
        ],
      },
      {
        title: 'Everywhere',
        points: ['A small dot by the gear says when there are new patch notes.'],
      },
    ],
  },
  {
    version: '0.2.0',
    name: 'Early access',
    when: 'December 2026',
    opening: [
      'Mindhive is an incremental game that grows while you focus on something else. Start a focus session, get on with your work, and your hive takes ground. When the session ends, look after the hive, then go again.',
      'This is a new game built over the first one. It is free, in the browser, with no account.',
    ],
    parts: [
      {
        title: 'What is here',
        points: [
          '**Eight hollows to free**, from the Gate to Mellivora, held by a wax moth, a bee-eater, a honey badger and others that prey on bees. Each asks for a different hive.',
          '**A story in woodcuts**: a little snake, an old oak, and Hekate of the Secret Hive.',
          '**Six castes of bee beside the workers**, seven buildings, Works to set down on the map, and Heroes to lead the hive.',
          '**Focus time by planet.** Give each session to one of the seven planets and to a habit of your own. The Almanac keeps your history, and lets you plan ahead.',
          '**A profile card**: your own snake, with your progress, to save as a picture.',
          '**Works offline** once it has been opened, on a light or a dark sheet.',
        ],
      },
      {
        title: 'If you played v0.1.0',
        points: ['Open the game in the same browser. Your focus time and habits come with you. The hive begins again, because it is a different game now.'],
      },
      {
        title: 'Good to know',
        points: [
          'The story stops at Mellivora for now. Four more hollows are on the Oak and open in later updates.',
          'Before 1.0 an update may ask a hive to begin its hollow again. Your focus time, planet levels and habits always stay.',
          'The save lives in your browser. Settings has a copy to keep as a file.',
          'It is made for a computer’s screen. It opens on a phone, but it isn’t at its best there yet.',
          'Something broken, confusing or good? The feedback form is in Settings.',
        ],
      },
    ],
  },
];

/** A release's notes as Markdown, for its page on GitHub, which draws the title itself. */
export function asMarkdown({ opening, parts }: Release): string {
  const part = ({ title, points }: Release['parts'][number]) => [`## ${title}`, points.length === 1 ? points[0]! : points.map((p) => `- ${p}`).join('\n')];
  return [...opening, ...parts.flatMap(part)].join('\n\n');
}
