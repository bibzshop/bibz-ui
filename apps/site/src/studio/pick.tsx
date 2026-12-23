import type { ReactNode } from "react";
import { Check } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** A choice shown by its preview: the preview is a picture, the button lies over it. */
export function Pick({
  label,
  title,
  note,
  selected,
  onSelect,
  children,
  caption = true,
  className,
  ...marks
}: {
  label: string;
  /** Said on hover: what it does. */
  title?: string;
  /** A word or two after the name, quieter. */
  note?: string;
  selected: boolean;
  onSelect: () => void;
  children?: ReactNode;
  /** Writes the label under the preview. */
  caption?: boolean;
  className?: string;
  [mark: `data-${string}`]: string | undefined;
}) {
  return (
    <div {...marks} className={cn("group/pick relative min-w-0", className)}>
      {children && (
        <div
          className={cn(
            "relative overflow-hidden rounded-lg border border-line transition-[border-color,box-shadow] duration-fast group-hover/pick:border-line-strong",
            selected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
          )}
        >
          {children}
        </div>
      )}
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        title={title}
        onClick={onSelect}
        className={cn(
          "w-full rounded-lg text-left outline-none after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
          caption
            ? cn(
                "block truncate rounded-none pt-1.5 text-xs text-muted-foreground transition-colors duration-fast group-hover/pick:text-foreground",
                selected && "font-medium text-foreground",
              )
            : "absolute inset-0",
        )}
      >
        {caption && label}
        {caption && note && <span className="ml-1.5 font-normal text-muted-foreground">{note}</span>}
      </button>
      {selected && !caption && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-(--card-shadow)"
        >
          <Check className="size-3" />
        </span>
      )}
    </div>
  );
}
