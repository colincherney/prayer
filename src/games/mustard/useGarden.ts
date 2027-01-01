// Mustard Seed: the gardens on this phone, one for each level. Each is read once, changed a move at a time, and saved
// after every one. Going to another level leaves the one you were in as it is: it waits.

import { useCallback, useEffect, useRef, useState } from 'react';

import type { Level } from '../level';
import { useLevel } from '../levels';
import { keyOf, useSaved } from '../saved';
import { type Dir, EASIER, move, moveOver, type Play, plantAgain, readPlay, type Show, type Step, still, takeBack } from './rules';

const readEasy = (raw: unknown) => readPlay(raw, 'easy');
const readHard = (raw: unknown) => readPlay(raw, 'hard');

/** One of them. */
function useGarden({ value: play, ready, save }: { value: Play; ready: boolean; save: (next: Play) => void }) {
  const [show, setShow] = useState<Show[] | null>(null);
  // Swipes can come faster than the page is drawn, so each one starts from here and not from what is on the page.
  const latest = useRef(play);
  useEffect(() => {
    latest.current = play;
  }, [play]);

  const act = useCallback(
    (what: (from: Play) => Step | null) => {
      const step = ready ? what(latest.current) : null;
      if (step) {
        latest.current = step.play;
        setShow(step.show);
        save(step.play);
      }
      return step;
    },
    [ready, save],
  );
  /** Everything stands where it is: for a garden that comes into view again. */
  const settle = useCallback(() => setShow(null), []);
  /** Something bigger has been grown at another level. */
  const reached = useCallback(
    (stage: number) => {
      const was = latest.current;
      if (stage <= Math.max(was.best, was.ever ?? 0)) return;
      latest.current = { ...was, ever: stage };
      save(latest.current);
    },
    [save],
  );
  return { play, ready, show: show ?? still(play.now), act, settle, reached };
}

export type Gardener = {
  level: Level;
  play: Play;
  /** False until what was saved has been read. Nothing can be done before then, or it would be lost. */
  ready: boolean;
  /** What to draw, and how each plant got to where it is. */
  show: readonly Show[];
  /** Goes to the garden of another level. */
  pick: (level: Level) => void;
  /** Each of these says what happened, or null when nothing could. */
  slide: (dir: Dir) => Step | null;
  back: () => Step | null;
  again: () => Step | null;
  /** The same plants, in the bed of the next easier level. */
  ease: () => Step | null;
};

export function useGardens(): Gardener {
  const medium = useGarden(useSaved(keyOf('mustard'), readPlay));
  const easy = useGarden(useSaved(keyOf('mustard', 'easy'), readEasy));
  const hard = useGarden(useSaved(keyOf('mustard', 'hard'), readHard));
  const { level, ready, setLevel } = useLevel('mustard');
  const all = { easy, medium, hard };
  const { play, show, act } = all[level];
  const { reached } = medium;

  const slide = useCallback(
    (dir: Dir) => {
      const step = act(from => move(from, dir));
      // the shelf on the Me tab shows the biggest of all, and looks for it in Medium's
      if (step?.first && level !== 'medium') reached(step.play.best);
      return step;
    },
    [act, level, reached],
  );
  const back = useCallback(() => act(takeBack), [act]);
  const again = useCallback(() => act(from => plantAgain(from, Date.now())), [act]);
  const pick = (next: Level) => {
    all[next].settle();
    setLevel(next);
  };
  const ease = () => {
    const to = EASIER[level];
    const step = to ? all[to].act(into => moveOver(play, into)) : null;
    if (step && to) setLevel(to);
    return step;
  };
  return { level, play, ready: ready && easy.ready && medium.ready && hard.ready, show, pick, slide, back, again, ease };
}
