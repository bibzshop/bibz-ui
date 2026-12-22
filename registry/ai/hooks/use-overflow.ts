import * as React from "react";

/**
 * Whether a box has more content than it shows, kept up to date as either changes.
 * A box that scrolls must be reachable by keyboard: give it `tabIndex={overflows ? 0 : undefined}`,
 * so it is a tab stop only when there is something to scroll.
 */
export function useOverflow<T extends HTMLElement>(): readonly [React.RefObject<T | null>, boolean] {
  const ref = React.useRef<T>(null);
  const [overflows, setOverflows] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => setOverflows(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    const watchContent = () => {
      for (const child of el.children) observer.observe(child);
    };
    watchContent();
    // The content may be swapped whole (another file, colours that arrive).
    const swaps = new MutationObserver(watchContent);
    swaps.observe(el, { childList: true });
    return () => {
      observer.disconnect();
      swaps.disconnect();
    };
  }, []);
  return [ref, overflows];
}
