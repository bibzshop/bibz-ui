/**
 * The design switcher: a round cog in the corner of every page. It opens the
 * library's Dial menu: one cogwheel per layer (look, style, material, motion,
 * backdrop, mode). Spin a wheel and the page changes at every notch; the
 * entrance replays once the wheel settles. Every finer control lives in the
 * theme studio, one link away.
 */
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Button } from "@/registry/base/ui/button";
import {
  type DialCategory,
  type DialItem,
  DialMenu,
  DialMenuContent,
  DialMenuTrigger,
  DialMenuWheels,
} from "@/registry/base/ui/dial";
import {
  ANIMATIONS,
  type AnimationChoice,
  BACKDROPS,
  type BackdropId,
  MATERIALS,
  seedTheme,
} from "@/registry/core/lib/engine";
import {
  Dices,
  Layers,
  Paintbrush,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Waves,
} from "@/registry/core/lib/icons";
import { parseTheme, type Theme, useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { PRESETS } from "./presets";

/** Replays the entrance of every `[data-enter]` container (the engine runtime watches the attribute). */
export function replayEntrance() {
  const token = String(Date.now());
  for (const el of document.querySelectorAll("[data-enter]")) el.setAttribute("data-enter", token);
}

/** The colour a look shows on its tooth: its backdrop, else its accent. */
function swatch(t: Theme): string | undefined {
  const c = t.atmosphere.colors;
  if (c.length > 1) return `linear-gradient(135deg, ${c.slice(0, 3).join(", ")})`;
  if (c[0]) return c[0];
  const own = t.tweaks.colors ?? t.tweaks.dark;
  return own?.accent ?? own?.page;
}

const YOURS = "yours";
const LOOKS: DialItem[] = PRESETS.map(({ id, theme }) => ({ value: id, label: theme.name, color: swatch(theme) }));
const STYLES: DialItem[] = SKINS.map((s) => ({ value: s.id, label: s.name }));
const MATERIAL_ITEMS: DialItem[] = [
  { value: "auto", label: "As styled" },
  ...MATERIALS.map((m) => ({ value: m.id, label: m.name })),
];
const MOTION_ITEMS: DialItem[] = [
  { value: "auto", label: "As styled" },
  ...ANIMATIONS.map((a) => ({ value: a.id, label: a.name })),
];
const BACKDROP_ITEMS: DialItem[] = BACKDROPS.map((b) => ({ value: b.id, label: b.name }));
const MODES: DialItem[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const replaySoon = () => requestAnimationFrame(() => requestAnimationFrame(replayEntrance));

export function DesignSwitcher() {
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  // The theme you had before spinning through the looks, so the wheel can bring it back.
  const yours = useRef<Theme>(theme);
  const look = PRESETS.find((p) => p.theme.name === theme.name)?.id;
  if (!look) yours.current = theme;
  if (pathname.startsWith("/theme")) return null;

  const mine = PRESETS.some((p) => p.theme.name === yours.current.name)
    ? []
    : [{ value: YOURS, label: yours.current.name, color: swatch(yours.current) }];
  const looks: DialItem[] = [...mine, ...LOOKS];
  const animation = typeof theme.animation === "string" ? theme.animation : "auto";
  const categories: DialCategory[] = [
    {
      id: "look",
      label: "Look",
      icon: Sparkles,
      items: looks,
      value: look ?? YOURS,
      onValueChange: (id: string) =>
        setTheme(id === YOURS ? yours.current : (PRESETS.find((p) => p.id === id)?.theme ?? theme)),
    },
    {
      id: "style",
      label: "Style",
      icon: Paintbrush,
      items: STYLES,
      value: theme.skin,
      onValueChange: (id: string) => setTheme((t) => withStyle(t, id as SkinId)),
    },
    {
      id: "material",
      label: "Material",
      icon: Layers,
      items: MATERIAL_ITEMS,
      value: theme.material.id,
      onValueChange: (id: string) =>
        setTheme((t) => ({ ...t, material: { ...t.material, id: id as Theme["material"]["id"], params: {} } })),
    },
    {
      id: "motion",
      label: "Motion",
      icon: Waves,
      items: MOTION_ITEMS,
      value: animation,
      onValueChange: (id: string) => setTheme((t) => ({ ...t, animation: id as AnimationChoice })),
    },
    {
      id: "backdrop",
      label: "Backdrop",
      icon: Palette,
      items: BACKDROP_ITEMS,
      value: theme.atmosphere.backdrop,
      onValueChange: (id: string) =>
        setTheme((t) => ({ ...t, atmosphere: { ...t.atmosphere, backdrop: id as BackdropId } })),
    },
    {
      id: "mode",
      label: "Mode",
      icon: Sun,
      items: MODES,
      value: theme.mode,
      onValueChange: (mode: string) => setTheme((t) => ({ ...t, mode: mode as Theme["mode"] })),
    },
  ].map((c) => ({ ...c, onValueCommit: replaySoon }));

  const roll = () => {
    setTheme(parseTheme(seedTheme(Math.random().toString(36).slice(2, 6))));
    replaySoon();
  };
  return <Switcher categories={categories} onRoll={roll} />;
}

function Switcher({ categories, onRoll }: { categories: DialCategory[]; onRoll: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <DialMenu open={open} onOpenChange={setOpen} modal={false}>
      <DialMenuTrigger
        aria-label="Change the design"
        className="fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 sm:right-5 sm:bottom-5"
      />
      <DialMenuContent onInteractOutside={(e) => e.preventDefault()} onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialMenuWheels categories={categories} />
        <div className="flex w-full items-center justify-center gap-1 border-t border-line pt-3">
          <Button variant="ghost" size="sm" onClick={onRoll}>
            <Dices /> Roll
          </Button>
          <Button variant="ghost" size="sm" onClick={replayEntrance}>
            <RotateCcw /> Replay
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/theme" onClick={() => setOpen(false)}>
              <SlidersHorizontal /> Studio
            </Link>
          </Button>
        </div>
      </DialMenuContent>
    </DialMenu>
  );
}
