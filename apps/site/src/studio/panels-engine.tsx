/**
 * The bubble's controls for the engine's three layers: material, motion and
 * atmosphere. Where a setting cannot show (a translucent material over a plain
 * ground, an effect level at zero, reduced motion), the panel says so and
 * offers the way out.
 */
import type { ReactNode } from "react";
import { Button } from "@/registry/base/ui/button";
import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from "@/registry/base/ui/color-picker";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import {
  ANIMATIONS,
  type AnimationSpec,
  BACKDROPS,
  DEFAULT_ATMOSPHERE,
  type Easing,
  type Finish,
  MATERIALS,
  materialDef,
  NO_FINISH,
  type Pose,
  parseAnimation,
  REVEALS,
  resolveMaterial,
  resolveReveal,
  TARGETS,
  type TargetId,
  TEXTURES,
  type TextureId,
  type Wipe,
} from "@/registry/core/lib/engine";
import { ChevronDown, Pencil, Play, Plus, RotateCcw, X } from "@/registry/core/lib/icons";
import { resolveThemeEffect, TEXTURE_RANGE, type Theme, type ThemeEffect } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { STUDIO_EFFECT_STYLES } from "../theme-builder/theme-utils";
import { effectName, WIPE_WORDS } from "./describe";
import { modelFromSpec, useStyleMotion } from "./motion-model";
import { MotionThumb } from "./motion-parts";
import { announce } from "./state";
import { Control, Group, GroupAction, Note, type PanelProps, SliderRow, ThemeTile, Tile, TileSample } from "./ui";

/* ── material ────────────────────────────────────────────────────────────── */

const PARAM_WORDS: Record<string, string> = {
  frost: "How much the pane blurs what is behind it. Look at the shapes behind the cards.",
  fill: "How opaque the pane is: low lets the ground through, high makes it solid.",
  variant: "Where the glass bends light: organic has a soft, wide edge, crystal a thin sharp one, mercury is chrome.",
  liquidity: "How strongly the edges bend the light behind them. It shows on overlays: open the menu.",
  chroma: "Rainbow split at the edges, like a prism. It shows on overlays: open the menu.",
  cell: "The size of one pixel: the frame's thickness, the corner steps, the shadow, and the cells of the pixel reveal.",
  steps:
    "How round the corners are, in pixel steps: 0 is square, 4 is a big staircase. Buttons and fields take one notch.",
  depth: "How far the hard shadow drops, in pixels. Pressed buttons fall onto it.",
  misregister: "How far the colour plate behind each shape is off register. The text never moves.",
  grain: "The tooth of the stock, very fine: a texture you feel more than see.",
  puff: "How inflated the volumes look: the inner light, the inner shade and the soft drop shadow.",
};

/** The backdrop a material is shown over in its tile: translucent ones need something to show through. */
const tileTheme = (theme: Theme, id: Theme["material"]["id"]): Theme => {
  const def = materialDef(id === "auto" ? resolveMaterial({ ...theme.material, id }) : id);
  return {
    ...theme,
    material: { id, params: theme.material.id === id ? theme.material.params : {}, reveal: "auto" },
    atmosphere: def.backdrop ? { ...theme.atmosphere, backdrop: "orbs" } : theme.atmosphere,
  };
};

const revealOf = (id: string) => REVEALS.find((r) => r.id === id);

function EffectLevelNote({ onChange }: Pick<PanelProps, "onChange">) {
  return (
    <Note
      action={
        <Button type="button" size="xs" variant="outline" onClick={() => onChange((t) => ({ ...t, texture: 1 }))}>
          Set to 1×
        </Button>
      }
    >
      The effect level is at 0: decoration, shaders and effects are silenced, so these settings show nothing.
    </Note>
  );
}

