/**
 * The one look of every form control: height scale, frame, hover, focus, invalid and disabled
 * states. Input, Select, Combobox, the pickers and the number fields import these instead of
 * repeating them, so a row of different controls lines up to the pixel.
 *
 * Put `data-field=""` on the element that draws the frame: styles can then reach every field at once.
 */

export type FieldSize = "sm" | "default" | "lg";

/** 32, 36 and 40 px: the same scale as Button. */
export const fieldHeight: Record<FieldSize, string> = {
  sm: "h-8",
  default: "h-9",
  lg: "h-10",
};

/** The same scale for frames that may grow (tags, several values). */
export const fieldMinHeight: Record<FieldSize, string> = {
  sm: "min-h-8",
  default: "min-h-9",
  lg: "min-h-10",
};

/** 16 px on a phone (iOS zooms on anything smaller), 14 px from `md`. */
export const fieldText = "text-base md:text-sm";

export const fieldSurface =
  "rounded-(--field-radius) border border-input bg-field text-foreground shadow-(--field-shadow) transition-[border-color,box-shadow,background-color] duration-fast ease-standard outline-none caret-[var(--primary-ink)] hover:border-line-strong";

/** The corner of a field of several lines: a capsule would cut into its text. */
export const fieldBlockRadius = "rounded-[min(var(--field-radius),var(--card-radius),1.25rem)]";

/**
 * States of a frame that takes the focus itself: an input, or a button that opens a list. Read-only
 * fills the well in and asks for nothing; invalid tints it.
 */
export const fieldStates =
  "data-[state=open]:border-ring focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&[readonly]]:bg-[color-mix(in_oklab,var(--field-fill),var(--text)_4%)] [&[readonly]]:shadow-none [&[readonly]]:hover:border-input aria-invalid:border-destructive! aria-invalid:bg-[color-mix(in_oklab,var(--field-fill),var(--destructive)_5%)] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40";

/** The same states for a frame around an input, or around a `data-field-trigger` button, with icons and buttons beside it. */
export const fieldFrameStates =
  "has-[input:focus-visible,textarea:focus-visible,select:focus-visible,[data-field-trigger]:focus-visible]:border-ring has-[input:focus-visible,textarea:focus-visible,select:focus-visible,[data-field-trigger]:focus-visible]:ring-[3px] has-[input:focus-visible,textarea:focus-visible,select:focus-visible,[data-field-trigger]:focus-visible]:ring-ring/50 has-[input:disabled,textarea:disabled,[data-field-trigger]:disabled]:cursor-not-allowed has-[input:disabled,textarea:disabled,[data-field-trigger]:disabled]:opacity-50 has-[input:disabled,textarea:disabled,[data-field-trigger]:disabled]:[&_button]:opacity-100 data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 data-[state=open]:border-ring has-[input[readonly],textarea[readonly]]:bg-[color-mix(in_oklab,var(--field-fill),var(--text)_4%)] has-[input[readonly],textarea[readonly]]:shadow-none has-[input[readonly],textarea[readonly]]:hover:border-input has-[[aria-invalid=true]]:border-destructive! has-[[aria-invalid=true]]:bg-[color-mix(in_oklab,var(--field-fill),var(--destructive)_5%)] has-[[aria-invalid=true]]:ring-destructive/20! dark:has-[[aria-invalid=true]]:ring-destructive/40!";

/** An input. */
export const fieldControl = `${fieldSurface} ${fieldStates} ${fieldText}`;

/** A frame around an input. */
export const fieldFrame = `${fieldSurface} ${fieldFrameStates} ${fieldText}`;

/** A button that looks like a field and opens a list, a calendar or a palette. */
export const fieldTrigger = `${fieldControl} flex cursor-pointer items-center justify-between gap-2 px-3 text-start whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground`;

/** The value inside a trigger: one line cut by an ellipsis; an icon, a dot or a picture sits inline before the text. */
export const fieldValue =
  "*:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate [&_[data-slot=select-value]_:is(svg,img,span:empty)]:me-2 [&_[data-slot=select-value]_:is(svg,img,span:empty)]:inline-block [&_[data-slot=select-value]_:is(svg,img,span:empty)]:align-[-0.15em] [&_[data-slot=select-value]_span:not(:empty)+span]:ms-2";

/** The bare input inside a frame: the frame draws everything and fades as one. */
export const fieldPart =
  "rounded-none border-0 bg-transparent! shadow-none outline-none backdrop-filter-none focus-visible:ring-0 disabled:opacity-100";

/** A small button inside a frame (clear, reveal, step): 24 px to the eye, up to the frame's height to the finger. */
export const fieldButton =
  "relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-5px)))] text-muted-foreground press outline-none after:absolute after:-inset-1 hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 pointer-coarse:after:-inset-2 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

/** A frame around chips and a search input; the text starts where every other field's text starts. */
export const fieldSearchFrame = `${fieldFrame} flex w-full cursor-text items-center gap-1 px-1.5`;

/** The search input inside it. */
export const fieldSearchInput =
  "h-6 min-w-0 flex-1 bg-transparent px-1.5 outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed";

/** The pane under a field: as wide as the field, never taller than the window. */
export const fieldPane = "flex w-(--radix-popover-trigger-width) min-w-48 flex-col overflow-hidden p-1";

/**
 * The scrolling list inside it: ten rows at most. Its rows fade out on the side where there is more
 * to see (`fieldListEdges` measures it), and the keyboard stops short of the fade.
 */
export const fieldList =
  "max-h-80 min-h-0 scroll-py-6 overflow-x-hidden overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,black_var(--edge-top,0px),black_calc(100%-var(--edge-bottom,0px)),transparent)]";

const EDGE = 24;

/** A ref for that list: the length of each fade follows the scroll, written on the element. */
export function fieldListEdges(list: HTMLElement | null) {
  if (!list) return;
  const measure = () => {
    const below = list.scrollHeight - list.clientHeight - list.scrollTop;
    list.style.setProperty("--edge-top", `${Math.min(EDGE, Math.max(0, list.scrollTop))}px`);
    list.style.setProperty("--edge-bottom", `${Math.min(EDGE, Math.max(0, below))}px`);
  };
  measure();
  list.addEventListener("scroll", measure, { passive: true });
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
  resize?.observe(list);
  for (const child of list.children) resize?.observe(child);
  return () => {
    list.removeEventListener("scroll", measure);
    resize?.disconnect();
  };
}

/** What the list says when it has no option to show. */
export const fieldListNote = "flex min-h-8 items-center gap-2 px-2 py-1.5 text-left text-sm text-muted-foreground";

/**
 * One option of a searchable list (Combobox, MultiSelect, Autocomplete): 32 px, 40 on touch, corners
 * concentric with the pane. Its check sits in a gutter on the right, so choosing never moves the text.
 */
export const fieldOption =
  "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-[max(0px,calc(var(--overlay-radius)-4px))] py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 aria-checked:font-medium data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground pointer-coarse:min-h-10 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground";

/** The check of the chosen option, in that gutter. */
export const fieldOptionCheck =
  "pointer-events-none absolute right-2 flex size-4 items-center justify-center text-primary [&_svg]:size-4 [&_svg]:text-current!";

/** What every composed field accepts and hands to its input or its trigger. */
export interface FieldStateProps {
  /** Height, on the scale shared by every control: 32, 36 or 40 px. */
  size?: FieldSize;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}
