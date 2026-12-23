"use client";

/**
 * Panel — the frame the admin blocks share (API keys, IP allowlist, team, variables, jobs): one
 * surface with a title and one main action, a line of filters, and rows that say little until you
 * open them.
 *
 *   <Panel title="API keys" meta="3 active" action={<Button size="sm">Create key</Button>}>
 *     <PanelToolbar><SearchInput … /></PanelToolbar>
 *     <PanelState loading={isLoading} error={error} onRetry={refetch}>
 *       <PanelList>
 *         <PanelRow title="CI runner" description="sk_live_••••4f2a" aside="Used 2m ago">Details</PanelRow>
 *       </PanelList>
 *     </PanelState>
 *   </Panel>
 *
 * Parts: Panel, PanelToolbar, PanelState (skeleton, error, or the content), PanelList, PanelRow
 * (`leading`, `title`, `badge`, `description`, `aside`, `actions`, `quiet`; its children are the
 * details, opened by a click on the row), PanelFacts and PanelFact (the details as label and value),
 * PanelEmpty.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { ChevronDown, CircleAlert } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface PanelProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  /** A short count beside the title. */
  meta?: React.ReactNode;
  description?: React.ReactNode;
  /** The main action, and at most one or two quiet ones before it. */
  action?: React.ReactNode;
  effect?: EffectProp;
}

