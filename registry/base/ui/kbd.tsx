/**
 * Kbd — a keyboard key (`Kbd`), a row of keys (`KbdGroup`), and a whole
 * shortcut from key names (`KbdShortcut`).
 *
 * KbdShortcut props: `keys` (e.g. `["mod", "K"]`; `mod` is ⌘ on a Mac and Ctrl
 * elsewhere), `platform` (`mac` | `other`, detected by default), `labels`
 * (the names of named keys off a Mac, English by default).
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none",
        "[&_svg:not([class*='size-'])]:size-3",
        "[[data-slot=tooltip-content]_&]:bg-inverse-foreground/20 [[data-slot=tooltip-content]_&]:text-inverse-foreground",
        className,
      )}
      {...props}
    />
  );
}

function KbdGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <kbd data-slot="kbd-group" className={cn("inline-flex items-center gap-1", className)} {...props} />;
}

export type KbdPlatform = "mac" | "other";

const NAMED_KEYS = {
  mod: "Ctrl",
  enter: "Enter",
  escape: "Esc",
  shift: "Shift",
  alt: "Alt",
  ctrl: "Ctrl",
  tab: "Tab",
  backspace: "Backspace",
  delete: "Delete",
  space: "Space",
};
export type NamedKey = keyof typeof NAMED_KEYS;

/** Symbols used on a Mac instead of the key's name. */
const MAC_SYMBOLS: Record<string, string> = {
  mod: "⌘",
  alt: "⌥",
  shift: "⇧",
  ctrl: "⌃",
  enter: "⏎",
  escape: "⎋",
};
/** Arrows stay symbols on every platform. */
const ARROWS: Record<string, string> = { up: "↑", down: "↓", left: "←", right: "→" };

/** The browser's platform; `other` outside a browser. */
function detectPlatform(): KbdPlatform {
  if (typeof navigator === "undefined") return "other";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const id = nav.userAgentData?.platform ?? nav.platform ?? "";
  return /mac|iphone|ipad/i.test(id) ? "mac" : "other";
}

function KbdShortcut({
  keys,
  platform,
  labels,
  className,
  ...props
}: Omit<React.ComponentProps<typeof KbdGroup>, "children"> & {
  keys: readonly string[];
  platform?: KbdPlatform;
  labels?: Partial<Record<NamedKey, string>>;
}) {
  const current = platform ?? detectPlatform();
  const label = (key: string): string => {
    const symbol = ARROWS[key] ?? (current === "mac" ? MAC_SYMBOLS[key] : undefined);
    if (symbol) return symbol;
    if (key in NAMED_KEYS) return labels?.[key as NamedKey] ?? NAMED_KEYS[key as NamedKey];
    return key.length === 1 ? key.toUpperCase() : key;
  };
  return (
    <KbdGroup data-slot="kbd-shortcut" className={className} {...props}>
      {keys.map((key, index) => (
        <Kbd key={`${key}-${index}`}>{label(key)}</Kbd>
      ))}
    </KbdGroup>
  );
}

export { Kbd, KbdGroup, KbdShortcut, detectPlatform };
