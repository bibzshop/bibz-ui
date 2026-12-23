"use client";

/**
 * Show more — long text or content cut to a height, with a button that opens it. The content is
 * measured: when everything fits there is no button, and when the width changes the answer follows.
 *
 *   <ShowMore lines={3}><p>{review}</p></ShowMore>
 *   <ShowMore maxHeight={240}><ReleaseNotes /></ShowMore>
 *
 * Props: `lines` (default 3) or `maxHeight` in px, `open` / `defaultOpen` / `onOpenChange`, `labels`
 * (`more`, `less`), `fade` (default `true`: the last line dissolves), `contentClassName`.
 * Reaching a hidden link or button with Tab opens it.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface ShowMoreProps extends React.ComponentProps<"div"> {
  /** How many lines stay visible. Default 3. */
  lines?: number;
  /** A height in pixels instead of a number of lines, for content that is not text. */
  maxHeight?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: { more?: string; less?: string };
  /** Dissolve the end of the cut content. Default `true`. */
  fade?: boolean;
  contentClassName?: string;
}

function ShowMore({
  lines = 3,
  maxHeight,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  fade = true,
  className,
  contentClassName,
  children,
  ...props
}: ShowMoreProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const id = React.useId();
  const box = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<{ full: number; cut: number } | null>(null);

  React.useLayoutEffect(() => {
    const outer = box.current;
    const inner = content.current;
    if (!outer || !inner) return;
    const measure = () => {
      const style = getComputedStyle(outer);
      const line = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5 || 0;
      const full = inner.offsetHeight;
      const cut = maxHeight ?? line * lines;
      setSize((prev) => (prev && prev.full === full && prev.cut === cut ? prev : { full, cut }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [lines, maxHeight]);

  // A line of tolerance would hide nothing worth a click; one pixel only absorbs rounding.
  const overflows = size !== null && size.full > size.cut + 1;
  const cut = !open && (overflows || size === null);

  const toggle = () => {
    setOpen(!open);
    // Closing from far down a long text would leave the reader below it.
    if (open && box.current && box.current.getBoundingClientRect().top < 0) {
      box.current.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <div
      data-slot="show-more"
      data-state={open ? "open" : "closed"}
      data-overflows={overflows || undefined}
      className={cn("flex flex-col items-start gap-1.5", className)}
      {...props}
    >
      <div
        ref={box}
        id={id}
        data-slot="show-more-content"
        style={{
          maxHeight: cut ? (maxHeight ?? `calc(${lines} * 1lh)`) : overflows && size ? size.full : undefined,
          maskImage:
            cut && overflows && fade ? "linear-gradient(to bottom, black calc(100% - 1.75lh), transparent)" : undefined,
        }}
        onFocus={(event) => {
          if (!cut || !box.current || !size) return;
          const below = event.target.getBoundingClientRect().bottom - box.current.getBoundingClientRect().top;
          if (below > size.cut) {
            box.current.scrollTop = 0;
            setOpen(true);
          }
        }}
        className={cn(
          "w-full overflow-hidden transition-[max-height] duration-base ease-standard motion-reduced:transition-none",
          contentClassName,
        )}
      >
        <div ref={content} className="flow-root">
          {children}
        </div>
      </div>
      {overflows ? (
        <button
          type="button"
          data-slot="show-more-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className="relative -mx-1.5 inline-flex h-6 cursor-pointer items-center gap-1 rounded-(--button-radius) px-1.5 text-sm font-medium text-muted-foreground outline-none transition-colors duration-fast ease-standard hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2"
        >
          {open ? (labels?.less ?? "Show less") : (labels?.more ?? "Show more")}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-4 transition-[rotate] duration-(--nerve-release) ease-(--nerve-ease-release) motion-reduced:transition-none",
              open && "rotate-180",
            )}
          />
        </button>
      ) : null}
    </div>
  );
}

export { ShowMore };
