"use client";

/**
 * ScrollArea — a scroll container with a styled scrollbar.
 * Parts: ScrollArea, ScrollBar (`orientation`).
 *
 * UI SDK twin of `scroll-area.tsx` (docs/primitives.md): same parts and classes. Radix's `type`
 * (`hover` by default, `scroll`, `auto`, `always`), `scrollHideDelay` and the scrollbars'
 * `data-state="visible" | "hidden"` are emulated; a hidden scrollbar stays mounted, transparent and inert.
 */
import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { cn } from "@/registry/core/lib/utils";

type ScrollAreaType = "auto" | "always" | "scroll" | "hover";

const ScrollAreaContext = React.createContext<{
  type: ScrollAreaType;
  visible: boolean;
  show: () => void;
  hideLater: () => void;
}>({ type: "auto", visible: true, show: () => {}, hideLater: () => {} });

// Not `pointer-events`: UI SDK writes and clears that one on the element itself.
const HIDDEN: React.CSSProperties = { opacity: 0, visibility: "hidden" };
/** Radix waits this long without a scroll event before it counts a scroll as ended. */
const SCROLL_END_DELAY = 100;

function ScrollArea({
  className,
  children,
  type = "hover",
  scrollHideDelay = 600,
  asChild,
  onPointerEnter,
  onPointerLeave,
  ...props
}: React.ComponentProps<"div"> & {
  type?: ScrollAreaType;
  scrollHideDelay?: number;
  dir?: "ltr" | "rtl";
  asChild?: boolean;
}) {
  const viewport = useScrollFocus<HTMLDivElement>();
  const [shown, setShown] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const show = React.useCallback(() => {
    clearTimeout(timer.current);
    setShown(true);
  }, []);
  const hideAfter = React.useCallback((delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), delay);
  }, []);
  const context = React.useMemo(
    () => ({
      type,
      visible: type === "auto" || type === "always" || shown,
      show,
      hideLater: () => hideAfter(scrollHideDelay),
    }),
    [type, shown, show, hideAfter, scrollHideDelay],
  );

  return (
    <ScrollAreaContext.Provider value={context}>
      <ScrollAreaPrimitive
        data-slot="scroll-area"
        // UI SDK shows a scrollbar only while it overflows; Radix's hover and scroll timing is ours.
        type={type === "always" ? "always" : "auto"}
        className={cn("relative", className)}
        render={asChild ? renderPart("div", { asChild, children }) : undefined}
        onPointerEnter={(event: React.PointerEvent<HTMLDivElement>) => {
          onPointerEnter?.(event);
          if (type === "hover") show();
        }}
        onPointerLeave={(event: React.PointerEvent<HTMLDivElement>) => {
          onPointerLeave?.(event);
          if (type === "hover") hideAfter(scrollHideDelay);
        }}
        {...props}
      >
        <ScrollAreaViewport
          ref={viewport}
          data-slot="scroll-area-viewport"
          className="size-full rounded-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
          onScroll={() => {
            if (type !== "scroll") return;
            show();
            hideAfter(SCROLL_END_DELAY + scrollHideDelay);
          }}
        >
          <ScrollAreaContent>{children}</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollBar />
        <ScrollAreaCorner />
      </ScrollAreaPrimitive>
    </ScrollAreaContext.Provider>
  );
}

function ScrollBar({
  className,
  orientation = "vertical",
  style,
  onPointerEnter,
  onPointerLeave,
  ...props
}: React.ComponentProps<"div"> & { orientation?: "vertical" | "horizontal" }) {
  const { type, visible, show, hideLater } = React.useContext(ScrollAreaContext);
  return (
    <ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      render={renderPart("div", {}, () => ({
        "data-state": type === "always" ? undefined : visible ? "visible" : "hidden",
      }))}
      className={cn(
        "flex touch-none p-px transition-colors select-none",
        orientation === "vertical" && "h-full w-2.5 border-l border-l-transparent",
        orientation === "horizontal" && "h-2.5 flex-col border-t border-t-transparent",
        className,
      )}
      style={visible ? style : { ...style, ...HIDDEN }}
      onPointerEnter={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerEnter?.(event);
        if (type === "scroll") show();
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(event);
        if (type === "scroll") hideLater();
      }}
      {...props}
    >
      <ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-thumb transition-colors duration-fast before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-6 before:min-w-4 before:-translate-1/2 hover:bg-subtle-foreground active:bg-muted-foreground"
      />
    </ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
