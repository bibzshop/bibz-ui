/**
 * The arrow keys walk through the catalogue. ← and → always do, until the reader puts a hand on
 * something that wants them. ↑ and ↓ do from the list on the left, and anywhere in browse mode, which
 * Escape leaves.
 */
import { useEffect } from "react";
import { browseMode, palette } from "./stores";

const FIELD = "input, textarea, select, [contenteditable]:not([contenteditable=false])";
const OVERLAY = "dialog, [role=dialog], [role=alertdialog], [role=menu], [role=listbox]";
/** An arrow key pressed here means something else than "next component". */
const OWNS_ARROWS = `${FIELD}, ${OVERLAY}, [data-demo-stage], [role=tablist], [role=slider], [role=radiogroup], [role=group], [role=toolbar], [role=separator], [role=region]`;
const LIST = "[data-component-nav]";
const OPEN_OVERLAY =
  "dialog[open], [role=dialog][data-state=open], [role=alertdialog][data-state=open], [role=menu][data-state=open], [role=listbox][data-state=open]";

const STEP: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

type Key = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "target">;

/** ↑ or ↓ was pressed in the list, and nothing else since: the walk goes on even if a demo takes the focus. */
let walking = false;
export const walksTheList = () => walking;

interface Reader {
  readonly browsing: boolean;
  readonly touched: boolean;
  readonly walking?: boolean;
}

/**
 * What a key does to the catalogue. `touched`: the reader has clicked or typed since the page came.
 * Before that, a demo that took the focus by itself (an open menu, a calendar) does not hold the keys.
 */
export function browseKey(e: Key, { browsing, touched, walking }: Reader): -1 | 1 | "exit" | 0 {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return 0;
  const inside = (selector: string) => e.target instanceof Element && e.target.closest(selector) !== null;
  if (e.key === "Escape") return browsing && !(touched && document.querySelector(OPEN_OVERLAY)) ? "exit" : 0;
  const dir = STEP[e.key];
  if (!dir) return 0;
  if (browsing) return touched && inside(`${FIELD}, ${OVERLAY}`) ? 0 : dir;
  if (inside(LIST)) return dir;
  if (e.key === "ArrowUp" || e.key === "ArrowDown") return walking && !touched ? dir : 0;
  if (touched && (inside(OWNS_ARROWS) || document.querySelector(OPEN_OVERLAY))) return 0;
  return dir;
}

/** Listens for one component page; `paused` while something covers it. */
export function useBrowseKeys(go: (dir: -1 | 1) => void, { page, paused }: { page: string; paused: boolean }) {
  useEffect(() => {
    if (paused) return;
    let touched = false;
    const touch = () => {
      touched = true;
      walking = false;
    };
    const run = (e: KeyboardEvent) => {
      if (palette.get()) return;
      const does = browseKey(e, { browsing: browseMode.get(), touched, walking });
      if (!does) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (does === "exit") return browseMode.set(false);
      walking ||= e.target instanceof Element && e.target.closest(LIST) !== null;
      go(does);
    };
    // First in line while the arrows are the catalogue's, last once the demo may want them.
    const first = (e: KeyboardEvent) => {
      if (!touched || browseMode.get()) run(e);
      if (!(e.key in STEP) && !["Escape", "Shift", "Control", "Alt", "Meta"].includes(e.key)) touch();
    };
    const last = (e: KeyboardEvent) => {
      if (!e.defaultPrevented) run(e);
    };
    window.addEventListener("pointerdown", touch, true);
    window.addEventListener("keydown", first, true);
    window.addEventListener("keydown", last);
    return () => {
      window.removeEventListener("pointerdown", touch, true);
      window.removeEventListener("keydown", first, true);
      window.removeEventListener("keydown", last);
    };
    // `page`: a new component starts untouched.
  }, [go, page, paused]);
}
