import * as React from "react";

/**
 * Keeps an element in the page until its CSS exit animation is over: `usePresence(open, ref)` stays
 * true after `open` turns false, for as long as the element animates (not at all when it does not:
 * reduced motion, tests). Put `data-state={open ? "open" : "closed"}` on the element and give the
 * closed state an animation. Opening again half-way simply cancels the wait.
 */
export function usePresence(open: boolean, ref: React.RefObject<HTMLElement | null>): boolean {
  const [present, setPresent] = React.useState(open);
  if (open && !present) setPresent(true);

  React.useEffect(() => {
    if (open || !present) return;
    let current = true;
    const done = () => {
      if (current) setPresent(false);
    };
    const running = ref.current?.getAnimations?.() ?? [];
    if (running.length === 0) done();
    else Promise.all(running.map((animation) => animation.finished)).then(done, done);
    return () => {
      current = false;
    };
  }, [open, present, ref]);

  return open || present;
}
