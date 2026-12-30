/** The profile card's picture on the page (#690): the canvas `drawCard` draws, as sharp as the screen. The one saved is drawn apart, at its own size (`cardPicture`). */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Profile } from '../engine/engine';
import { cardWords, type CardSays } from './cardSays';
import { CARD, drawCard, gather } from './drawCard';

export function ProfileCard({ profile, says, climbed }: { profile: Profile; says: CardSays; climbed: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [wide, setWide] = useState<number>(CARD.wide);
  const [failed, setFailed] = useState(false);
  // As many pixels as the page gives it, so its small words stay sharp; again when the window changes.
  useEffect(() => {
    const measure = () => setWide(Math.round((canvas.current?.clientWidth || CARD.wide) * (window.devicePixelRatio || 1)));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  // Drawn again when what it shows changes, not at every tick of the clock.
  useEffect(() => {
    if (!canvas.current?.getContext('2d')) return;
    let still = true;
    gather(profile, climbed).then(
      (pictures) => {
        if (!still || canvas.current === null) return;
        setFailed(false);
        // Set only now: setting it wipes the canvas, and it would flash.
        canvas.current.width = wide;
        canvas.current.height = Math.round((wide * CARD.high) / CARD.wide);
        drawCard(canvas.current, profile, says, climbed, pictures);
      },
      () => still && setFailed(true),
    );
    return () => void (still = false);
  }, [JSON.stringify([profile, says, climbed, wide])]);
  return (
    <>
      <canvas ref={canvas} class="profile-card" role="img" aria-label={cardWords(says)} />
      {failed && <p class="card-failed">A picture didn’t load. Change a look to try again.</p>}
    </>
  );
}
