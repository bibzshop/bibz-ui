// What tells a real pointer gesture from a scripted click or one that came from the keyboard.
// Copied from Maestro (`packages/ui/src/guardians/gesture.ts`, `tokens/guardians.ts`).

/** An event produced by the user, not by a script. Isolated so tests can replace it. */
export function isTrustedEvent(event: Event): boolean {
  return event.isTrusted;
}

export const POINTER_TYPES: readonly string[] = ["mouse", "pen", "touch"];

/** Past this span between press and release, the gesture is no longer a clean click. */
export const MAX_CLICK_SPAN_MS = 2000;

/** Default arm delay: the time to read the card before it accepts an answer. */
export const DEFAULT_ARM_DELAY_MS = 800;

/** True when the keyboard focus is in a text field, where letter shortcuts must not fire. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
}