export function MaterialPanel({ theme, onChange }: PanelProps) {
  const { id, params, reveal } = theme.material;
  const def = materialDef(resolveMaterial(theme.material));
  const activeReveal = resolveReveal(theme.material);
  const setMaterial = (patch: Partial<Theme["material"]>) =>
    onChange((t) => ({ ...t, material: { ...t.material, ...patch } }));
  const setParam = (key: string, value: number | string) => setMaterial({ params: { ...params, [key]: value } });
  const plainGround = ["style", "plain"].includes(theme.atmosphere.backdrop);

  return (
    <>
      <Group title="Material">
        <div className="grid grid-cols-3 gap-1.5">
          {(["auto", ...MATERIALS.map((m) => m.id)] as Theme["material"]["id"][]).map((mid) => {
            const m = mid === "auto" ? null : materialDef(mid);
            return (
              <Tile
                key={mid}
                k="material.id"
                label={m?.name ?? "As styled"}
                hint={
                  m
                    ? `${m.description} Reaches cards, menus, dialogs, rails and pressed buttons.`
                    : "Whatever the style is made of: solid for most styles."
                }
                selected={id === mid}
                onSelect={() => setMaterial({ id: mid, params: {} })}
                title={m?.name ?? "As styled"}
                preview={
                  <ThemeTile theme={tileTheme(theme, mid)} className="h-11 rounded-sm">
                    <TileSample />
                  </ThemeTile>
                }
              />
            );
          })}
        </div>
        {def.backdrop && plainGround && (
          <Note
            action={
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onChange((t) => ({ ...t, atmosphere: { ...t.atmosphere, backdrop: "orbs" } }))}
              >
                Add Orbs
              </Button>
            }
          >
            {def.name} shows what is behind it, and your page ground is plain: on a real page it will look almost solid.
            The stage puts a test card behind it; give your theme a backdrop to keep the effect.
          </Note>
        )}
        {theme.texture === 0 && def.id !== "solid" && <EffectLevelNote onChange={onChange} />}
      </Group>

      {def.params.length > 0 && (
        <Group
          title={`${def.name} settings`}
          action={
            Object.keys(params).length > 0 && (
              <GroupAction onClick={() => setMaterial({ params: {} })}>
                <RotateCcw /> Defaults
              </GroupAction>
            )
          }
        >
          {def.params.map((p) =>
            "options" in p ? (
              <Control
                key={p.key}
                k={`material.${p.key}`}
                label={p.name}
                hint={PARAM_WORDS[p.key]}
                className="space-y-1.5"
              >
                <div className="text-xs font-medium">{p.name}</div>
                <SegmentedControl<string>
                  label={p.name}
                  stretch
                  size="sm"
                  value={String(params[p.key] ?? p.default)}
                  onValueChange={(v) => setParam(p.key, v)}
                  options={p.options.map((o) => ({ value: o, label: o }))}
                />
              </Control>
            ) : (
              <SliderRow
                key={p.key}
                k={`material.${p.key}`}
                label={p.name}
                hint={PARAM_WORDS[p.key]}
                value={Number(params[p.key] ?? p.default)}
                min={p.min}
                max={p.max}
                step={p.step}
                onChange={(v) => setParam(p.key, v)}
              />
            ),
          )}
        </Group>
      )}

      <Group
        title="Reveal"
        action={
          <GroupAction onClick={() => announce("reveal")} disabled={activeReveal === "none"}>
            <Play /> Play
          </GroupAction>
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          <Tile
            k="reveal"
            label="Material's own reveal"
            hint={`${def.name} uses ${revealOf(def.reveal)?.name.toLowerCase() ?? def.reveal}. A reveal is how a menu, popover or dialog appears out of the button that opened it.`}
            selected={reveal === "auto"}
            onSelect={() => setMaterial({ reveal: "auto" })}
            title="Material's own"
            meta={revealOf(def.reveal)?.name}
          />
          {REVEALS.map((r) => (
            <Tile
              key={r.id}
              k="reveal"
              label={`Reveal: ${r.name}`}
              hint={`${r.description} The stage opens a menu each time you pick one.`}
              selected={reveal === r.id}
              onSelect={() => setMaterial({ reveal: r.id })}
              title={r.name}
            />
          ))}
        </div>
      </Group>
    </>
  );
}

