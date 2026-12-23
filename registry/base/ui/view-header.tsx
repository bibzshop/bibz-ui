/**
 * ViewHeader — the header of a whole view: icon, title, subtitle, tabs and
 * actions on one line, vertically centred.
 *
 * Props: `title`, `subtitle` (one line of context), `icon` (16 px, accent
 * colour), `tabs` (a `TabsList`, right after the title; it scrolls before the
 * title shrinks), `actions` (right-aligned).
 */
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface ViewHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  tabs?: React.ReactNode;
  actions?: React.ReactNode;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function ViewHeader({ title, subtitle, icon, tabs, actions, effect, className, ...props }: ViewHeaderProps) {
  return (
    <header
      data-slot="view-header"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface-raised/70 px-4 surface-raised",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <div className={cn("flex min-w-0 items-center gap-2", tabs !== undefined && "max-w-sm min-w-4")}>
        {icon === undefined ? null : (
          <span aria-hidden="true" className="flex shrink-0 items-center text-primary [&_svg]:size-4">
            {icon}
          </span>
        )}
        <div className="flex min-w-0 flex-col justify-center">
          <h1 className="type-display m-0 truncate text-[0.9375rem] leading-tight font-heading">{title}</h1>
          {subtitle === undefined ? null : (
            <span className="truncate mt-0.5 text-xs leading-tight text-muted-foreground">{subtitle}</span>
          )}
        </div>
      </div>
      {tabs === undefined ? null : (
        // Underlined tabs take the height of the bar, so their mark lies on its hairline.
        <div className="-mb-px flex min-w-24 shrink-[100] items-center self-stretch [&>[data-slot=tabs-list][data-variant=line]]:h-full [&>[data-slot=tabs-list][data-variant=underline]]:h-full [&>[data-slot=tabs-list][data-variant=underline]]:shadow-none">
          {tabs}
        </div>
      )}
      {actions === undefined ? null : <div className="ml-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
    </header>
  );
}

export { ViewHeader };
