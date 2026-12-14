/**
 * The design switcher: a round cog in the corner of every page, the library's
 * Dial. A tap opens two rings: the inner one picks what to change (look, style,
 * material, motion, backdrop), the outer one its options. A press and hold opens
 * the mode and two sliders (corner radius, effect strength). Turn a ring and the
 * page changes at every notch; the entrance replays once the ring settles. Every
 * finer control lives in the theme studio.
 */
import { useRef, useState } from "react";
import { useLocation } from "react-router";
import { Dial, type DialItem, DialLayer, DialRing, DialSlider, DialTrigger } from "@/registry/base/ui/dial";
import { ANIMATIONS, type AnimationChoice, BACKDROPS, type BackdropId, MATERIALS } from "@/registry/core/lib/engine";
import { TEXTURE_RANGE, type Theme, useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { PRESETS } from "./presets";

/** Replays the entrance of every `[data-enter]` container (the engine runtime watches the attribute). */
export function replayEntrance() {
  const token = String(Date.now());
  for (const el of document.querySelectorAll("[data-enter]")) el.setAttribute("data-enter", token);
}

/** The swatch a look shows next to its name: its backdrop, else its accent. */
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

type Category = "look" | "style" | "material" | "motion" | "backdrop";
const CATEGORIES: DialItem[] = [
  { value: "look", label: "Look" },
  { value: "style", label: "Style" },
  { value: "material", label: "Material" },
  { value: "motion", label: "Motion" },
  { value: "backdrop", label: "Backdrop" },
];

const replaySoon = () => requestAnimationFrame(() => requestAnimationFrame(replayEntrance));

export function DesignSwitcher() {
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  // The theme you had before spinning through the looks, so the wheel can bring it back.
  const yours = useRef<Theme>(theme);
  const [category, setCategory] = useState<Category>("look");
  const look = PRESETS.find((p) => p.theme.name === theme.name)?.id;
  if (!look) yours.current = theme;
  if (pathname.startsWith("/theme")) return null;

  const mine = PRESETS.some((p) => p.theme.name === yours.current.name)
    ? []
    : [{ value: YOURS, label: yours.current.name, color: swatch(yours.current) }];
  const looks: DialItem[] = [...mine, ...LOOKS];
  const animation = typeof theme.animation === "string" ? theme.animation : "auto";
  const ring = (label: string, items: DialItem[], value: string, onValueChange: (v: string) => void) => (
    <DialRing
      key={label}
      label={label}
      items={items}
      value={value}
      onValueChange={onValueChange}
      onValueCommit={replaySoon}
    />
  );
  const options: Record<Category, React.ReactElement> = {
    look: ring("Look", looks, look ?? YOURS, (id) =>
      setTheme(id === YOURS ? yours.current : (PRESETS.find((p) => p.id === id)?.theme ?? theme)),
    ),
    style: ring("Style", STYLES, theme.skin, (id) => setTheme((t) => withStyle(t, id as SkinId))),
    material: ring("Material", MATERIAL_ITEMS, theme.material.id, (id) =>
      setTheme((t) => ({ ...t, material: { ...t.material, id: id as Theme["material"]["id"], params: {} } })),
    ),
    motion: ring("Motion", MOTION_ITEMS, animation, (id) =>
      setTheme((t) => ({ ...t, animation: id as AnimationChoice })),
    ),
    backdrop: ring("Backdrop", BACKDROP_ITEMS, theme.atmosphere.backdrop, (id) =>
      setTheme((t) => ({ ...t, atmosphere: { ...t.atmosphere, backdrop: id as BackdropId } })),
    ),
  };

  return (
    <Dial variant="corner" anchor="bottom-right">
      <DialTrigger aria-label="Change the design (hold for more)" />
      <DialLayer>
        <DialRing
          label="Change"
          items={CATEGORIES}
          value={category}
          onValueChange={(v) => setCategory(v as Category)}
        />
        {options[category]}
      </DialLayer>
      <DialLayer on="hold">
        {ring("Mode", MODES, theme.mode, (mode) => setTheme((t) => ({ ...t, mode: mode as Theme["mode"] })))}
        <DialSlider
          label="Radius"
          min={0}
          max={32}
          value={theme.tweaks.radius ?? 12}
          format={(v) => `${v}px`}
          onValueChange={(radius) => setTheme((t) => ({ ...t, tweaks: { ...t.tweaks, radius } }))}
        />
        <DialSlider
          label="Effects"
          min={TEXTURE_RANGE.min}
          max={TEXTURE_RANGE.max}
          step={0.1}
          value={theme.texture}
          format={(v) => `${v.toFixed(1)}×`}
          onValueChange={(texture) => setTheme((t) => ({ ...t, texture }))}
          onValueCommit={replaySoon}
        />
      </DialLayer>
    </Dial>
  );
}