/* ── motion ──────────────────────────────────────────────────────────────── */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function Fold({
  title,
  summary,
  open,
  children,
}: {
  title: string;
  summary?: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open} className="group/fold border-b border-line last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium hover:bg-accent/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10.5px] font-normal text-muted-foreground">
          <span className="truncate">{summary}</span>
          <ChevronDown className="size-3.5 shrink-0 transition-transform group-open/fold:rotate-180" />
        </span>
      </summary>
      <div className="space-y-3 px-3.5 pt-1 pb-3.5">{children}</div>
    </details>
  );
}

function PoseSliders({
  k,
  what,
  pose,
  onChange,
}: {
  k: string;
  what: string;
  pose: Pose;
  onChange: (p: Pose) => void;
}) {
  const set = (patch: Partial<Mutable<Pose>>) => onChange({ ...pose, ...patch });
  return (
    <>
      <SliderRow
        k={k}
        label="Opacity at start"
        hint={`How visible ${what} is when it starts: 0% fades in from nothing.`}
        value={pose.opacity ?? 0}
        min={0}
        max={1}
        step={0.05}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(opacity) => set({ opacity })}
      />
      <SliderRow
        k={k}
        label="Travel"
        hint={`How far ${what} moves to reach its place. Negative comes from the other side.`}
        value={pose.distance ?? 0}
        min={-60}
        max={60}
        format={(v) => `${v}px`}
        onChange={(distance) => set({ distance })}
      />
      <SliderRow
        k={k}
        label="Scale at start"
        hint={`The size ${what} starts at: under 100% it grows in, over it shrinks down.`}
        value={pose.scale ?? 1}
        min={0.5}
        max={1.5}
        step={0.01}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(scale) => set({ scale })}
      />
      <SliderRow
        k={k}
        label="Turn"
        hint="Starts rotated and turns back to straight."
        value={pose.rotate ?? 0}
        min={-30}
        max={30}
        format={(v) => `${v}°`}
        onChange={(rotate) => set({ rotate })}
      />
      <SliderRow
        k={k}
        label="Fold"
        hint="Starts tilted on its top edge and folds down flat, like a card being laid."
        value={pose.rotateX ?? 0}
        min={-90}
        max={90}
        format={(v) => `${v}°`}
        onChange={(rotateX) => set({ rotateX })}
      />
      <SliderRow
        k={k}
        label="Slant"
        hint="Starts skewed and straightens."
        value={pose.skew ?? 0}
        min={-30}
        max={30}
        format={(v) => `${v}°`}
        onChange={(skew) => set({ skew })}
      />
      <SliderRow
        k={k}
        label="Blur at start"
        hint="Comes into focus as it arrives. Dropped on glass and liquid: a blur would break their transparency."
        value={pose.blur ?? 0}
        min={0}
        max={24}
        format={(v) => `${v}px`}
        onChange={(blur) => set({ blur })}
      />
    </>
  );
}

const EASING_DEFAULTS: Record<Easing["type"], Easing> = {
  bezier: { type: "bezier", value: [0.16, 1, 0.3, 1] },
  spring: { type: "spring", bounce: 0.3 },
  steps: { type: "steps", count: 6 },
};

const EASING_WORDS: Record<Easing["type"], string> = {
  bezier: "A curve: how the speed is spread over the duration.",
  spring: "A physical spring: it can pass its place and settle back.",
  steps: "No in-between: it jumps in a few frames, like stop-motion.",
};

