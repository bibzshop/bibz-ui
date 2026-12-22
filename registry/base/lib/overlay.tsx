"use client";

/**
 * What everything that floats has in common: one surface, one motion, one menu row, one close
 * button. Dialog, Sheet, Drawer, Popover, HoverCard, Tooltip and the menu family import these
 * instead of repeating them, on every primitive library, so they cannot drift apart.
 *
 * Open: 150 ms, ease-out, a hair of scale from the trigger. Close: 100 ms, faster out.
 * Reduced motion: no animation at all.
 */
import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/registry/core/lib/utils";

/** The pane of a popover, a hover card or a menu. */
export const floatingSurface =
  "z-50 max-w-[calc(100vw-1rem)] rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden";

/** Grows from the side it is anchored to; the caller sets the transform origin. */
export const floatingMotion =
  "data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:duration-instant data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97 data-[state=open]:animate-in data-[state=open]:duration-fast data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-97 motion-reduced:animate-none!";

/** The dark label of a tooltip; the next one in a group opens at once, without the entrance. */
export const tooltipSurface =
  "z-50 w-fit max-w-[min(20rem,calc(100vw-1rem))] animate-in rounded-[min(var(--overlay-radius),0.5rem)] bg-inverse px-2.5 py-1.5 text-xs text-balance text-inverse-foreground shadow-overlay surface-overlay duration-fast ease-enter fade-in-0 zoom-in-97 data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:duration-instant data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97 data-[state=instant-open]:animate-none motion-reduced:animate-none! [[data-mat-fill]_&]:text-foreground";

/** A menu pane: it scrolls inside once the window is too short (the caller caps the height). */
export const menuSurface = `min-w-36 overflow-x-hidden overflow-y-auto overscroll-contain p-1 ${floatingSurface} ${floatingMotion}`;

/** Every row of every menu: 32 px (40 on touch), a 16 px icon gutter, corners concentric with the pane. */
export const menuRow =
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground pointer-coarse:min-h-10 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground";

export const menuRowDestructive =
  "data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive!";

/** The check or the dot of a checkbox / radio row, in the icon gutter (pair the row with `pl-8`). */
export const menuIndicator =
  "pointer-events-none absolute left-2 flex size-4 items-center justify-center [&_svg]:text-current!";

export const menuLabel = "px-2 py-1.5 text-xs font-medium text-muted-foreground data-[inset]:pl-8";
export const menuSeparator = "-mx-1 my-1 h-px bg-border";
export const menuShortcut = "ml-auto pl-4 text-xs tracking-widest text-muted-foreground tabular-nums";
export const menuChevron = "ml-auto size-4";

/** The dimmed layer behind a dialog, a sheet or a drawer. */
export const modalScrim =
  "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 motion-reduced:animate-none!";

/** A centred modal panel: never wider than the phone, never taller than the window. */
export const modalPanel =
  "fixed top-[50%] left-[50%] z-50 max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] overflow-y-auto overscroll-contain rounded-(--overlay-radius) border bg-surface-floating shadow-floating surface-floating outline-none data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-97 motion-reduced:animate-none!";

/** A panel that slides in from an edge, on a sheet: 300 ms in, 200 ms out. */
export const sheetPanel =
  "fixed z-50 flex flex-col gap-4 overflow-y-auto overscroll-contain bg-surface-floating shadow-floating surface-floating outline-none has-data-[slot=sheet-body]:gap-0 has-data-[slot=sheet-body]:overflow-hidden data-[state=closed]:animate-out data-[state=closed]:duration-base data-[state=closed]:ease-exit data-[state=open]:animate-in data-[state=open]:duration-slow data-[state=open]:ease-emphasized motion-reduced:animate-none!";

export const sheetSide = {
  right:
    "inset-y-0 right-0 w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
  left: "inset-y-0 left-0 w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
  top: "inset-x-0 top-0 max-h-[85dvh] border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
  bottom:
    "inset-x-0 bottom-0 max-h-[85dvh] border-t pb-[env(safe-area-inset-bottom)] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
} as const;

/** The drawer's panel, by the direction it comes from. */
export const drawerPanel = [
  "group/drawer-content fixed z-50 flex h-auto flex-col bg-surface-floating shadow-floating surface-floating outline-none motion-reduced:animate-none! motion-reduced:transition-none!",
  "data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:max-h-[85dvh] data-[vaul-drawer-direction=top]:rounded-b-(--overlay-radius) data-[vaul-drawer-direction=top]:border-b",
  "data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:max-h-[85dvh] data-[vaul-drawer-direction=bottom]:rounded-t-(--overlay-radius) data-[vaul-drawer-direction=bottom]:border-t data-[vaul-drawer-direction=bottom]:pb-[env(safe-area-inset-bottom)]",
  "data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:max-w-sm",
  "data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=left]:sm:max-w-sm",
].join(" ");

