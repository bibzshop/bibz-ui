/**
 * The design switcher: a round cog in the corner of every page, the library's
 * Dial. A tap opens three rings around it (look, style, material); a press and
 * hold opens three more (motion, backdrop, mode). Turn a ring and the page
 * changes at every notch; the entrance replays once the ring settles. Every
 * finer control lives in the theme studio.
 */
import { useRef } from "react";
import { useLocation } from "react-router";
import { Dial, type DialItem, DialLayer, DialRing, DialTrigger } from "@/registry/base/ui/dial";
import { ANIMATIONS, type AnimationChoice, BACKDROPS, type BackdropId, MATERIALS } from "@/registry/core/lib/engine";
import { type Theme, useTheme, withStyle } from "@/registry/core/lib/theme";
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
  const ring = (label: string, items: DialItem[], value: string, onValueChange: (v: string) => void) => (
    <DialRing label={label} items={items} value={value} onValueChange={onValueChange} onValueCommit={replaySoon} />
  );

  return (
    <Dial variant="corner" anchor="bottom-right">
      <DialTrigger aria-label="Change the design (hold for more)" />
      <DialLayer>
        {ring("Look", looks, look ?? YOURS, (id) =>
          setTheme(id === YOURS ? yours.current : (PRESETS.find((p) => p.id === id)?.theme ?? theme)),
        )}
        {ring("Style", STYLES, theme.skin, (id) => setTheme((t) => withStyle(t, id as SkinId)))}
        {ring("Material", MATERIAL_ITEMS, theme.material.id, (id) =>
          setTheme((t) => ({ ...t, material: { ...t.material, id: id as Theme["material"]["id"], params: {} } })),
        )}
      </DialLayer>
      <DialLayer on="hold">
        {ring("Motion", MOTION_ITEMS, animation, (id) => setTheme((t) => ({ ...t, animation: id as AnimationChoice })))}
        {ring("Backdrop", BACKDROP_ITEMS, theme.atmosphere.backdrop, (id) =>
          setTheme((t) => ({ ...t, atmosphere: { ...t.atmosphere, backdrop: id as BackdropId } })),
        )}
        {ring("Mode", MODES, theme.mode, (mode) => setTheme((t) => ({ ...t, mode: mode as Theme["mode"] })))}
      </DialLayer>
    </Dial>
  );
}
