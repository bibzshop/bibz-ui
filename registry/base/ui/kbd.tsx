"use client";

/**
 * Kbd — a keyboard key (`Kbd`), a row of keys (`KbdGroup`), and a whole
 * shortcut from key names (`KbdShortcut`).
 *
 * KbdShortcut props: `keys` (e.g. `["mod", "K"]`; `mod` is ⌘ on a Mac and Ctrl
 * elsewhere), `platform` (`mac` | `other`, detected by default), `labels`
 * (the names of named keys off a Mac, English by default).
 *
 * KeyChord shows a stored chord string — `Mod+Shift+KeyK`, two steps split by a
 * space (`Mod+KeyK Mod+KeyS`): modifiers `Ctrl` `Alt` `Shift` `Meta` `Mod`, then a
 * `KeyboardEvent.code` (`KeyK`, `Digit1`, `Comma`, `ArrowUp`, `F5`…). Props:
 * `chord`, `platform`, `labels`. `chordKeys(chord, platform)` gives the key names.
 * KeyChord and `chordKeys` come from Maestro (`commands/key-chord-label.tsx`,
 * `chord-display.ts`).
 */
import * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Kbd({
  className,
  effect,
  ...props
}: React.ComponentProps<"kbd"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <kbd
      data-slot="kbd"
      {...effectProps(effect)}
      className={cn(
        "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm border border-[color-mix(in_oklab,var(--text)_13%,transparent)] bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_3%)] px-1 font-sans text-[0.6875rem] leading-none font-medium text-muted-foreground shadow-[0_1px_0_0_color-mix(in_oklab,var(--text)_14%,transparent)] select-none",
        // On an inverse or a filled ground it is a tint of the text, without the side of a key.
        "[[data-slot=button]:is([data-variant=default],[data-variant=gradient],[data-variant=inverse],[data-variant=destructive])_&]:border-transparent [[data-slot=button]:is([data-variant=default],[data-variant=gradient],[data-variant=inverse],[data-variant=destructive])_&]:bg-current/15 [[data-slot=button]:is([data-variant=default],[data-variant=gradient],[data-variant=inverse],[data-variant=destructive])_&]:text-inherit [[data-slot=button]:is([data-variant=default],[data-variant=gradient],[data-variant=inverse],[data-variant=destructive])_&]:shadow-none",
        "[&_svg:not([class*='size-'])]:size-3",
        "[[data-slot=tooltip-content]_&]:border-transparent [[data-slot=tooltip-content]_&]:shadow-none [[data-slot=tooltip-content]_&]:bg-inverse-foreground/20 [[data-slot=tooltip-content]_&]:text-inverse-foreground",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function KbdGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <kbd data-slot="kbd-group" className={cn("inline-flex items-center gap-[3px]", className)} {...props} />;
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
  meta: "Win",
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
  meta: "⌘",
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

const subscribeNever = () => () => {};

/** The given platform, or the detected one: the server says `other`, then the browser corrects it without a mismatch. */
function usePlatform(platform?: KbdPlatform): KbdPlatform {
  const detected = React.useSyncExternalStore(subscribeNever, detectPlatform, () => "other" as const);
  return platform ?? detected;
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
  const current = usePlatform(platform);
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

const CODE_NAMES: Record<string, string> = {
  Minus: "-",
  Equal: "=",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Backquote: "`",
  IntlBackslash: "<",
  NumpadAdd: "+",
  NumpadSubtract: "-",
  NumpadMultiply: "*",
  NumpadDivide: "/",
  NumpadDecimal: ".",
  NumpadEnter: "enter",
  Enter: "enter",
  Escape: "escape",
  Tab: "tab",
  Backspace: "backspace",
  Delete: "delete",
  Space: "space",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  PageUp: "PgUp",
  PageDown: "PgDn",
};

/** A `KeyboardEvent.code` as a key name for `KbdShortcut`: `KeyK` → `K`, `ArrowUp` → `up`. */
function keyNameForCode(code: string): string {
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter?.[1]) return letter[1];
  const digit = /^(?:Digit|Numpad)([0-9])$/.exec(code);
  if (digit?.[1]) return digit[1];
  return CODE_NAMES[code] ?? code;
}

/** The key names of each step of a chord, modifiers in the macOS order (⌃⌥⇧⌘). */
function chordKeys(chord: string, platform: KbdPlatform = detectPlatform()): string[][] {
  const mac = platform === "mac";
  return chord
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((step) => {
      const parts = step.split("+");
      const code = parts.pop() ?? "";
      const has = (m: string) => parts.includes(m);
      const keys: string[] = [];
      if (has("Ctrl") || (has("Mod") && !mac)) keys.push("ctrl");
      if (has("Alt")) keys.push("alt");
      if (has("Shift")) keys.push("shift");
      if (has("Meta") || (has("Mod") && mac)) keys.push(mac ? "mod" : "meta");
      keys.push(keyNameForCode(code));
      return keys;
    });
}

/** A stored chord as keycaps: one group per step. */
function KeyChord({
  chord,
  platform,
  labels,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  chord: string;
  platform?: KbdPlatform;
  labels?: Partial<Record<NamedKey, string>>;
}) {
  const current = usePlatform(platform);
  return (
    <span
      data-slot="key-chord"
      data-chord={chord}
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      {chordKeys(chord, current).map((keys, index) => (
        <KbdShortcut key={index} keys={keys} platform={current} labels={labels} />
      ))}
    </span>
  );
}

export { chordKeys, detectPlatform, Kbd, KbdGroup, KbdShortcut, KeyChord, keyNameForCode };
