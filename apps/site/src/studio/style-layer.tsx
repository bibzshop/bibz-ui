/**
 * The style layer: every design style rendered live in a tile, what picking
 * one brings along (palette, faces, icons, effect level) with the choice to
 * keep yours, and the shape over the style (radius, shadow).
 */
import { useState } from "react";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { SHADOW_KINDS, type ShadowKind } from "@/registry/core/lib/engine";
import { resolveThemeEffect, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId, type StyleDefaults } from "@/registry/core/lib/theme-options";
import { lookOf } from "../signal/looks";
import { STYLE_GROUPS } from "../signal/style-switch";
import { effectName, fontName, paletteName } from "./describe";
import {
  LayerIntro,
  type LayerProps,
  Note,
  OptionCard,
  ResetLink,
  Section,
  SliderField,
  ThemeTile,
  TileSample,
} from "./ui";

type Keep = "palette" | "fonts" | "icons" | "texture" | "effect";

const KEEP_LABELS: Record<Keep, string> = {
  palette: "my palette",
  fonts: "my faces",
  icons: "my icons",
  texture: "my effect level",
  effect: "my effect",
};

const SHADOW_WORDS: Record<ShadowKind, string> = {
  style: "Whatever the style draws.",
  none: "Flat: no shadow at all.",
  soft: "A wide, faint shadow.",
  float: "Lifted high off the page.",
  hard: "A solid offset block, poster-like.",
  glow: "A coloured halo in the accent.",
};

export function StyleLayer({ theme, onChange }: LayerProps) {
  const [keep, setKeep] = useState<readonly Keep[]>([]);
  const active = SKINS.find((s) => s.id === theme.skin);
  const d: StyleDefaults = active?.defaults ?? {};
  const pickStyle = (skin: SkinId) => onChange((t) => withStyle(t, skin, keep));
  const toggleKeep = (k: Keep, on: boolean) => setKeep((ks) => (on ? [...ks, k] : ks.filter((x) => x !== k)));
  const brings = [
    d.palette && `palette ${paletteName(d.palette)}`,
    d.fonts && `faces ${fontName(d.fonts.display)} / ${fontName(d.fonts.body)}`,
    d.icons && `${d.icons.set} icons (${d.icons.stroke})`,
    d.texture !== undefined && `effect level ${d.texture}×`,
  ].filter(Boolean);

  return (
    <div>
      <LayerIntro
        title="Style"
        lead="The design language: colours of the ground, lines, corners, depth, type and the small details. It is the base every other layer sits on. Each tile below is a real card drawn in that style."
        affects={["every component", "page ground", "corners", "borders", "shadows", "default type"]}
      />

      <Section
        title="Pick a style"
        hint="Design styles are looks; brand systems follow a known product's design language."
      >
        {STYLE_GROUPS.map((group) => (
          <div key={group.kind} className="space-y-2">
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              {group.label} · {group.skins.length}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {group.skins.map((skin) => (
                <OptionCard
                  key={skin.id}
                  selected={theme.skin === skin.id}
                  onSelect={() => pickStyle(skin.id)}
                  title={skin.name}
                  meta={lookOf(skin.id).marks}
                  preview={
                    <ThemeTile theme={withStyle(theme, skin.id, keep)} className="h-20">
                      <TileSample title={skin.name} />
                    </ThemeTile>
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </Section>

      {active && (
        <Section title={`${active.name}`} hint={active.description}>
          <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="text-muted-foreground">Its marks</dt>
            <dd>{lookOf(active.id).marks}</dd>
            <dt className="text-muted-foreground">Its own effect</dt>
            <dd>{effectName(resolveThemeEffect({ skin: active.id, effect: "auto" }))}</dd>
            <dt className="text-muted-foreground">It brings</dt>
            <dd>{brings.length ? brings.join(", ") : "nothing else: it keeps the current palette, faces and icons"}</dd>
          </dl>
          <Note>
            Picking a style also takes what it brings, so it looks as designed. Tick what you want to keep from your own
            theme instead:
          </Note>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {(Object.keys(KEEP_LABELS) as Keep[]).map((k) => (
              <div key={k} className="flex items-center gap-2 text-xs">
                <Checkbox
                  id={`studio-keep-${k}`}
                  checked={keep.includes(k)}
                  onCheckedChange={(on) => toggleKeep(k, on === true)}
                />
                <label htmlFor={`studio-keep-${k}`}>Keep {KEEP_LABELS[k]}</label>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Shape over the style" hint="Two overrides that leave the rest of the style as it is.">
        <SliderField
          label="Corner radius"
          hint={
            <>
              A card's corner; buttons, fields and menus get smaller steps of it.{" "}
              <ResetLink
                disabled={theme.tweaks.radius === undefined}
                onClick={() => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, radius: undefined } }))}
              />
            </>
          }
          value={theme.tweaks.radius ?? 12}
          min={0}
          max={40}
          format={(v) => (theme.tweaks.radius === undefined ? "style's" : `${v}px`)}
          onChange={(radius) => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, radius } }))}
        />
        <div className="space-y-1.5">
          <div className="text-xs font-medium">Shadow</div>
          <div className="grid grid-cols-3 gap-2">
            {SHADOW_KINDS.map((s) => (
              <OptionCard
                key={s.id}
                selected={(theme.tweaks.shadow ?? "style") === s.id}
                onSelect={() => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, shadow: s.id } }))}
                title={s.name}
                description={SHADOW_WORDS[s.id]}
                preview={
                  <ThemeTile
                    theme={{ ...theme, tweaks: { ...theme.tweaks, shadow: s.id } }}
                    className="h-14 bg-surface-sunken"
                  >
                    <div className="grid h-full place-items-center">
                      <div className="h-7 w-14 rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow)" />
                    </div>
                  </ThemeTile>
                }
              />
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