/** The grip of a bottom drawer. */
export const drawerHandle =
  "mx-auto mt-2.5 mb-1 hidden h-1 w-9 shrink-0 rounded-full bg-line-strong group-data-[vaul-drawer-direction=bottom]/drawer-content:block";

/**
 * A dialog, sheet or drawer kept inside an element instead of the window (`container` on its root).
 * `undefined`: the window. `null`: the element is not mounted yet.
 */
export const ContainerContext = React.createContext<HTMLElement | null | undefined>(undefined);

/** Added to a panel and its scrim when they live in a container, which must be `relative`. */
export const containedPanel = "absolute max-h-[calc(100%-2rem)]";
export const containedEdge = "absolute max-h-full!";

/** Moves its children into the container, when there is one. For a library that opens in the browser's top layer. */
export function ContainerPortal({ children }: { children?: React.ReactNode }) {
  const container = React.useContext(ContainerContext);
  return container ? createPortal(children, container) : children;
}

/** The corner close button of a modal: 28 px to the eye, 40 px to the finger. */
export const modalClose =
  "absolute top-3 right-3 z-10 grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors duration-fast outline-none after:absolute after:-inset-1.5 hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/**
 * The scrolling middle of a modal: header and footer stay put, and a hairline shows on the side
 * where there is more to read. The edges are written on the element, so scrolling renders nothing.
 */
export function ModalBody({ className, ref, onScroll, children, ...props }: React.ComponentProps<"div">) {
  const body = React.useRef<HTMLDivElement | null>(null);
  const mark = React.useCallback(() => {
    const el = body.current;
    if (!el) return;
    el.toggleAttribute("data-above", el.scrollTop > 1);
    el.toggleAttribute("data-below", el.scrollHeight - el.clientHeight - el.scrollTop > 1);
  }, []);
  React.useEffect(() => {
    const el = body.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(mark);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [mark]);
  return (
    <div
      ref={(node) => {
        body.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      onScroll={(event) => {
        mark();
        onScroll?.(event);
      }}
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-transparent transition-colors duration-fast data-above:border-t-line data-below:border-b-line",
        className,
      )}
      {...props}
    >
      <div data-slot="modal-body-content">{children}</div>
    </div>
  );
}

/** Notes what had focus as the panel around it mounts, before anything inside takes it. */
function FocusOrigin({ origin }: { origin: React.RefObject<Element | null> }) {
  const [element] = React.useState(() => (typeof document === "undefined" ? null : document.activeElement));
  React.useLayoutEffect(() => {
    origin.current = element;
  }, [element, origin]);
  return null;
}

/**
 * Radix gives focus back to a dialog's Trigger only. This gives it back to whatever had it, so a
 * panel opened from a row, a shortcut or a state does not drop the keyboard at the top of the page.
 * Render `focusOrigin` inside the panel and pass it the returned `onCloseAutoFocus`.
 */
export function useReturnFocus(onCloseAutoFocus?: (event: Event) => void) {
  const origin = React.useRef<Element | null>(null);
  return {
    focusOrigin: <FocusOrigin origin={origin} />,
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      const from = origin.current;
      if (event.defaultPrevented || !(from instanceof HTMLElement) || from === document.body || !from.isConnected)
        return;
      event.preventDefault();
      // Around a panel that is not modal, the user may already be somewhere else.
      if (!document.activeElement || document.activeElement === document.body) from.focus();
    },
  };
}

const NamedByTitle = React.createContext<((id: string | undefined) => void) | null>(null);

/** Names a floating pane by the title inside it, unless the caller already named it. */
export function useNamedByTitle(props: { "aria-label"?: string; children?: React.ReactNode }) {
  const [titleId, setTitleId] = React.useState<string>();
  return {
    ...(titleId && !props["aria-label"] ? { "aria-labelledby": titleId } : {}),
    children: <NamedByTitle.Provider value={setTitleId}>{props.children}</NamedByTitle.Provider>,
  };
}

/** The id of a title that names the pane around it. */
export function useTitleId(id?: string) {
  const own = React.useId();
  const titleId = id ?? own;
  const name = React.useContext(NamedByTitle);
  React.useLayoutEffect(() => {
    name?.(titleId);
    return () => name?.(undefined);
  }, [name, titleId]);
  return titleId;
}
