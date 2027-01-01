/**
 * The profile (spec 10, The profile card; #690), one sheet opened by the
 * player's snake at the strip's end: the card with their progress, their
 * name, how the snake is drawn, whether the card says how long they have
 * focused, and the card as a picture to keep or to share. A look not had yet
 * says which hollow gives it, and the ground of a hollow not met yet isn't
 * shown. The picture leaves the browser only when the player sends it.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { givenBy, GROUNDS, mayWear, NAME_ROOM, POSES, shellReadout, SKINS, WEARS, type Action, type GameState, type LocalDay, type LookPart, type Profile } from '../engine/engine';
import { cardSays } from './cardSays';
import { comesBy, lookName, PARTS } from './cardWords';
import { CELL_PATH } from './you';
import { cardPicture } from './drawCard';
import { saveBlob } from './keeper';
import { Modal } from './Modal';
import { ProfileCard } from './ProfileCard';
import { climbed } from './ShellTree';
import { YourHead } from './YourHead';

const NAME = 'mindhive-card.png';

/** Whether the browser can hand a picture on to another app. */
function canShare(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
  return navigator.canShare({ files: [new File([], NAME, { type: 'image/png' })] });
}

interface LooksProps<P extends LookPart> {
  state: GameState;
  part: P;
  looks: readonly Profile[P][];
  change: (change: Partial<Profile>) => void;
}

/** One part's looks, each drawn as the player's own snake with it: the one worn pressed, and the name of it, or of the one pointed at, beside the part's. */
function Looks<P extends LookPart>({ state: s, part, looks, change }: LooksProps<P>) {
  const [pointed, point] = useState<Profile[P] | null>(null);
  const known = (shell: string) => shellReadout(s, shell as Parameters<typeof shellReadout>[1]).known;
  const reads = (look: Profile[P]) => {
    if (mayWear(s, part, look)) return lookName(part, look);
    const met = part !== 'ground' || known(givenBy(part, look)!);
    return `${met ? lookName(part, look) : 'A hollow’s ground'} · ${comesBy(s, part, look, known)}`;
  };
  const id = `profile-${part}`;
  return (
    <div class="looks">
      <p>
        <span class="name" id={id}>
          {PARTS[part]}
        </span>
        <span class="reads" aria-hidden="true">
          {reads(pointed ?? s.profile[part])}
        </span>
      </p>
      <div role="group" aria-labelledby={id}>
        {looks.map((look) => {
          const had = mayWear(s, part, look);
          const hidden = !had && part === 'ground' && !known(givenBy(part, look)!);
          return (
            <button
              key={look}
              type="button"
              class="look"
              aria-label={reads(look)}
              aria-pressed={s.profile[part] === look}
              // Still reached by Tab, so it can say what gives it.
              aria-disabled={!had || undefined}
              onClick={() => had && change({ [part]: look })}
              onPointerEnter={() => point(look)}
              onPointerLeave={() => point(null)}
              onFocus={() => point(look)}
              onBlur={() => point(null)}
            >
              {hidden ? (
                <svg class="your-head" viewBox="35 17 430 494" aria-hidden="true">
                  <path class="unmet" d={CELL_PATH} />
                  <text x="250" y="330">
                    ?
                  </text>
                </svg>
              ) : (
                <YourHead profile={{ ...s.profile, [part]: look }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface ProfileSheetProps {
  state: GameState;
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
  localDay: LocalDay;
}

export function ProfileSheet(props: ProfileSheetProps) {
  return props.open.value ? <Sheet {...props} /> : null;
}

function Sheet({ state: s, open, dispatch, now, localDay }: ProfileSheetProps) {
  const [says, say] = useState('');
  const close = () => (open.value = false);
  const change = (to: Partial<Profile>) => dispatch({ type: 'setProfile', change: to, at: now() });
  const card = cardSays(s, localDay);
  const far = climbed(s);
  // Drawn before it is asked for, for a browser shares only straight from a press.
  const picture = useRef<Blob | null>(null);
  useEffect(() => {
    let still = true;
    picture.current = null;
    cardPicture(s.profile, card, far).then((drawn) => still && (picture.current = drawn), () => {});
    return () => void (still = false);
  }, [JSON.stringify([s.profile, card, far])]);
  const save = () => {
    if (picture.current === null) return say('The picture isn’t ready yet');
    saveBlob(NAME, picture.current);
    say('Saved');
  };
  const share = () => {
    if (picture.current === null) return say('The picture isn’t ready yet');
    // Sent back without choosing where is no failure.
    navigator.share({ files: [new File([picture.current], NAME, { type: 'image/png' })] }).catch((why: unknown) => (why as Error).name !== 'AbortError' && say('The picture couldn’t be shared'));
  };
  return (
    <Modal class="report-modal profile-modal" card="report settings profile" label="Profile" kind="profile" onDismiss={close} opensOn=".profile-close">
      <h2>Profile</h2>
      <div class="profile-halves">
        <div>
          <ProfileCard profile={s.profile} says={card} climbed={far} />
          <div class="setting">
            <span id="profile-hours">Focus time on the card</span>
            <span class="choice" role="group" aria-labelledby="profile-hours">
              {([true, false] as const).map((on) => (
                <button key={String(on)} type="button" aria-pressed={s.profile.hours === on} onClick={() => change({ hours: on })}>
                  {on ? 'on' : 'off'}
                </button>
              ))}
            </span>
          </div>
          <div class="profile-keep">
            <button type="button" onClick={save}>
              Save as image
            </button>
            {canShare() && (
              <button type="button" onClick={share}>
                Share
              </button>
            )}
            <span role="status">{says}</span>
          </div>
        </div>
        <div>
          <label class="setting">
            <span>Name</span>
            <input type="text" maxLength={NAME_ROOM} placeholder="Little one" autocomplete="off" value={s.profile.name} onInput={(e) => change({ name: e.currentTarget.value })} />
          </label>
          <Looks state={s} part="skin" looks={SKINS} change={change} />
          <Looks state={s} part="pose" looks={POSES} change={change} />
          <Looks state={s} part="wears" looks={WEARS} change={change} />
          <Looks state={s} part="ground" looks={GROUNDS} change={change} />
        </div>
      </div>
      <div class="settings-foot">
        <button type="button" class="settings-close profile-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}
