/** What a tone is drawn with and how strong, then what things are made of and what they lie on. */
import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  BACKDROPS,
  type BackdropId,
  DEFAULT_ATMOSPHERE,
  MATERIALS,
  materialDef,
  NO_FINISH,
  REVEALS,
  resolveMaterial,
  TARGETS,
  type TargetId,
  TEXTURES,
  type TextureId,
} from "@/registry/core/lib/engine";
import { Plus, X } from "@/registry/core/lib/icons";
import { EFFECT_STYLES, TEXTURE_RANGE, type Theme, type ThemeEffect } from "@/registry/core/lib/theme";
import { COMPONENT_EFFECTS } from "@/registry/core/lib/utils";
import { useMedia } from "../../hooks";
import { plainTheme, RenderPick } from "../axes";
import { effectName } from "../describe";
import { ThemeFrame } from "../live";
import { useStudioContext } from "../state";
import { isRenderEffect, renderChoice, withEffect, withRender } from "../theme-ops";
import { ColorDot, Fold, Folds, Hint, Pick, ResetAction, Section, SliderRow, Stamp } from "../ui";

type MaterialId = Theme["material"]["id"];
const MATERIAL_IDS = ["auto", ...MATERIALS.map((m) => m.id)] as MaterialId[];
/** Light, not marks: dots, dither and plain are renders, picked above for the whole page. */
const EFFECTS: readonly ThemeEffect[] = [
  ...EFFECT_STYLES.map((e) => e.id),
  ...COMPONENT_EFFECTS.filter((id) => !EFFECT_STYLES.some((e) => e.id === id)),
].filter((id) => !isRenderEffect(id));

const materialTheme = (theme: Theme, id: MaterialId): Theme => {
  const def = materialDef(id === "auto" ? resolveMaterial({ ...theme.material, id }) : id);
  return {
    ...plainTheme(theme),
    material: { id, params: {}, reveal: "auto" },
    // A clear material needs something behind it to be told from a solid one.
    atmosphere: def.backdrop
      ? { ...DEFAULT_ATMOSPHERE, backdrop: "orbs", colors: theme.atmosphere.colors }
      : DEFAULT_ATMOSPHERE,
  };
};

const withAtmosphere = (t: Theme, patch: Partial<Theme["atmosphere"]>): Theme => ({
  ...t,
  atmosphere: { ...t.atmosphere, ...patch },
});
const withParam = (t: Theme, key: string, value: number | string): Theme => ({
  ...t,
  material: { ...t.material, params: { ...t.material.params, [key]: value } },
});

const NEW_COLOURS = ["#7c5cff", "#22d3ee", "#f97316"];

