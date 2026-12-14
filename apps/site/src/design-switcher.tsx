/**
 * The design switcher: one button, on every page, that changes the whole
 * design while you look at a component. It opens a panel (a popover, so it
 * grows out of the button in the active material) with the ready-made looks,
 * a seed that draws a whole theme from a word, and every layer for fine-tuning.
 * The panel stays open while you click around the page; Escape or the close
 * button shuts it.
 */
import { type ReactNode, useState } from "react";
import { useLocation } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { seedTheme } from "@/registry/core/lib/engine";
import { ChevronDown, Dices, RotateCcw, Sparkles, X } from "@/registry/core/lib/icons";
import {
  DEFAULT_THEME,
  EFFECT_STYLES,
  parseTheme,
  TEXTURE_RANGE,
  type Theme,
  type ThemeEffect,
  useTheme,
  withStyle,
} from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { PRESETS } from "./presets";
import { STYLE_GROUPS } from "./signal/style-switch";
import { AnimationSection, AtmosphereSection, MaterialSection, TweaksSection } from "./theme-builder/engine-controls";

/** Replays the entrance of every `[data-enter]` container (the engine runtime watches the attribute). */
export function replayEntrance() {
  const token = String(Date.now());
  for (const el of document.querySelectorAll("[data-enter]")) el.setAttribute("data-enter", token);
}

const label = (t: Theme) => {
  const parts = [
    t.material.id !== "auto" ? t.material.id : null,
    typeof t.animation === "string" && t.animation !== "auto" ? t.animation : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : (SKINS.find((s) => s.id === t.skin)?.name ?? t.skin);
};

/** Up to three dots that sum a look up: its backdrop colours, else its own colours. */
function Swatch({ theme }: { theme: Theme }) {
  const own = theme.tweaks.colors ?? theme.tweaks.dark;
  const colors = theme.atmosphere.colors.length
    ? theme.atmosphere.colors
    : [own?.page, own?.surface, own?.accent].filter((c): c is string => Boolean(c));
  if (!colors.length) return null;
  return (
    <span aria-hidden className="flex -space-x-1">
      {colors.slice(0, 3).map((c) => (
        <span key={c} className="size-3 rounded-full border border-background" style={{ background: c }} />
      ))}
    </span>
  );
}

function Looks({ theme, apply }: { theme: Theme; apply: (t: Theme) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {PRESETS.map(({ id, theme: preset }) => {
        const active = theme.name === preset.name;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => apply(preset)}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-(--field-radius) border border-line bg-card/60 px-2.5 py-1.5 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring",
              active && "border-primary ring-1 ring-primary/40",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-foreground">{preset.name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{label(preset)}</span>
            </span>
            <Swatch theme={preset} />
          </button>
        );
      })}
    </div>
  );
}

function Seed({ apply }: { apply: (t: Theme) => void }) {
  const [word, setWord] = useState("");
  const roll = (w: string) => {
    const seed = w.trim() || Math.random().toString(36).slice(2, 6);
    setWord(seed);
    apply(parseTheme(seedTheme(seed)));
  };
  return (
    <form
      className="flex gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        roll(word);
      }}
    >
      <Input
        aria-label="Seed"
        placeholder="Type a word, or roll"
        value={word}
        onChange={(e) => setWord(e.target.value)}
        className="h-9 font-mono"
        autoComplete="off"
        spellCheck={false}
      />
      <Button type="submit" size="sm" className="h-9 shrink-0">
        <Dices /> {word.trim() ? "Draw" : "Roll"}
      </Button>
    </form>
  );
}

