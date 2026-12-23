"use client";

/**
 * Settings — the kit a settings page is made of: a shell with a grouped
 * section nav (a sticky rail on wide screens, a select on narrow ones), the
 * page header, sections drawn as cards of rows, rows with a label, a hint and
 * a control, a danger zone and a save bar. Adapted from Myne
 * (`components/settings/settings-shell.tsx`, `settings-kit.tsx`) and Maestro
 * (`features/settings/setting-row.tsx`, `settings-group.tsx`): the dithered
 * hero, the URL hash and the catalogue-driven rows are gone; the active
 * section is a controlled value and every control comes in as a child.
 *
 * The shell answers to its own width (container queries), so it behaves the
 * same in a page, a dialog or a demo frame.
 *
 *   <SettingsShell sections={SECTIONS} value={tab} onValueChange={setTab}>
 *     <SettingsHeader title="Profile" description="How others see you." />
 *     <SettingsSection title="Identity">
 *       <SettingsRow label="Display name" hint="Shown on comments." htmlFor="name">
 *         <Input id="name" />
 *       </SettingsRow>
 *     </SettingsSection>
 *     <SettingsDangerZone>…</SettingsDangerZone>
 *   </SettingsShell>
 *
 * Parts: SettingsShell (`sections`, `value` / `defaultValue` / `onValueChange`,
 * `title`, `navLabel`), SettingsHeader (`title`, `description`, `actions`),
 * SettingsSection (`title`, `description`, `actions`, `note`), SettingsRow
 * (`label`, `hint`, `htmlFor`, `badge`, `orientation`), SettingsDangerZone
 * (`title`, `description`), SettingsSaveBar (`dirty`, `saving`, `onSave`,
 * `onDiscard`).
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/registry/base/ui/select";
import { Spinner } from "@/registry/base/ui/spinner";
import { TriangleAlert } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type SettingsDensity = "comfortable" | "compact";

const SettingsContext = React.createContext<{ density: SettingsDensity; effect?: EffectProp }>({
  density: "comfortable",
});

/* ── shell ─────────────────────────────────────────────────────────────── */

export interface SettingsSectionLink {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** The heading the link is listed under; groups keep their first-seen order. */
  group?: string;
  /** A count or a dot after the label: "3", "New". */
  badge?: React.ReactNode;
}

/** The sections, bucketed by `group`, in the order each group first appears. */
function grouped(sections: readonly SettingsSectionLink[]) {
  const out: { group: string; items: SettingsSectionLink[] }[] = [];
  for (const s of sections) {
    const group = s.group ?? "";
    const bucket = out.find((g) => g.group === group);
    if (bucket) bucket.items.push(s);
    else out.push({ group, items: [s] });
  }
  return out;
}

