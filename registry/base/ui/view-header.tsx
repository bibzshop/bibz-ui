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
          <h1 className="m-0 truncate text-base leading-tight font-medium">{title}</h1>
          {subtitle === undefined ? null : (
            <span className="truncate text-xs leading-tight text-subtle-foreground">{subtitle}</span>
          )}
        </div>
      </div>
      {tabs === undefined ? null : (
        <div className="flex min-w-24 shrink-[100] items-center overflow-x-auto">{tabs}</div>
      )}
      {actions === undefined ? null : <div className="ml-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
    </header>
  );
}

export { ViewHeader };