function BackdropColours() {
  const { theme, edit } = useStudioContext();
  const { colors } = theme.atmosphere;
  return (
    <div className="flex min-h-8 items-center gap-2 text-[13px]">
      <span className="mr-auto">Its colours</span>
      {colors.map((value, i) => (
        <span key={i} className="group/colour relative">
          <ColorDot
            label={`Backdrop colour ${i + 1}`}
            value={value}
            update={(t, hex) => withAtmosphere(t, { colors: t.atmosphere.colors.map((c, j) => (j === i ? hex : c)) })}
          />
          <button
            type="button"
            aria-label={`Remove backdrop colour ${i + 1}`}
            onClick={() => edit((t) => withAtmosphere(t, { colors: t.atmosphere.colors.filter((_, j) => j !== i) }))}
            className="absolute -top-2 -right-2 grid size-4 place-items-center rounded-full border border-line bg-popover text-muted-foreground opacity-0 group-focus-within/colour:opacity-100 group-hover/colour:opacity-100 after:absolute after:-inset-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:opacity-100"
          >
            <X className="size-2.5" />
          </button>
        </span>
      ))}
      {colors.length === 0 && <span className="text-xs text-muted-foreground">from the accent</span>}
      {colors.length < 3 && (
        <button
          type="button"
          aria-label="Add a backdrop colour"
          onClick={() =>
            edit((t) =>
              withAtmosphere(t, {
                colors: [...t.atmosphere.colors, NEW_COLOURS[t.atmosphere.colors.length] ?? "#7c5cff"],
              }),
            )
          }
          className="grid size-7 place-items-center rounded-(--field-radius) border border-dashed border-line-strong text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Plus className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function Finishes() {
  const { theme, edit } = useStudioContext();
  const { targets } = theme.atmosphere;
  const put = (t: Theme, id: TargetId, texture: TextureId, amount: number) =>
    withAtmosphere(t, {
      targets: { ...t.atmosphere.targets, [id]: texture === "none" ? NO_FINISH : { texture, amount } },
    });
  return TARGETS.map(({ id, name, description }) => {
    const { texture, amount } = targets[id];
    return (
      <div key={id} className="space-y-2" title={description}>
        <Label className="leading-normal font-normal grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-3 text-[13px]">
          {name}
          <NativeSelect
            size="sm"
            className="w-full"
            value={texture}
            onChange={(e) => {
              const next = e.target.value as TextureId;
              edit((t) => put(t, id, next, texture === "none" ? 0.5 : amount));
            }}
          >
            {TEXTURES.map((x) => (
              <NativeSelectOption key={x.id} value={x.id}>
                {x.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>
        {texture !== "none" && (
          <SliderRow
            label={`${name} amount`}
            value={amount}
            min={0.05}
            max={1}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            update={(t, v) => put(t, id, texture, v)}
          />
        )}
      </div>
    );
  });
}

export function SurfacePanel() {
  const { theme, edit } = useStudioContext();
  const { material, atmosphere, texture } = theme;
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const dark = theme.mode === "dark" || (theme.mode === "system" && systemDark);
  const effect = isRenderEffect(theme.effect) ? "auto" : theme.effect;
  const def = materialDef(resolveMaterial(material));
  const plain = atmosphere.backdrop === "style" || atmosphere.backdrop === "plain";
  const coloured = !plain && atmosphere.backdrop !== "grid";
  const finished = TARGETS.filter((t) => atmosphere.targets[t.id].texture !== "none").length;
  const percent = (v: number) => (v ? `${Math.round(v * 100)}%` : "off");
  return (
    <>
      <Section title="Render">
        <RenderPick theme={theme} dark={dark} onPick={(render) => edit((t) => withRender(t, render))} />
        {texture === 0 && renderChoice(theme) !== "auto" && renderChoice(theme) !== "plain" && (
          <Hint action="Turn up" onAction={() => edit((t) => ({ ...t, texture: 1 }))}>
            The strength is at zero: nothing of it shows.
          </Hint>
        )}
        <SliderRow
          label="Strength"
          value={texture}
          min={TEXTURE_RANGE.min}
          max={TEXTURE_RANGE.max}
          step={TEXTURE_RANGE.step}
          format={(v) => (v ? `${v.toFixed(2)}×` : "off")}
          update={(t, v) => ({ ...t, texture: v })}
        />
      </Section>

      <Section
        title="Material"
        action={
          Object.keys(material.params).length > 0 && (
            <ResetAction onClick={() => edit((t) => ({ ...t, material: { ...t.material, params: {} } }))} />
          )
        }
      >
        <div className="grid grid-cols-4 gap-x-2 gap-y-3">
          {MATERIAL_IDS.map((id) => {
            const m = id === "auto" ? null : materialDef(id);
            return (
              <Pick
                key={id}
                label={m?.name ?? "Style"}
                title={m?.description}
                selected={material.id === id}
                onSelect={() => edit((t) => ({ ...t, material: { ...t.material, id, params: {} } }))}
              >
                <Stamp theme={materialTheme(theme, id)} className="h-14" />
              </Pick>
            );
          })}
        </div>
        {def.backdrop && plain && (
          <Hint action="Add orbs" onAction={() => edit((t) => withAtmosphere(t, { backdrop: "orbs" }))}>
            {def.name} shows what is behind it, and the page is plain.
          </Hint>
        )}
        {def.params.map((p) =>
          "options" in p ? (
            <SegmentedControl<string>
              key={p.key}
              label={p.name}
              stretch
              size="sm"
              value={String(material.params[p.key] ?? p.default)}
              onValueChange={(v) => edit((t) => withParam(t, p.key, v))}
              options={p.options.map((o) => ({ value: o, label: o.charAt(0).toUpperCase() + o.slice(1) }))}
            />
          ) : (
            <SliderRow
              key={p.key}
              label={p.name}
              value={Number(material.params[p.key] ?? p.default)}
              min={p.min}
              max={p.max}
              step={p.step}
              update={(t, v) => withParam(t, p.key, v)}
            />
          ),
        )}
      </Section>

      <Section title="Backdrop">
        <div className="grid grid-cols-4 gap-x-2 gap-y-3">
          {BACKDROPS.map((b) => (
            <Pick
              key={b.id}
              label={b.name}
              title={b.description}
              selected={atmosphere.backdrop === b.id}
              onSelect={() => edit((t) => withAtmosphere(t, { backdrop: b.id as BackdropId }))}
            >
              <ThemeFrame
                theme={withAtmosphere(plainTheme(theme), { backdrop: b.id, colors: atmosphere.colors })}
                className="h-10"
              />
            </Pick>
          ))}
        </div>
        {coloured && <BackdropColours />}
      </Section>

      <Folds>
        <Fold title="Texture of each part" summary={finished ? `${finished} on` : "plain"}>
          <Finishes />
        </Fold>
        <Fold title="Light">
          <SliderRow
            label="Dark edges"
            value={atmosphere.vignette}
            min={0}
            max={1}
            step={0.05}
            format={percent}
            update={(t, vignette) => withAtmosphere(t, { vignette })}
          />
          <SliderRow
            label="Glow under the pointer"
            value={atmosphere.glow}
            min={0}
            max={1}
            step={0.05}
            format={percent}
            update={(t, glow) => withAtmosphere(t, { glow })}
          />
        </Fold>
        <Fold title="How menus appear" summary={REVEALS.find((r) => r.id === material.reveal)?.name}>
          <Label className="leading-normal font-normal grid grid-cols-[minmax(0,1fr)_11rem] items-center gap-3 text-[13px]">
            Reveal
            <NativeSelect
              size="sm"
              className="w-full"
              value={material.reveal}
              onChange={(e) => {
                const reveal = e.target.value as Theme["material"]["reveal"];
                edit((t) => ({ ...t, material: { ...t.material, reveal } }));
              }}
            >
              <NativeSelectOption value="auto">The material's own</NativeSelectOption>
              {REVEALS.map((r) => (
                <NativeSelectOption key={r.id} value={r.id}>
                  {r.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
        </Fold>
        <Fold title="Light on edges and images" summary={effect === "auto" ? undefined : effectName(effect)}>
          <Label className="leading-normal font-normal grid grid-cols-[minmax(0,1fr)_11rem] items-center gap-3 text-[13px]">
            Effect
            <NativeSelect
              size="sm"
              className="w-full"
              value={effect}
              onChange={(e) => {
                const next = e.target.value as ThemeEffect;
                edit((t) => withEffect(t, next));
              }}
            >
              {EFFECTS.map((id) => (
                <NativeSelectOption key={id} value={id}>
                  {id === "auto" ? "None" : effectName(id)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
        </Fold>
      </Folds>
    </>
  );
}
