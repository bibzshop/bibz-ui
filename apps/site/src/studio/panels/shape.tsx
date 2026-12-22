/** Corners and depth first, then the design language they sit on. */
import { memo } from "react";
import { SHADOW_KINDS } from "@/registry/core/lib/engine";
import { DEFAULT_THEME, type Theme, withStyle } from "@/registry/core/lib/theme";
import type { SkinId } from "@/registry/core/lib/theme-options";
import { STYLE_GROUPS } from "../../signal/style-switch";
import { ThemeFrame } from "../live";
import { locks, useStudioContext } from "../state";
import { pickStyle } from "../theme-ops";
import { Pick, Section, SliderRow, Stamp } from "../ui";

const SKIN_THEMES = new Map<SkinId, Theme>(
  STYLE_GROUPS.flatMap((g) => g.skins.map((s) => [s.id, withStyle(DEFAULT_THEME, s.id)] as const)),
);

const StyleTile = memo(function StyleTile({
  id,
  name,
  description,
  mode,
  selected,
  pick,
}: {
  id: SkinId;
  name: string;
  description: string;
  mode: Theme["mode"];
  selected: boolean;
  pick: (id: SkinId) => void;
}) {
  const theme = SKIN_THEMES.get(id) ?? DEFAULT_THEME;
  return (
    <Pick label={name} title={description} selected={selected} onSelect={() => pick(id)}>
      <Stamp theme={mode === theme.mode ? theme : { ...theme, mode }} />
    </Pick>
  );
});

export function ShapePanel() {
  const { theme, edit } = useStudioContext();
  const kept = locks.use();
  const pick = (skin: SkinId) => edit((t) => pickStyle(t, skin, kept), { whole: true });
  const { radius, shadow = "style" } = theme.tweaks;
  return (
    <>
      <SliderRow
        label="Corners"
        value={radius ?? 12}
        shown={radius === undefined ? "style's own" : undefined}
        min={0}
        max={36}
        format={(v) => `${v}px`}
        update={(t, v) => ({ ...t, tweaks: { ...t.tweaks, radius: v } })}
        onReset={
          radius === undefined ? undefined : () => edit((t) => ({ ...t, tweaks: { ...t.tweaks, radius: undefined } }))
        }
      />
      <Section title="Depth">
        <div className="grid grid-cols-6 gap-1.5">
          {SHADOW_KINDS.map((s) => (
            <Pick
              key={s.id}
              label={s.id === "hard" ? "Hard" : s.name}
              selected={shadow === s.id}
              onSelect={() => edit((t) => ({ ...t, tweaks: { ...t.tweaks, shadow: s.id } }))}
            >
              <ThemeFrame
                theme={{
                  ...DEFAULT_THEME,
                  mode: theme.mode,
                  skin: theme.skin,
                  palette: theme.palette,
                  hue: theme.hue,
                  chroma: theme.chroma,
                  tweaks: { ...theme.tweaks, radius: 8, shadow: s.id },
                }}
                className="grid h-12 place-items-center bg-surface-sunken"
              >
                <span className="size-6 rounded-[5px] border border-line bg-card shadow-(--card-shadow)" />
              </ThemeFrame>
            </Pick>
          ))}
        </div>
      </Section>
      {STYLE_GROUPS.map((group) => (
        <Section key={group.kind} title={group.kind === "brand" ? "In the manner of" : "Style"}>
          <div data-studio-tiles className="grid grid-cols-3 gap-y-0.5">
            {group.skins.map((s) => (
              <StyleTile
                key={s.id}
                id={s.id}
                name={s.name}
                description={s.description}
                mode={theme.mode}
                selected={theme.skin === s.id}
                pick={pick}
              />
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}