export interface SettingsShellProps extends Omit<React.ComponentProps<"div">, "title" | "defaultValue"> {
  sections: readonly SettingsSectionLink[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Above the nav: "Settings". */
  title?: React.ReactNode;
  /** Accessible name of the nav and of the narrow-screen select. */
  navLabel?: string;
  /** Row & section spacing density (`comfortable` | `compact`). */
  density?: SettingsDensity;
  /** Material surface effect modifier propagated to section cards and save bar. */
  effect?: EffectProp;
}

function SettingsShell({
  sections,
  value,
  defaultValue,
  onValueChange,
  title = "Settings",
  navLabel = "Settings sections",
  density = "comfortable",
  effect,
  className,
  children,
  ...props
}: SettingsShellProps) {
  const [active, setActive] = useControllableState({
    value,
    defaultValue: defaultValue ?? sections[0]?.id ?? "",
    onChange: onValueChange,
  });
  const groups = grouped(sections);

  return (
    <SettingsContext.Provider value={{ density, effect }}>
      <div
        data-slot="settings-shell"
        data-density={density}
        className={cn("@container/settings w-full", className)}
        {...props}
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 @3xl/settings:flex-row @3xl/settings:items-start @3xl/settings:gap-10 @3xl/settings:px-8 @3xl/settings:py-10",
            density === "compact" && "py-4 @3xl/settings:gap-8 @3xl/settings:py-6",
          )}
        >
          {/* Narrow: one select, grouped like the rail. */}
          <div data-slot="settings-switcher" className="flex flex-col gap-3 @3xl/settings:hidden">
            {title ? <h1 className="type-display text-xl font-heading">{title}</h1> : null}
            <Select value={active} onValueChange={setActive}>
              <SelectTrigger aria-label={navLabel} effect={effect} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent effect={effect}>
                {groups.map(({ group, items }) => (
                  <SelectGroup key={group || "_"}>
                    {group ? <SelectLabel>{group}</SelectLabel> : null}
                    {items.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.icon ? <s.icon className="text-muted-foreground" /> : null}
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Wide: a sticky rail. */}
          <nav
            data-slot="settings-nav"
            aria-label={navLabel}
            className="sticky top-6 hidden w-52 shrink-0 flex-col gap-5 @3xl/settings:flex"
          >
            {title ? <h1 className="type-display px-3 text-xl leading-8 font-heading">{title}</h1> : null}
            {groups.map(({ group, items }) => (
              <div key={group || "_"} className="relative flex flex-col gap-0.5">
                <SelectionMark
                  active="[aria-current]"
                  className="rounded-(--nav-radius) bg-selected shadow-(--nav-shadow-active)"
                />
                {group ? <p className="mb-1 px-3 text-xs font-medium text-muted-foreground">{group}</p> : null}
                {items.map((s) => {
                  const on = s.id === active;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-slot="settings-nav-item"
                      data-active={on || undefined}
                      aria-current={on ? "page" : undefined}
                      onClick={() => setActive(s.id)}
                      className={cn(
                        "relative flex w-full cursor-pointer items-center gap-2.5 rounded-(--nav-radius) px-3 py-1.5 text-start text-sm transition-colors duration-fast ease-standard outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        on
                          ? "font-medium text-selected-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {s.icon ? <s.icon className="size-4 shrink-0" /> : null}
                      <span className="min-w-0 flex-1 truncate">{s.label}</span>
                      {s.badge != null ? (
                        <span className={cn("text-xs tabular-nums", !on && "text-muted-foreground")}>{s.badge}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div
            data-slot="settings-panel"
            className={cn("flex min-w-0 flex-1 flex-col", density === "compact" ? "gap-5" : "gap-8")}
          >
            {children}
          </div>
        </div>
      </div>
    </SettingsContext.Provider>
  );
}

/* ── header ────────────────────────────────────────────────────────────── */

function SettingsHeader({
  title,
  description,
  actions,
  className,
  ...props
}: Omit<React.ComponentProps<"header">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header
      data-slot="settings-header"
      className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-3", className)}
      {...props}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="type-display text-2xl leading-tight font-heading">{title}</h2>
        {description ? <p className="max-w-prose text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/* ── section ───────────────────────────────────────────────────────────── */

export interface SettingsSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** On the title line, right-aligned: a group action, a count. */
  actions?: React.ReactNode;
  /** Small print under the card. */
  note?: React.ReactNode;
  /** Override the shell's material surface effect on this card. */
  effect?: EffectProp;
}

/** A titled card of rows; rows are separated by a hairline. */
function SettingsSection({
  title,
  description,
  actions,
  note,
  effect: effectProp,
  className,
  children,
  ...props
}: SettingsSectionProps) {
  const ctx = React.useContext(SettingsContext);
  const effect = effectProp ?? ctx.effect;
  return (
    <section data-slot="settings-section" className={cn("flex flex-col gap-3", className)} {...props}>
      {title || actions ? (
        <div className="flex items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            {title ? <h3 className="type-display text-base font-heading">{title}</h3> : null}
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div
        data-slot="settings-section-card"
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "surface-card flex flex-col rounded-(--card-radius) border border-line bg-card text-card-foreground shadow-(--card-shadow)",
          effectClass(effect),
        )}
      >
        {children}
      </div>
      {note ? <p className="px-1 text-xs text-muted-foreground">{note}</p> : null}
    </section>
  );
}

/* ── row ───────────────────────────────────────────────────────────────── */

export interface SettingsRowProps extends Omit<React.ComponentProps<"div">, "title"> {
  label: React.ReactNode;
  hint?: React.ReactNode;
  /** The control's id, so the label focuses it. */
  htmlFor?: string;
  /** After the label: a "Beta" badge, a source. */
  badge?: React.ReactNode;
  /** `horizontal` (default): label left, control right, wrapping under when tight. `vertical`: control under. */
  orientation?: "horizontal" | "vertical";
}

function SettingsRow({
  label,
  hint,
  htmlFor,
  badge,
  orientation = "horizontal",
  className,
  children,
  ...props
}: SettingsRowProps) {
  const { density } = React.useContext(SettingsContext);
  const Label = htmlFor ? "label" : "div";
  return (
    <div
      data-slot="settings-row"
      data-orientation={orientation}
      className={cn(
        "flex gap-x-6 gap-y-3 border-t border-line-subtle first:border-t-0",
        density === "compact" ? "px-3.5 py-2.5 @xl/settings:px-4" : "px-4 py-4 @xl/settings:px-5",
        orientation === "horizontal" ? "flex-wrap items-center" : "flex-col",
        className,
      )}
      {...props}
    >
      <div className={cn("flex min-w-0 flex-col gap-1", orientation === "horizontal" && "flex-1 basis-60")}>
        <Label {...(htmlFor ? { htmlFor } : {})} className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {label}
          {badge}
        </Label>
        {hint ? <p className="max-w-prose text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children ? (
        <div
          data-slot="settings-row-control"
          className={cn(
            "flex min-w-0 items-center gap-2",
            orientation === "horizontal"
              ? // Narrow, a field takes its own line, as wide as the row.
                "max-w-full flex-none justify-end @max-2xl/settings:has-[[data-slot=combobox-input],>[data-slot=input],>[data-slot=select-trigger]]:w-full @max-2xl/settings:[&_[data-slot=combobox-input]]:w-full @max-2xl/settings:[&>[data-slot=input]]:w-full @max-2xl/settings:[&>[data-slot=select-trigger]]:w-full"
              : "w-full",
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

/* ── danger zone ───────────────────────────────────────────────────────── */

/** A section for irreversible actions: a destructive frame and title; put `SettingsRow`s with destructive buttons inside. */
function SettingsDangerZone({
  title = "Danger zone",
  description,
  effect: effectProp,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  effect?: EffectProp;
}) {
  const ctx = React.useContext(SettingsContext);
  const effect = effectProp ?? ctx.effect;
  return (
    <section data-slot="settings-danger-zone" className={cn("flex flex-col gap-3", className)} {...props}>
      <div className="flex flex-col gap-0.5">
        <h3 className="type-display flex items-center gap-2 text-base font-heading text-destructive">
          <TriangleAlert aria-hidden className="size-4" />
          {title}
        </h3>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "flex flex-col surface-card rounded-(--card-radius) border border-destructive/40 bg-[color-mix(in_oklab,var(--card)_96%,var(--destructive))] shadow-(--card-shadow)",
          effectClass(effect),
        )}
      >
        {children}
      </div>
    </section>
  );
}

/* ── save bar ──────────────────────────────────────────────────────────── */

/** A bar pinned to the bottom of the panel while there are unsaved changes. */
function SettingsSaveBar({
  dirty,
  saving = false,
  onSave,
  onDiscard,
  message = "You have unsaved changes.",
  saveLabel = "Save changes",
  discardLabel = "Discard",
  effect: effectProp,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  dirty: boolean;
  saving?: boolean;
  onSave?: () => void;
  onDiscard?: () => void;
  message?: React.ReactNode;
  saveLabel?: string;
  discardLabel?: string;
  effect?: EffectProp;
}) {
  const ctx = React.useContext(SettingsContext);
  const effect = effectProp ?? ctx.effect;
  if (!dirty && !saving) return null;
  return (
    <div
      data-slot="settings-save-bar"
      data-fx-surface=""
      role="status"
      {...effectProps(effect)}
      className={cn(
        "surface-floating sticky bottom-4 z-10 flex animate-enter flex-wrap items-center justify-between gap-3 rounded-(--card-radius) border border-line bg-popover py-3 pr-3 pl-4 text-popover-foreground shadow-(--overlay-shadow)",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <p className="text-sm">{message}</p>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" disabled={saving} onClick={onDiscard}>
          {discardLabel}
        </Button>
        <Button size="sm" disabled={saving} onClick={onSave}>
          {saving ? <Spinner /> : null}
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

export { SettingsDangerZone, SettingsHeader, SettingsRow, SettingsSaveBar, SettingsSection, SettingsShell };