function MotionTuner({ spec, onChange }: { spec: AnimationSpec; onChange: (s: AnimationSpec) => void }) {
  const set = (patch: Partial<Mutable<AnimationSpec>>) => onChange({ ...spec, ...patch });
  const easing = spec.easing;
  const bez = easing.type === "bezier" ? easing.value : null;
  const setBez = (i: number, v: number) => {
    if (!bez) return;
    const value = [...bez] as [number, number, number, number];
    value[i] = v;
    set({ easing: { type: "bezier", value } });
  };
  const press = spec.press ?? {};
  return (
    <div className="border-t border-line">
      <Fold title="Timing" summary={`${spec.duration} ms · stagger ${spec.stagger}`} open>
        <SliderRow
          k="motion.duration"
          label="Duration"
          hint="The base time of an arrival. The four other durations (instant to slower) derive from it."
          value={spec.duration}
          min={0}
          max={1500}
          step={10}
          format={(v) => `${v} ms`}
          onChange={(duration) => set({ duration })}
        />
        <SliderRow
          k="motion.stagger"
          label="Stagger"
          hint="The wait between two siblings arriving: 0 brings a list in at once, more makes it cascade."
          value={spec.stagger}
          min={0}
          max={300}
          step={5}
          format={(v) => `${v} ms`}
          onChange={(stagger) => set({ stagger })}
        />
      </Fold>

      <Fold title="Easing" summary={easing.type === "bezier" ? "curve" : easing.type}>
        <Control k="motion.easing" label="Easing" hint={EASING_WORDS[easing.type]}>
          <SegmentedControl<Easing["type"]>
            label="Easing type"
            stretch
            size="sm"
            value={easing.type}
            onValueChange={(t) => set({ easing: EASING_DEFAULTS[t] })}
            options={[
              { value: "bezier", label: "Curve" },
              { value: "spring", label: "Spring" },
              { value: "steps", label: "Steps" },
            ]}
          />
        </Control>
        {bez && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-3">
            {(["x1", "y1", "x2", "y2"] as const).map((name, i) => (
              <SliderRow
                key={name}
                k="motion.easing"
                label={name}
                hint="A handle of the curve: watch the curve on the stage bend as you move it. y above 1 overshoots."
                value={bez[i] ?? 0}
                min={name.startsWith("x") ? 0 : -0.5}
                max={name.startsWith("x") ? 1 : 2}
                step={0.01}
                onChange={(v) => setBez(i, v)}
              />
            ))}
          </div>
        )}
        {easing.type === "spring" && (
          <SliderRow
            k="motion.easing"
            label="Bounce"
            hint="0 settles without passing its place; higher overshoots and wobbles."
            value={easing.bounce}
            min={0}
            max={0.9}
            step={0.01}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(bounce) => set({ easing: { type: "spring", bounce } })}
          />
        )}
        {easing.type === "steps" && (
          <SliderRow
            k="motion.easing"
            label="Steps"
            hint="How many frames the move is cut into."
            value={easing.count}
            min={1}
            max={24}
            onChange={(count) => set({ easing: { type: "steps", count } })}
          />
        )}
      </Fold>

      <Fold title="Content entering" summary="lists, cards, messages">
        <PoseSliders k="motion.enter" what="arriving content" pose={spec.enter} onChange={(enter) => set({ enter })} />
      </Fold>

      <Fold title="Overlays opening" summary="menus, popovers, dialogs">
        <PoseSliders
          k="motion.overlay"
          what="an overlay"
          pose={spec.overlay}
          onChange={(overlay) => set({ overlay })}
        />
      </Fold>

      <Fold title="Clip & glitch" summary={`${spec.wipe ?? "none"}${spec.glitch ? " · glitch" : ""}`}>
        <Control k="motion.wipe" label="Wipe" hint={WIPE_WORDS[spec.wipe ?? "none"]} className="space-y-1.5">
          <div className="text-xs font-medium">Wipe</div>
          <SegmentedControl<Wipe>
            label="Wipe"
            stretch
            size="sm"
            value={spec.wipe ?? "none"}
            onValueChange={(wipe) => set({ wipe })}
            options={(["none", "left", "top", "letterbox", "iris"] as const).map((w) => ({
              value: w,
              label: w === "letterbox" ? "bars" : w,
            }))}
          />
        </Control>
        <SliderRow
          k="motion.glitch"
          label="Glitch"
          hint="Above 0, arrivals and overlays come in as a signal locking on: split colours, torn slices, a flicker. Higher tears harder."
          value={spec.glitch ?? 0}
          min={0}
          max={1}
          step={0.05}
          onChange={(glitch) => set({ glitch })}
        />
      </Fold>

      <Fold title="Press & hover" summary={`${Math.round((press.scale ?? 0.97) * 100)}% · lift ${spec.lift ?? 2}px`}>
        <SliderRow
          k="motion.press"
          label="Press: scale"
          hint="How much a button shrinks while it is held down."
          value={press.scale ?? 0.97}
          min={0.8}
          max={1.05}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(scale) => set({ press: { ...press, scale } })}
        />
        <SliderRow
          k="motion.press"
          label="Press: sink"
          hint="How far a held button sinks."
          value={press.y ?? 0}
          min={0}
          max={6}
          step={0.5}
          format={(v) => `${v}px`}
          onChange={(y) => set({ press: { ...press, y } })}
        />
        <SliderRow
          k="motion.press"
          label="Press: tilt"
          hint="A held button leans a little."
          value={press.rotate ?? 0}
          min={-6}
          max={6}
          step={0.5}
          format={(v) => `${v}°`}
          onChange={(rotate) => set({ press: { ...press, rotate } })}
        />
        <SliderRow
          k="motion.lift"
          label="Hover lift"
          hint="How far a hovered card rises."
          value={spec.lift ?? 2}
          min={0}
          max={12}
          step={0.5}
          format={(v) => `${v}px`}
          onChange={(lift) => set({ lift })}
        />
      </Fold>
    </div>
  );
}

