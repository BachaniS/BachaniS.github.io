import { useEffect, useRef } from 'react';
import { runTestCard } from '../lib/testcard';

/** The flat test card, for browsers that can't draw the television. */
export function TestCard({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? runTestCard(ref.current, active) : undefined), [active]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Pixel art in the middle of a TV test card: Somesh and an orange cat playing tic-tac-toe on a chalkboard, after the BBC's Test Card F."
    />
  );
}