export function Panel({ title, meta, description, action, effect, className, children, ...props }: PanelProps) {
  const titleId = React.useId();
  return (
    <section
      data-slot="panel"
      aria-labelledby={titleId}
      {...effectProps(effect)}
      className={cn(
        "@container/panel overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow) surface-raised",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <header
        data-slot="panel-header"
        className="flex flex-col gap-4 px-4 pt-5 pb-4 @lg/panel:flex-row @lg/panel:items-start @lg/panel:justify-between @lg/panel:px-5"
      >
        <div className="min-w-0 space-y-1">
          <h2
            id={titleId}
            className="flex flex-wrap items-baseline gap-x-2.5 type-display text-xl leading-tight font-heading"
          >
            {title}
            {meta ? (
              <span className="font-sans text-sm font-normal tracking-normal text-muted-foreground tabular-nums">
                {meta}
              </span>
            ) : null}
          </h2>
          {description ? <p className="max-w-prose text-sm text-pretty text-muted-foreground">{description}</p> : null}
        </div>
        {action ? (
          <div
            data-slot="panel-action"
            className="flex shrink-0 items-center gap-2 @max-lg/panel:[&>[data-variant=default]]:flex-1"
          >
            {action}
          </div>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export function PanelToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="panel-toolbar"
      className={cn(
        "flex flex-col gap-2 px-4 pb-4 @lg/panel:flex-row @lg/panel:items-center @lg/panel:justify-between @lg/panel:px-5 [&>[data-slot=segmented-control]]:self-start",
        className,
      )}
      {...props}
    />
  );
}

export interface PanelStateProps {
  loading?: boolean;
  /** What went wrong, in words. */
  error?: React.ReactNode;
  onRetry?: () => void;
  /** Skeleton rows while loading. Default 4. */
  rows?: number;
  children?: React.ReactNode;
}

export function PanelState({ loading, error, onRetry, rows = 4, children }: PanelStateProps) {
  if (error)
    return (
      <div data-slot="panel-error" className="px-4 pb-4 @lg/panel:px-5">
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>This list could not be loaded</AlertTitle>
          <AlertDescription>
            {error}
            {onRetry ? (
              <Button type="button" size="sm" variant="outline" className="mt-2 text-foreground" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      </div>
    );
  if (loading)
    return (
      <div data-slot="panel-loading" role="status" className="divide-y divide-line border-t border-line">
        <span className="sr-only">Loading</span>
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex h-16 items-center gap-3 px-4 @lg/panel:px-5">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5" style={{ width: `${34 - (index % 3) * 6}%` }} />
              <Skeleton className="h-3" style={{ width: `${22 + (index % 2) * 8}%` }} />
            </div>
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    );
  return children;
}

export function PanelList({ className, children, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul data-slot="panel-list" className={cn("divide-y divide-line border-t border-line", className)} {...props}>
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </ul>
  );
}

export interface PanelRowProps extends Omit<React.ComponentProps<typeof motion.li>, "title" | "children"> {
  /** Before the text: an avatar, a switch, a status mark. */
  leading?: React.ReactNode;
  title: React.ReactNode;
  /** Beside the title, only when there is something to say. */
  badge?: React.ReactNode;
  description?: React.ReactNode;
  /** One quiet fact at the end of the row; it goes under the title on a phone. */
  aside?: React.ReactNode;
  /** Controls at the end of the row, outside the part that opens it. */
  actions?: React.ReactNode;
  /** Off, expired, gone: the row steps back. */
  quiet?: boolean;
  /** Just added: the row is tinted. */
  highlighted?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The details. Without any, the row does not open. */
  children?: React.ReactNode;
}

export function PanelRow({
  leading,
  title,
  badge,
  description,
  aside,
  actions,
  quiet = false,
  highlighted = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
  ...props
}: PanelRowProps) {
  const m = useMotionPreset();
  const text = (
    <>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 @lg/panel:flex-nowrap">
          <span className={cn("truncate text-sm font-medium", quiet ? "text-muted-foreground" : "text-foreground")}>
            {title}
          </span>
          {badge}
        </span>
        {description ? (
          <span className="line-clamp-2 text-xs wrap-anywhere text-muted-foreground @lg/panel:line-clamp-1">
            {description}
          </span>
        ) : null}
        {aside ? <span className="text-xs text-muted-foreground tabular-nums @lg/panel:hidden">{aside}</span> : null}
      </span>
      {aside ? (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums @max-lg/panel:hidden">{aside}</span>
      ) : null}
    </>
  );
  return (
    <motion.li
      data-slot="panel-row"
      initial={{ opacity: 0, y: m.reduced ? 0 : -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, overflow: "hidden" }}
      transition={m.transition.fast}
      className={cn("transition-colors duration-base", highlighted && "bg-primary/5", className)}
      {...props}
    >
      <Collapsible
        {...(open === undefined ? {} : { open })}
        {...(defaultOpen === undefined ? {} : { defaultOpen })}
        {...(onOpenChange ? { onOpenChange } : {})}
      >
        <div className="flex min-h-16 items-center gap-3 px-4 transition-colors duration-fast hover:bg-accent/40 @lg/panel:px-5">
          {leading}
          {children ? (
            <CollapsibleTrigger className="group/trigger flex min-w-0 flex-1 cursor-pointer items-center gap-3 self-stretch rounded-sm py-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {text}
              <ChevronDown
                aria-hidden
                className="size-4 shrink-0 text-subtle-foreground transition-transform duration-fast ease-standard group-data-[state=open]/trigger:rotate-180 motion-reduced:transition-none"
              />
            </CollapsibleTrigger>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-3 py-3">{text}</div>
          )}
          {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        </div>
        {children ? (
          <CollapsibleContent>
            <div data-slot="panel-row-details" className="px-4 pt-1 pb-5 text-sm @lg/panel:px-5">
              {children}
            </div>
          </CollapsibleContent>
        ) : null}
      </Collapsible>
    </motion.li>
  );
}

export function PanelFacts({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="panel-facts"
      className={cn("grid grid-cols-2 gap-x-6 gap-y-4 @2xl/panel:flex @2xl/panel:gap-x-10", className)}
      {...props}
    />
  );
}

export function PanelFact({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { label: React.ReactNode }) {
  return (
    <div data-slot="panel-fact" className={cn("min-w-0 space-y-1", className)} {...props}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm tabular-nums">{children}</dd>
    </div>
  );
}

export function PanelEmpty({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Empty data-slot="panel-empty" size="sm" className="rounded-none border-t border-line py-12">
      <EmptyHeader>
        {icon ? <EmptyMedia variant="icon">{icon}</EmptyMedia> : null}
        <EmptyTitle>{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}
