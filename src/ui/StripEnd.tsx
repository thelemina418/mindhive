/** The strip's end, on every screen: the way to the profile, the player's snake in its cell (#690), and the way to the Settings (#543). */
import type { Signal } from '@preact/signals';
import type { GameState } from '../engine/engine';
import { copyDue } from './copies';
import { notesDue } from './notesSeen';
import { Gear } from './sessionArt';
import { YourHead } from './YourHead';

export function StripEnd({ state: s, settings, profile, showsYou }: { state: GameState; settings: Signal<boolean>; profile: Signal<boolean>; showsYou: boolean }) {
  return (
    <>
      {/* From when the Almanac is a screen: there is something for the card to say. */}
      {showsYou && (
        <button type="button" class="profile-open" aria-label="Profile" aria-haspopup="dialog" onClick={() => (profile.value = true)}>
          <YourHead profile={s.profile} />
        </button>
      )}
      {/* From the first, always at the strip's end, the quiet dot on it once a copy of the save is worth taking (#629) or a release has notes not read yet (#699), never in a session. */}
      <button type="button" class="settings-open" aria-label="Settings" aria-haspopup="dialog" data-unseen={(s.session.mode === 'tending' && (copyDue(s.credited) || notesDue())) || undefined} onClick={() => (settings.value = true)}>
        <Gear />
      </button>
    </>
  );
}
