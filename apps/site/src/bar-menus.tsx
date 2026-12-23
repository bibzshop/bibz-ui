/**
 * What opens from the top bar: the theme (ready-made looks, light or dark, primitive library),
 * the quieter pages, and the whole menu on a phone. One chunk, loaded on the first hover.
 */
import { type ReactNode, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ArrowRight, Monitor, Moon, Search, Sun } from "@/registry/core/lib/icons";
import { type Theme, useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { PRIMITIVES, type PrimitivesId } from "./catalog";
import type { BarMenuProps } from "./frame";
import { SiteLink, SiteNavLink } from "./link";
import { MORE, NAV } from "./nav";
import { PRESETS } from "./presets";
import { StyleGlyph } from "./signal/style-glyph";
import { palette, primitives } from "./stores";

/** A popover hung from a button that was on the page before its code was. */
function BarPopover({
  button,
  open,
  onOpenChange,
  label,
  className,
  children,
}: BarMenuProps & { label: string; className?: string; children: ReactNode }) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor virtualRef={button as { current: HTMLButtonElement }} />
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label={label}
        className={className}
        onInteractOutside={(e) => {
          if (button.current?.contains(e.target as Node)) e.preventDefault();
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          button.current?.focus({ preventScroll: true });
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

const ROW =
  "block rounded-(--nav-radius) px-3 py-2 transition-colors duration-fast hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-accent";

export function MoreMenu(props: BarMenuProps) {
  return (
    <BarPopover {...props} label="More pages" className="w-80 p-1.5">
      <ul>
        {MORE.map((m) => (
          <li key={m.to}>
            <SiteNavLink to={m.to} className={ROW} onClick={() => props.onOpenChange(false)}>
              <span className="block text-sm font-medium">{m.label}</span>
              <span className="block text-xs text-pretty text-muted-foreground">{m.line}</span>
            </SiteNavLink>
          </li>
        ))}
      </ul>
    </BarPopover>
  );
}

export function PhoneMenu(props: BarMenuProps) {
  const close = () => props.onOpenChange(false);
  return (
    <BarPopover {...props} label="Menu" className="w-[calc(100vw-1rem)] max-w-sm p-2">
      <button
        type="button"
        className={cn(ROW, "flex w-full items-center gap-2 py-3 text-left text-base text-muted-foreground")}
        onClick={() => {
          close();
          palette.set(true);
        }}
      >
        <Search className="size-4" /> Search everything
      </button>
      <ul className="border-t border-line pt-1">
        {NAV.map((n) => (
          <li key={n.to}>
            <SiteNavLink to={n.to} className={cn(ROW, "py-2.5 text-lg font-medium type-display")} onClick={close}>
              {n.label}
            </SiteNavLink>
          </li>
        ))}
      </ul>
      <ul className="mt-1 grid grid-cols-2 border-t border-line pt-1">
        {MORE.map((n) => (
          <li key={n.to}>
            <SiteNavLink to={n.to} className={cn(ROW, "py-2.5 text-sm text-muted-foreground")} onClick={close}>
              {n.label}
            </SiteNavLink>
          </li>
        ))}
      </ul>
    </BarPopover>
  );
}

/** A look, told by its shapes: a button, a mark, a slider, in its own ground and colours. */
function LookTile({ theme, on, label, onPick }: { theme: Theme; on: boolean; label: string; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className="group/look min-w-0 cursor-pointer text-left outline-none"
    >
      <span
        className={cn(
          "block overflow-hidden rounded-lg border border-line transition-colors duration-fast group-hover/look:border-line-strong group-focus-visible/look:outline-2 group-focus-visible/look:outline-offset-2 group-focus-visible/look:outline-ring",
          on && "border-primary! ring-1 ring-primary",
        )}
      >
        <StyleGlyph theme={theme} className="h-12" />
      </span>
      <span
        className={cn(
          "mt-1 block truncate text-xs text-muted-foreground group-hover/look:text-foreground",
          on && "font-medium text-foreground",
        )}
      >
        {label}
      </span>
    </button>
  );
}

const MODES = [
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
  { value: "system", label: "Same as the system", icon: <Monitor /> },
] as const;

export function ThemeMenu(props: BarMenuProps) {
  const { theme, setTheme } = useTheme();
  const lib = primitives.use();
  const look = PRESETS.find((p) => p.theme.name === theme.name && p.theme.skin === theme.skin)?.id;
  // The theme you had before trying the looks: it stays one click away.
  const [yours] = useState<Theme | null>(() => (look ? null : theme));
  return (
    <BarPopover {...props} label="Theme" className="w-[min(22rem,calc(100vw-1rem))] p-0">
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <h2 className="text-sm font-medium">Looks</h2>
        <SegmentedControl
          label="Light or dark"
          size="sm"
          iconOnly
          value={theme.mode}
          onValueChange={(mode) => setTheme((t) => ({ ...t, mode }))}
          options={MODES}
        />
      </div>
      <div className="grid max-h-80 grid-cols-3 gap-x-2.5 gap-y-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-3">
        {yours && <LookTile theme={yours} label="Yours" on={!look} onPick={() => setTheme(yours)} />}
        {PRESETS.map((p) => (
          <LookTile
            key={p.id}
            theme={p.theme}
            label={p.theme.name}
            on={p.id === look}
            onPick={() => setTheme(p.theme)}
          />
        ))}
      </div>
      <div className="border-t border-line px-4 py-3">
        <p className="mb-1.5 text-xs text-muted-foreground">Demos run on</p>
        <SegmentedControl
          label="Primitive library of the demos"
          size="sm"
          stretch
          value={lib}
          onValueChange={(id) => primitives.set(id as PrimitivesId)}
          options={PRIMITIVES.map((p) => ({ value: p.id, label: p.title }))}
        />
      </div>
      <div className="border-t border-line p-1.5">
        <Button variant="ghost" size="sm" className="w-full justify-between font-normal" asChild>
          <SiteLink to="/theme" onClick={() => props.onOpenChange(false)}>
            Open in Studio <ArrowRight />
          </SiteLink>
        </Button>
      </div>
    </BarPopover>
  );
}
