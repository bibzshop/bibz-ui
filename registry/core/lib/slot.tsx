/**
 * Slot — what `asChild` renders: the part's props, handlers, class names and ref
 * merged into its one child element. `Slottable` marks which child is that element
 * when the part renders siblings around it (an announcer, a glow layer).
 *
 * Twins: `slot.base-ui.tsx` (Base UI's `useRender`), `slot.ui-sdk.tsx` (UI SDK's
 * `renderElement`). Same contract in the three, so `asChild` reads the same everywhere.
 *
 *   const Comp = asChild ? Slot : "button";
 */
import { Slot as SlotPrimitive } from "radix-ui";

export const Slot = SlotPrimitive.Root;
export const Slottable: typeof SlotPrimitive.Slottable = SlotPrimitive.Slottable;
