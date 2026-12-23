"use client";

/**
 * `SidebarCustomizer`, a settings panel bound to the provider's appearance: design, framing,
 * collapsing, mobile mode, and the sections of the sidebar.
 * Import from `ui/sidebar`, which re-exports it.
 */
import * as React from "react";
import {
  DEFAULT_SIDEBAR_APPEARANCE,
  type SidebarAppearance,
  type SidebarCollapsible,
  type SidebarDesign,
  type SidebarHoverMode,
  type SidebarMobileMode,
  SidebarProviderContext,
  type SidebarVariant,
} from "@/registry/base/lib/sidebar-context";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, CopyIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface SidebarComposerSection {
  readonly id: string;
  readonly label: string;
  readonly enabled: boolean;
}

export interface SidebarCustomizerProps extends React.ComponentProps<"div"> {
  /** Controlled appearance (if omitted, reads & updates enclosing `SidebarProvider`). */
  value?: SidebarAppearance;
  onValueChange?: (next: SidebarAppearance) => void;
  /** Optional list of modular sidebar sections the user can toggle on/off. */
  sections?: readonly SidebarComposerSection[];
  onToggleSection?: (id: string) => void;
  /** Optional reorder callback for modular sidebar sections (renders compact up/down controls). */
  onReorderSection?: (id: string, direction: "up" | "down") => void;
}

const SIDEBAR_PRESETS: readonly {
  readonly id: string;
  readonly label: string;
  readonly appearance: Omit<SidebarAppearance, "side">;
}[] = [
  {
    id: "saas",
    label: "SaaS",
    appearance: { design: "classic", variant: "inset", collapsible: "icon", hoverMode: "none", mobileMode: "dock" },
  },
  {
    id: "organic",
    label: "Organic",
    appearance: {
      design: "organic",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "none",
      mobileMode: "floating-dock",
    },
  },
  {
    id: "flyout",
    label: "Flyout",
    appearance: {
      design: "flyout",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "flyout",
      mobileMode: "dock",
    },
  },
  {
    id: "branched",
    label: "Branched",
    appearance: {
      design: "branched",
      variant: "sidebar",
      collapsible: "icon",
      hoverMode: "none",
      mobileMode: "dock",
    },
  },
  {
    id: "bento",
    label: "Bento",
    appearance: {
      design: "bento",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "expand",
      mobileMode: "floating-dock",
    },
  },
];

const DESIGN_OPTIONS: readonly { id: SidebarDesign; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "organic", label: "Organic" },
  { id: "flyout", label: "Flyout" },
  { id: "branched", label: "Branched" },
  { id: "bento", label: "Bento" },
];

const VARIANT_OPTIONS: readonly { id: SidebarVariant; label: string }[] = [
  { id: "sidebar", label: "Docked" },
  { id: "floating", label: "Floating" },
  { id: "inset", label: "Inset" },
  { id: "merged", label: "Merged" },
];

const COLLAPSE_OPTIONS: readonly { id: SidebarCollapsible; label: string }[] = [
  { id: "icon", label: "Icon rail" },
  { id: "offcanvas", label: "Off-canvas" },
  { id: "none", label: "Pinned" },
];

const HOVER_OPTIONS: readonly { id: SidebarHoverMode; label: string }[] = [
  { id: "none", label: "Click only" },
  { id: "expand", label: "Hover expand" },
  { id: "flyout", label: "Hover flyout" },
];

const MOBILE_OPTIONS: readonly { id: SidebarMobileMode; label: string }[] = [
  { id: "dock", label: "Dock" },
  { id: "floating-dock", label: "Floating" },
  { id: "pill-dock", label: "Pill" },
  { id: "tab-bar", label: "Tab bar" },
  { id: "glass-island", label: "Island" },
  { id: "sheet", label: "Sheet" },
];