const PRESET_MODELS = ANIMATIONS.map((a) => modelFromSpec(a));

const systemReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

export function MotionPanel({ theme, onChange }: PanelProps) {
  const choice = theme.animation;
  const styleModel = useStyleMotion(theme.skin, true);
  const spec = choice === "auto" ? null : parseAnimation(choice);
  const editing = typeof choice === "object";
  const reduced = theme.motion === "reduced";
  const pick = (id: Theme["animation"]) => onChange((t) => ({ ...t, animation: id }));
  const tune = () => {
    const base = spec ?? ANIMATIONS[0];
    onChange((t) => ({ ...t, animation: { ...base, id: "custom", name: `${base.name} (tuned)` } }));
  };

  return (
    <>
      <Group
        title="Preset"
        action={
          <GroupAction onClick={() => announce("animation")}>
            <Play /> Replay
          </GroupAction>
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          {styleModel && (
            <Tile
              k="animation"
              label="As styled"
              hint="The style's own timings; overlays use the components' default fade and zoom."
              selected={choice === "auto"}
              onSelect={() => pick("auto")}
              title="As styled"
              meta={`${styleModel.durations.base} ms`}
              preview={<MotionThumb model={styleModel} />}
            />
          )}
          {PRESET_MODELS.map((m) => (
            <Tile
              key={m.name}
              k="animation"
              hint={`${m.spec?.description} The stage replays each time you pick one.`}
              selected={typeof choice === "string" && choice === m.spec?.id}
              onSelect={() => pick(m.spec?.id as Theme["animation"])}
              title={m.name}
              meta={`${m.durations.base} ms · ${m.spec?.easing.type === "bezier" ? "curve" : m.spec?.easing.type}`}
              preview={<MotionThumb model={m} />}
            />
          ))}
          {editing && spec && (
            <Tile
              k="animation"
              label={spec.name}
              hint="Your own motion: every number is in the folds below."
              selected
              onSelect={() => undefined}
              title={spec.name}
              meta={`${spec.duration} ms · tuned`}
              preview={<MotionThumb model={modelFromSpec(spec)} />}
            />
          )}
        </div>
        <Control
          k="reduced"
          label="Reduced motion"
          hint="Wins over any preset: nothing travels, nothing lasts. Visitors who ask their system for less motion get this anyway."
          className="flex items-center justify-between gap-3"
        >
          <label htmlFor="studio-reduced" className="text-xs font-medium">
            Reduced motion
          </label>
          <Switch
            id="studio-reduced"
            checked={reduced}
            onCheckedChange={(on) => onChange((t) => ({ ...t, motion: on ? "reduced" : "full" }))}
          />
        </Control>
        {reduced && <Note>Reduced motion is on: distances and durations are zero, so nothing below shows.</Note>}
        {!reduced && systemReducedMotion() && (
          <Note>Your system asks for reduced motion: this browser plays every motion as a plain appearance.</Note>
        )}
      </Group>

      {editing && spec ? (
        <>
          <Group title="Tuned motion">
            <Control k="name" label="Motion name" hint="The name the tuned motion carries in the theme's JSON.">
              <Input
                aria-label="Motion name"
                value={spec.name}
                onChange={(e) => onChange((t) => ({ ...t, animation: { ...spec, name: e.target.value } }))}
                className="h-8 text-sm"
              />
            </Control>
          </Group>
          <MotionTuner spec={spec} onChange={(s) => onChange((t) => ({ ...t, animation: s }))} />
        </>
      ) : (
        <Group title="Every number">
          <Control
            k="animation"
            label="Tune"
            hint="Makes an editable copy of the active motion: duration, easing, what entering content and overlays do, press and hover."
          >
            <Button type="button" variant="outline" size="sm" className="w-full" onClick={tune}>
              <Pencil /> Tune {spec?.name ?? "a copy of Calm"}
            </Button>
          </Control>
        </Group>
      )}
    </>
  );
}

/* ── atmosphere ──────────────────────────────────────────────────────────── */

const TARGET_WORDS: Record<TargetId, string> = {
  ground: "Under the cards, around everything. Keep it plain or faint: a textured page reads as noise.",
  blocks: "Its colour is the text's, so it stays under the words.",
  primary: "Drawn in the label's colour, under the label.",
  secondary: "Drawn in the label's colour, under the label and the typed text.",
  data: "The fill itself becomes the texture, in its own colour; lines and labels stay whole.",
  film: "Over the text too: keep it light.",
};

/** One target's finish: a row of textures and an amount. */
function FinishRow({
  id,
  name,
  description,
  finish,
  onChange,
}: {
  id: TargetId;
  name: string;
  description: string;
  finish: Finish;
  onChange: (f: Finish) => void;
}) {
  const on = finish.texture !== "none";
  const texture = TEXTURES.find((t) => t.id === finish.texture);
  return (
    <Control
      k={`finish.${id}`}
      label={name}
      hint={`${description} ${on ? `${texture?.name}: ${texture?.description}` : "Plain."} ${TARGET_WORDS[id]}`}
      className="space-y-1.5"
    >
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{name}</span>
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          {on ? `${texture?.name.toLowerCase()} ${Math.round(finish.amount * 100)}%` : "plain"}
        </span>
      </div>
      <SegmentedControl<TextureId>
        label={`${name}: texture`}
        stretch
        size="sm"
        value={finish.texture}
        onValueChange={(texture) =>
          onChange(texture === "none" ? NO_FINISH : { texture, amount: on ? finish.amount : 0.5 })
        }
        options={TEXTURES.map((t) => ({ value: t.id, label: t.name, title: t.description }))}
      />
      {on && (
        <Slider
          thumbProps={{ "aria-label": `${name}: amount` }}
          value={[finish.amount]}
          min={0.05}
          max={1}
          step={0.05}
          onValueChange={([v]) => v !== undefined && onChange({ ...finish, amount: v })}
        />
      )}
    </Control>
  );
}

const EFFECT_WHERE: Partial<Record<ThemeEffect, string>> = {
  dither: "Dithers images and image reveals, and draws charts in dither mode (they keep it over the Data finish).",
  dot: "Draws charts and meters in dots, and image reveals (they keep it over the Data finish).",
  glass: "Frosts image reveals and media controls.",
  afterglow: "Lights hover and focus edges, and reveals.",
  grainient: "Shows on gradient fills.",
  shimmer: "Sweeps a glint on hover, on borders and surfaces.",
};

const TICKS = [
  { label: "Off", value: 0 },
  { label: "Subtle", value: 0.5 },
  { label: "Designed", value: 1 },
  { label: "Bold", value: 1.6 },
  { label: "Max", value: 2.2 },
];

const withAtmosphere = (theme: Theme, patch: Partial<Theme["atmosphere"]>): Theme => ({
  ...theme,
  atmosphere: { ...theme.atmosphere, ...patch },
});

export function AtmospherePanel({ theme, onChange }: PanelProps) {
  const { backdrop, targets, colors } = theme.atmosphere;
  const set = (patch: Partial<Theme["atmosphere"]>) => onChange((t) => withAtmosphere(t, patch));
  const setFinish = (id: TargetId, finish: Finish) =>
    onChange((t) => withAtmosphere(t, { targets: { ...t.atmosphere.targets, [id]: finish } }));
  const setColor = (i: number, value: string | undefined) => {
    const next = [...colors];
    if (value) next[i] = value;
    else next.splice(i, 1);
    set({ colors: next.filter(Boolean).slice(0, 3) });
  };
  const ownGround = !["style", "plain", "grid"].includes(backdrop);
  const anyFinish = TARGETS.some((t) => targets[t.id].texture !== "none");
  const autoEffect = effectName(resolveThemeEffect({ skin: theme.skin, effect: "auto" }));

  return (
    <>
      <Group title="Backdrop">
        <div className="grid grid-cols-4 gap-1.5">
          {BACKDROPS.map((b) => (
            <Tile
              key={b.id}
              k="backdrop"
              label={`Backdrop: ${b.name}`}
              hint={`${b.description} Painted under everything: it shows wherever the page ground is bare.`}
              selected={backdrop === b.id}
              onSelect={() => set({ backdrop: b.id })}
              title={b.name}
              preview={
                <ThemeTile
                  theme={withAtmosphere(theme, { backdrop: b.id, targets: DEFAULT_ATMOSPHERE.targets })}
                  className="h-9 rounded-sm"
                >
                  <span />
                </ThemeTile>
              }
            />
          ))}
        </div>
        <Control
          k="backdrop.colors"
          label="Backdrop colours"
          hint={
            ownGround
              ? "Up to three colours for the backdrop. Without any, it uses the accent and the chart colours."
              : "This backdrop draws no colour of its own: pick Gradient, Mesh, Aurora, Orbs or Shapes to use them."
          }
          className={cn("flex items-center gap-1.5", !ownGround && "opacity-50")}
        >
          <span className="mr-auto text-xs font-medium">Colours</span>
          {colors.map((value, i) => (
            <span key={i} className="flex items-center">
              <ColorPicker label={`Backdrop colour ${i + 1}`} value={value} onValueChange={(v) => setColor(i, v)}>
                <ColorPickerTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Backdrop colour ${i + 1}`}
                    className="size-6 rounded-l-(--field-radius) border border-line-strong focus-visible:outline-2 focus-visible:outline-ring"
                    style={{ backgroundColor: value }}
                  />
                </ColorPickerTrigger>
                <ColorPickerContent />
              </ColorPicker>
              <button
                type="button"
                aria-label={`Remove colour ${i + 1}`}
                onClick={() => setColor(i, undefined)}
                className="flex h-6 w-4 items-center justify-center rounded-r-(--field-radius) border border-l-0 border-line-strong text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          {colors.length < 3 && (
            <button
              type="button"
              aria-label="Add a backdrop colour"
              onClick={() => setColor(colors.length, ["#7c5cff", "#22d3ee", "#f97316"][colors.length] ?? "#7c5cff")}
              className="flex size-6 items-center justify-center rounded-(--field-radius) border border-dashed border-line-strong text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Plus className="size-3" />
            </button>
          )}
          {colors.length === 0 && <span className="font-mono text-[11px] text-muted-foreground">accent</span>}
        </Control>
      </Group>

      <Group
        title="What each part is made of"
        action={
          anyFinish && (
            <GroupAction onClick={() => set({ targets: DEFAULT_ATMOSPHERE.targets })}>
              <RotateCcw /> All plain
            </GroupAction>
          )
        }
      >
        {theme.texture === 0 && <EffectLevelNote onChange={onChange} />}
        {TARGETS.map((t) => (
          <FinishRow
            key={t.id}
            id={t.id}
            name={t.name}
            description={t.description}
            finish={targets[t.id]}
            onChange={(f) => setFinish(t.id, f)}
          />
        ))}
      </Group>

      <Group title="The screen">
        <SliderRow
          k="vignette"
          label="Vignette"
          hint="Darkens the edges of the screen, over everything, like a lens. 0 is off."
          value={theme.atmosphere.vignette}
          min={0}
          max={1}
          step={0.05}
          format={(v) => (v ? v.toFixed(2) : "off")}
          onChange={(vignette) => set({ vignette })}
        />
        <SliderRow
          k="glow"
          label="Pointer glow"
          hint="A soft light in the accent colour that follows the pointer, on the page ground under the cards. 0 is off."
          value={theme.atmosphere.glow}
          min={0}
          max={1}
          step={0.05}
          format={(v) => (v ? v.toFixed(2) : "off")}
          onChange={(glow) => set({ glow })}
        />
      </Group>

      <Group title="Signature: hover & media">
        <div className="grid grid-cols-2 gap-1.5">
          {STUDIO_EFFECT_STYLES.map((fx) => (
            <Tile
              key={fx.id}
              k="effect"
              label={fx.id === "auto" ? "As styled" : fx.name}
              hint={`${fx.description} ${EFFECT_WHERE[fx.id] ?? "The signature leaves fills to the finishes above: it shows on images, hover edges and reveals."}`}
              selected={theme.effect === fx.id}
              onSelect={() => onChange((t) => ({ ...t, effect: fx.id }))}
              title={fx.id === "auto" ? "As styled" : fx.name}
              meta={fx.id === "auto" ? autoEffect : undefined}
            />
          ))}
        </div>
      </Group>

      <Group title="Effect level">
        <SliderRow
          k="texture"
          label="Level"
          hint="One dial for the loudness of the material's decoration, the finishes and the style's own effects. 0 silences them all."
          value={theme.texture}
          min={TEXTURE_RANGE.min}
          max={TEXTURE_RANGE.max}
          step={TEXTURE_RANGE.step}
          format={(v) => `${v.toFixed(2)}×`}
          onChange={(texture) => onChange((t) => ({ ...t, texture }))}
        />
        <div className="flex flex-wrap gap-1">
          {TICKS.map((tick) => (
            <Button
              key={tick.label}
              type="button"
              size="xs"
              variant={Math.abs(theme.texture - tick.value) < 0.03 ? "soft" : "ghost"}
              onClick={() => onChange((t) => ({ ...t, texture: tick.value }))}
            >
              {tick.label}
            </Button>
          ))}
        </div>
      </Group>
    </>
  );
}
