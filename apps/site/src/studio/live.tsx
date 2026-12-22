/**
 * The fast path of the studio. Every preview is a `ThemeFrame`: a box that
 * wears a theme by itself. While a slider moves, `paint` writes the roles
 * straight onto those boxes, once per frame, and React hears of it only when
 * the value is committed: the stage is never re-rendered by a drag.
 */
import { type ComponentProps, memo, useLayoutEffect, useRef } from "react";
import type { FontId } from "@/registry/core/lib/fonts";
import { applyTheme, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "../fonts";

type FrameMode = "light" | "dark";

const frames = new Map<HTMLElement, FrameMode | undefined>();
let next: Theme | null = null;
let raf = 0;

const wear = (el: HTMLElement, theme: Theme, mode: FrameMode | undefined) =>
  applyTheme(el, mode ? { ...theme, mode } : theme);

/** Shows `theme` on every live frame at the next animation frame. */
export function paint(theme: Theme): void {
  next = theme;
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    if (next) for (const [el, mode] of frames) wear(el, next, mode);
  });
}

/** Drops a paint that has not run: the committed theme is about to be written by React. */
export function cancelPaint(): void {
  cancelAnimationFrame(raf);
  raf = 0;
}

/** Plays the entrance of every `[data-enter]` container of the live frames again. */
export function replayFrames(): void {
  requestAnimationFrame(() => {
    const token = String(performance.now());
    for (const el of frames.keys())
      for (const box of el.querySelectorAll("[data-enter]")) box.setAttribute("data-enter", token);
  });
}

export interface ThemeFrameProps extends ComponentProps<"div"> {
  readonly theme: Theme;
  /** Forces a mode, whatever the theme's own. */
  readonly mode?: FrameMode;
  /** Follows `paint`: the stage. A picture of a theme (a miniature) does not. */
  readonly live?: boolean;
}

/** Renders its children in `theme`, scoped to the box. Without `live` it is a picture: inert and unnamed. */
export const ThemeFrame = memo(function ThemeFrame({
  theme,
  mode,
  live = false,
  className,
  children,
  ...props
}: ThemeFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    wear(el, theme, mode);
    const { body, display, code } = theme.fonts;
    for (const face of [display, body, ...(live ? [code] : [])]) if (face !== "style") void loadFont(face as FontId);
  }, [theme, mode, live]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !live) return;
    frames.set(el, mode);
    return () => {
      frames.delete(el);
    };
  }, [live, mode]);
  return (
    <div
      ref={ref}
      {...(live ? {} : { "aria-hidden": true, inert: true })}
      className={cn("relative overflow-hidden bg-surface-page text-foreground surface-page", className)}
      {...props}
    >
      {children}
    </div>
  );
});