function ChoiceRow<T extends string>({
  label,
  value,
  options,
  onSelect,
  disabled = false,
  note,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onSelect: (next: T) => void;
  disabled?: boolean;
  note?: string;
}) {
  const labelId = React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        {note ? <span className="text-2xs text-subtle-foreground">{note}</span> : null}
      </div>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(opt.id)}
              aria-pressed={active}
              className={cn(
                "rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                active
                  ? "border-primary/50 bg-primary/12 text-primary"
                  : "border-line bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SidebarCustomizer({
  value: valueProp,
  onValueChange,
  sections,
  onToggleSection,
  onReorderSection,
  className,
  ...props
}: SidebarCustomizerProps) {
  const provider = React.useContext(SidebarProviderContext);
  const current = valueProp ?? provider?.appearance ?? DEFAULT_SIDEBAR_APPEARANCE;
  const [copied, setCopied] = React.useState(false);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const update = (patch: Partial<SidebarAppearance>) => {
    const next: SidebarAppearance = { ...current, ...patch };
    if (patch.hoverMode === "expand") {
      provider?.setSlotOpen("primary", false);
    }
    if (onValueChange) onValueChange(next);
    else provider?.setAppearance(patch);
  };

  const handleCopyConfig = () => {
    const serialized = JSON.stringify(current, null, 2);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(serialized).catch(() => {
        // Clipboard access unavailable
      });
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      data-slot="sidebar-customizer"
      className={cn(
        "flex flex-col gap-3.5 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-4 text-sm",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-1.5 border-b border-line pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Presets</span>
          <button
            type="button"
            data-slot="sidebar-customizer-copy"
            onClick={handleCopyConfig}
            className="inline-flex items-center gap-1 rounded-(--button-radius) border border-line bg-background px-2 py-1 text-2xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
            <span>{copied ? "Copied" : "Copy config"}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {SIDEBAR_PRESETS.map((preset) => {
            const p = preset.appearance;
            const active =
              current.design === p.design &&
              current.variant === p.variant &&
              current.collapsible === p.collapsible &&
              current.hoverMode === p.hoverMode &&
              current.mobileMode === p.mobileMode;
            return (
              <button
                key={preset.id}
                type="button"
                data-slot="sidebar-customizer-preset"
                aria-label={`Apply ${preset.label} preset`}
                aria-pressed={active}
                onClick={() => update(preset.appearance)}
                className={cn(
                  "rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary/50 bg-primary/12 text-primary"
                    : "border-line bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <ChoiceRow
        label="Design style"
        value={current.design}
        options={DESIGN_OPTIONS}
        onSelect={(design) => update({ design })}
      />
      <ChoiceRow
        label="Shell framing"
        value={current.variant}
        options={VARIANT_OPTIONS}
        onSelect={(variant) => update({ variant })}
      />
      <ChoiceRow
        label="Collapse mode"
        value={current.design === "flyout" ? "icon" : current.collapsible}
        options={COLLAPSE_OPTIONS}
        disabled={current.design === "flyout"}
        note={current.design === "flyout" ? "Locked to icon rail" : undefined}
        onSelect={(collapsible) => update({ collapsible })}
      />
      <ChoiceRow
        label="Hover behavior"
        value={current.design === "flyout" ? "flyout" : current.hoverMode}
        options={HOVER_OPTIONS}
        disabled={current.design === "flyout"}
        note={current.design === "flyout" ? "Managed by flyout" : undefined}
        onSelect={(hoverMode) => update({ hoverMode })}
      />
      <ChoiceRow
        label="Mobile navigation"
        value={current.mobileMode}
        options={MOBILE_OPTIONS}
        onSelect={(mobileMode) => update({ mobileMode })}
      />
      <ChoiceRow
        label="Position"
        value={current.side}
        options={[
          { id: "left", label: "Left" },
          { id: "right", label: "Right" },
        ]}
        onSelect={(side) => update({ side })}
      />
      {sections && sections.length > 0 && onToggleSection ? (
        <div className="flex flex-col gap-1.5 border-t border-line pt-3">
          <span className="text-xs font-medium text-muted-foreground">Compose sections</span>
          <div className="flex flex-wrap gap-1.5">
            {sections.map((section, index) =>
              onReorderSection ? (
                <div
                  key={section.id}
                  data-slot="sidebar-customizer-section"
                  className={cn(
                    "inline-flex items-center overflow-hidden rounded-(--badge-radius) border transition-colors",
                    section.enabled ? "border-primary/40 bg-primary/10" : "border-line bg-background",
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={section.enabled}
                    onClick={() => onToggleSection(section.id)}
                    className={cn(
                      "px-2 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                      section.enabled ? "text-primary" : "text-muted-foreground line-through",
                    )}
                  >
                    {section.label}
                  </button>
                  <span aria-hidden className="h-3.5 w-px bg-line" />
                  <button
                    type="button"
                    disabled={index === 0}
                    aria-label={`Move ${section.label} up`}
                    onClick={() => onReorderSection(section.id, "up")}
                    className="grid size-7 place-items-center text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronUpIcon className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === sections.length - 1}
                    aria-label={`Move ${section.label} down`}
                    onClick={() => onReorderSection(section.id, "down")}
                    className="grid size-7 place-items-center text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronDownIcon className="size-3" />
                  </button>
                </div>
              ) : (
                <button
                  key={section.id}
                  type="button"
                  aria-pressed={section.enabled}
                  onClick={() => onToggleSection(section.id)}
                  className={cn(
                    "rounded-(--badge-radius) border px-2 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    section.enabled
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-line bg-background text-muted-foreground line-through",
                  )}
                >
                  {section.label}
                </button>
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { SidebarCustomizer };
