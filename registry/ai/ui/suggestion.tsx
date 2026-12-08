/**
 * Suggestions — follow-up prompts as a list of buttons; a click hands the text to
 * you. Parts: `Suggestions` (a list), `Suggestion` (`title`, `description`).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps } from "react";
import { cn } from "@/registry/core/lib/utils";

/** A follow-up: a click hands it to the caller, who decides what to do with it. */
export function Suggestions({ className, ...props }: ComponentProps<"ul">) {
  return <ul data-slot="suggestions" className={cn("m-0 flex list-none flex-col gap-1 p-0", className)} {...props} />;
}

export function Suggestion({
  className,
  title,
  description,
  ...props
}: Omit<ComponentProps<"button">, "title"> & { title: string; description?: string | undefined }) {
  return (
    <li>
      <button
        type="button"
        data-slot="suggestion"
        className={cn(
          "group/suggestion flex w-full flex-col rounded-md border border-line bg-background px-2.5 py-1.5 text-left leading-snug outline-none",
          "transition-[border-color,background-color,transform] duration-fast ease-standard enabled:hover:border-primary/40 enabled:hover:bg-accent enabled:active:scale-[0.995]",
          "focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
          className,
        )}
        {...props}
      >
        <span className="text-sm text-foreground">{title}</span>
        {description !== undefined && <span className="text-[11px] text-muted-foreground">{description}</span>}
      </button>
    </li>
  );
}