function Basics({ theme, setTheme }: { theme: Theme; setTheme: ReturnType<typeof useTheme>["setTheme"] }) {
  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-foreground">Style</span>
        <select
          aria-label="Style"
          value={theme.skin}
          onChange={(e) => setTheme((t) => withStyle(t, e.target.value as SkinId))}
          className="h-8 w-full rounded-(--field-radius) border border-input bg-transparent px-2 text-sm text-foreground"
        >
          {STYLE_GROUPS.map((g) => (
            <optgroup key={g.kind} label={g.label}>
              {g.skins.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-foreground">Component effects</span>
        <select
          aria-label="Component effects"
          value={theme.effect}
          onChange={(e) => setTheme((t) => ({ ...t, effect: e.target.value as ThemeEffect }))}
          className="h-8 w-full rounded-(--field-radius) border border-input bg-transparent px-2 text-sm text-foreground"
        >
          {EFFECT_STYLES.map((fx) => (
            <option key={fx.id} value={fx.id}>
              {fx.name}
            </option>
          ))}
        </select>
      </label>
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-foreground">Mode</span>
        <SegmentedControl<Theme["mode"]>
          label="Mode"
          stretch
          size="sm"
          value={theme.mode}
          onValueChange={(mode) => setTheme((t) => ({ ...t, mode }))}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "system", label: "System" },
          ]}
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="font-medium text-foreground">Effect level</span>
          <span className="font-mono text-muted-foreground tabular-nums">{theme.texture.toFixed(2)}</span>
        </div>
        <Slider
          aria-label="Effect level"
          value={[theme.texture]}
          min={TEXTURE_RANGE.min}
          max={TEXTURE_RANGE.max}
          step={TEXTURE_RANGE.step}
          onValueChange={([v]) => v !== undefined && setTheme((t) => ({ ...t, texture: v }))}
        />
      </div>
    </div>
  );
}

function Heading({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{children}</h3>
      {action}
    </div>
  );
}

export function DesignSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [fine, setFine] = useState(false);
  const { pathname } = useLocation();
  if (pathname.startsWith("/theme")) return null;

  const apply = (next: Theme) => {
    setTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(replayEntrance));
  };
  const props = { theme, onChange: setTheme, onRandomize: () => undefined, onReset: () => apply(DEFAULT_THEME) };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <Button
          aria-label="Change the design"
          className="fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 h-11 gap-2 rounded-full px-4 shadow-(--overlay-shadow) sm:right-5 sm:bottom-5"
        >
          <Sparkles />
          <span className="max-w-32 truncate">{theme.name}</span>
          <ChevronDown className={cn("transition-transform duration-fast", open && "rotate-180")} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={10}
        collisionPadding={8}
        onInteractOutside={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="flex max-h-[min(44rem,calc(100svh-6rem))] w-[min(25rem,calc(100vw-1rem))] flex-col gap-0 overflow-hidden p-0"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Design</p>
            <p className="truncate text-xs text-muted-foreground">
              {theme.name} · {label(theme)}
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Replay the entrance" onClick={replayEntrance}>
            <RotateCcw />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={() => setOpen(false)}>
            <X />
          </Button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
          <section className="space-y-2">
            <Heading>Looks</Heading>
            <Looks theme={theme} apply={apply} />
          </section>
          <section className="space-y-2">
            <Heading>From a seed</Heading>
            <Seed apply={apply} />
            <p className="text-[11px] text-muted-foreground">The same word always gives the same theme.</p>
          </section>
          <section className="space-y-3">
            <Heading>Basics</Heading>
            <Basics theme={theme} setTheme={setTheme} />
          </section>
          <section>
            <button
              type="button"
              aria-expanded={fine}
              onClick={() => setFine((v) => !v)}
              className="flex w-full items-center justify-between py-1 text-left"
            >
              <Heading>Every layer</Heading>
              <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", fine && "rotate-180")} />
            </button>
            {fine && (
              <div className="mt-1">
                <MaterialSection {...props} />
                <AnimationSection {...props} onReplay={replayEntrance} />
                <AtmosphereSection {...props} />
                <TweaksSection {...props} />
              </div>
            )}
          </section>
        </div>
      </PopoverContent>
    </Popover>
  );
}
