"use client";

/**
 * The floating panel beside a rail (`SidebarFlyout*`): arrow keys, 1–9 to jump, Escape to close.
 * Import from `ui/sidebar`, which re-exports it.
 */
import * as React from "react";
import { usePresence } from "@/registry/base/hooks/use-presence";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import {
  isEditableTarget,
  SidebarInstanceContext,
  SidebarProviderContext,
  type SidebarSide,
} from "@/registry/base/lib/sidebar-context";
import { cn } from "@/registry/core/lib/utils";

export interface SidebarFlyoutProps extends React.ComponentProps<"aside"> {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: SidebarSide;
  /** Optional key identifying the active section so content smoothly fade-slides on section switches. */
  contentKey?: string | number;
  /** Optional handler invoked when the user presses keys 1–9 (0-based index) outside form fields. */
  onJump?: (index: number) => void;
  /** Enable keyboard 1–9 quick jump when the flyout is open (default `true`). */
  enableNumberJump?: boolean;
}

function SidebarFlyout({
  open,
  onOpenChange,
  side: sideProp,
  contentKey,
  onJump,
  enableNumberJump = true,
  className,
  onKeyDown,
  children,
  ...props
}: SidebarFlyoutProps) {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  const flyoutRef = React.useRef<HTMLElement | null>(null);
  const side = sideProp ?? instance?.side ?? "left";
  const present = usePresence(open, flyoutRef);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onOpenChange) {
        onOpenChange(false);
        return;
      }
      if (
        enableNumberJump &&
        e.key >= "1" &&
        e.key <= "9" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableTarget(e.target)
      ) {
        const index = Number(e.key) - 1;
        if (onJump) {
          e.preventDefault();
          onJump(index);
          return;
        }
        const flyoutEl = flyoutRef.current;
        if (!flyoutEl) return;
        const wrapper = flyoutEl.closest('[data-slot="sidebar-wrapper"]');
        const focusInside =
          typeof document !== "undefined" &&
          document.activeElement instanceof Node &&
          (flyoutEl.contains(document.activeElement) || Boolean(wrapper?.contains(document.activeElement)));
        if (!focusInside && provider?.contained) return;

        const items = flyoutEl.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-flyout-item"]:not(:disabled)');
        const target = items[index];
        if (target) {
          e.preventDefault();
          target.focus();
          target.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange, enableNumberJump, onJump, provider?.contained]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const flyoutEl = flyoutRef.current;
    if (!flyoutEl) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;

    const items = Array.from(
      flyoutEl.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-flyout-item"]:not(:disabled)'),
    );
    if (items.length === 0) return;

    const idx = document.activeElement instanceof HTMLButtonElement ? items.indexOf(document.activeElement) : -1;
    e.preventDefault();
    if (e.key === "ArrowDown") {
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      items[0]?.focus();
    } else if (e.key === "End") {
      items[items.length - 1]?.focus();
    }
  };

  if (!present) return null;
  return (
    <aside
      ref={flyoutRef}
      data-slot="sidebar-flyout"
      data-side={side}
      data-state={open ? "open" : "closed"}
      inert={!open}
      onKeyDown={handleKeyDown}
      className={cn(
        "absolute top-2 bottom-2 z-30 flex w-68 max-w-[calc(100vw-6rem)] flex-col overflow-hidden rounded-(--overlay-radius) border border-line bg-background text-foreground shadow-overlay surface-overlay",
        // Inside a rail that already blurs, a translucent pane cannot blur what is under it: its tint lies on the page's own colour.
        "[background-image:var(--overlay-sheen),linear-gradient(var(--surface-overlay),var(--surface-overlay))]",
        "duration-base ease-enter data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduced:animate-none!",
        side === "left"
          ? "left-[calc(100%+0.5rem)] origin-left data-[state=closed]:slide-out-to-left-2 data-[state=open]:slide-in-from-left-3"
          : "right-[calc(100%+0.5rem)] origin-right data-[state=closed]:slide-out-to-right-2 data-[state=open]:slide-in-from-right-3",
        className,
      )}
      {...props}
    >
      <div
        // A new section replaces the old one at once and fades in: nothing to wait for.
        key={contentKey ?? "flyout-body"}
        data-slot="sidebar-flyout-body"
        className="relative flex min-h-0 flex-1 animate-in flex-col overflow-y-auto duration-fast ease-enter fade-in-0 motion-reduced:animate-none"
      >
        <SelectionMark
          data-slot="sidebar-flyout-indicator"
          active='[data-slot="sidebar-flyout-item"][data-active]'
          follow={false}
          className="rounded-(--nav-radius) bg-selected shadow-(--nav-shadow-active)"
        />
        {children}
      </div>
    </aside>
  );
}

function SidebarFlyoutHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-flyout-header"
      className={cn("flex flex-col gap-1.5 border-b border-line/70 p-4", className)}
      {...props}
    />
  );
}

function SidebarFlyoutSection({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { label?: string }) {
  return (
    <div data-slot="sidebar-flyout-section" className={cn("flex flex-col gap-1 px-2.5 py-2", className)} {...props}>
      {label ? <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">{label}</p> : null}
      {children}
    </div>
  );
}

export interface SidebarFlyoutItemProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  active?: boolean;
  badge?: React.ReactNode;
}

function SidebarFlyoutItem({
  icon,
  title,
  description,
  active = false,
  badge,
  className,
  ...props
}: SidebarFlyoutItemProps) {
  return (
    <button
      type="button"
      data-slot="sidebar-flyout-item"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/flyout-item relative flex w-full items-center gap-3 rounded-(--nav-radius) px-2.5 py-2 text-left outline-none transition-colors duration-fast ease-standard",
        "hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring",
        active &&
          "bg-selected text-selected-foreground hover:bg-selected in-[[data-slot=sidebar-flyout-body][data-indicator]]:bg-transparent in-[[data-slot=sidebar-flyout-body][data-indicator]]:hover:bg-transparent",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span
          aria-hidden
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-(--nav-radius) border border-line/70 bg-background text-muted-foreground transition-colors [&_svg]:size-4",
            active ? "text-primary" : "group-hover/flyout-item:text-foreground",
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm leading-tight font-medium">{title}</span>
        {description ? (
          <span className={cn("mt-0.5 block truncate text-xs", active ? "opacity-80" : "text-muted-foreground")}>
            {description}
          </span>
        ) : null}
      </span>
      {badge !== undefined ? (
        <span className="shrink-0 rounded-(--badge-radius) bg-muted px-1.5 py-0.5 text-2xs font-medium text-muted-foreground tabular-nums">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function SidebarFlyoutFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-flyout-footer"
      className={cn(
        "mt-auto flex items-center justify-between gap-2 border-t border-line/70 px-4 py-2.5 text-xs text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { SidebarFlyout, SidebarFlyoutFooter, SidebarFlyoutHeader, SidebarFlyoutItem, SidebarFlyoutSection };
