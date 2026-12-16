/**
 * The motion layer: every animation preset playing in its card, then the
 * active one taken apart (the five durations, the easing curve, the stagger,
 * what entering content and opening overlays do, press and hover), a stage
 * where it plays on real components at any speed, and an editor for every
 * number of the spec.
 */
import { type CSSProperties, type ReactNode, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { Progress } from "@/registry/base/ui/progress";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  ANIMATIONS,
  type AnimationSpec,
  type Easing,
  type Pose,
  parseAnimation,
  type Wipe,
} from "@/registry/core/lib/engine";
import { Pencil, RotateCcw } from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { describePose, WIPE_WORDS } from "./describe";
import { type MotionModel, modelFromSpec, stageVars, useStyleMotion } from "./motion-model";
import { Field, LayerIntro, type LayerProps, Note, OptionCard, Section, SliderField } from "./ui";

/** Re-mounts `children` on demand, so their entrance plays again. */
function useReplay() {
  const [key, setKey] = useState(0);
  return [key, () => setKey((k) => k + 1)] as const;
}

/** A box that plays `model` on its `.animate-enter` children, whatever the page's own motion is. */
function Stage({
  model,
  speed = 1,
  className,
  children,
}: {
  model: MotionModel;
  speed?: number;
  className?: string;
  children: ReactNode;
}) {
  const { attrs, style } = stageVars(model, speed);
  return (
    <div {...attrs} style={style} className={className}>
      {children}
    </div>
  );
}

/** Three bars arriving one after another; plays on mount and again on hover. */
function MotionThumb({ model }: { model: MotionModel }) {
  const [key, replay] = useReplay();
  return (
    <Stage
      model={model}
      className="h-14 overflow-hidden rounded-[calc(var(--card-radius)-3px)] border border-line/70 bg-surface-sunken p-2"
    >
      <div key={key} className="flex h-full flex-col justify-center gap-1" onMouseEnter={replay}>
        {[0.9, 0.65, 0.8].map((w, i) => (
          <span
            key={w}
            className="animate-enter block h-2 rounded-full bg-primary/80"
            style={{ width: `${w * 100}%`, "--stagger": i } as CSSProperties}
          />
        ))}
      </div>
    </Stage>
  );
}

/* ── the curve, the timings, the stagger ─────────────────────────────────── */

function EasingCurve({ model, speed, playing }: { model: MotionModel; speed: number; playing: boolean }) {
  const ys = model.curve.map(([, y]) => y);
  const lo = Math.min(-0.1, ...ys);
  const hi = Math.max(1.1, ...ys);
  const W = 240;
  const H = 130;
  const pad = 10;
  const x = (t: number) => pad + t * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2);
  const path = model.curve.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const duration = Math.max(model.durations.base / speed, 120);
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-md border border-line bg-surface-sunken" role="img">
        <title>{`Easing curve: ${model.easing.title}`}</title>
        {[0, 1].map((v) => (
          <g key={v}>
            <line
              x1={pad}
              x2={W - pad}
              y1={y(v)}
              y2={y(v)}
              className="stroke-line-strong"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text x={W - pad} y={y(v) - 3} textAnchor="end" className="fill-muted-foreground font-mono text-[8px]">
              {v ? "rest" : "start"}
            </text>
          </g>
        ))}
        <path d={path} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" />
        <text x={pad} y={H - 1} className="fill-muted-foreground font-mono text-[8px]">
          0 ms
        </text>
        <text x={W - pad} y={H - 1} textAnchor="end" className="fill-muted-foreground font-mono text-[8px]">
          {model.durations.base} ms
        </text>
      </svg>
      <div className="space-y-1.5 rounded-md border border-line bg-surface-sunken p-2">
        {[
          { label: "time", ease: "linear" },
          { label: "move", ease: model.easeCss },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-2">
            <span className="w-8 shrink-0 font-mono text-[10px] text-muted-foreground">{row.label}</span>
            <div className="relative h-3 flex-1">
              <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
              <span
                className={cn(
                  "absolute top-0 size-3 rounded-full",
                  row.label === "move" ? "bg-primary" : "bg-muted-foreground/50",
                )}
                style={
                  playing
                    ? {
                        animation: `studio-run ${duration}ms ${row.ease} infinite alternate`,
                      }
                    : { left: "calc(100% - 0.75rem)" }
                }
              />
            </div>
          </div>
        ))}
        <p className="text-[11px] leading-snug text-muted-foreground">
          The grey dot keeps an even pace; the coloured one follows the curve. Where it is ahead, the move is fast.
        </p>
      </div>
    </div>
  );
}

const DURATION_ROWS = [
  ["instant", "Tooltips, a value flipping"],
  ["fast", "Hover, a colour change, a pressed button"],
  ["base", "Content arriving, a menu or popover opening"],
  ["slow", "A message, a section swapping"],
  ["slower", "A whole surface: a sheet, a grid rising"],
] as const;

function Timings({ model }: { model: MotionModel }) {
  const max = model.durations.slower || 1;
  return (
    <div className="space-y-1.5">
      {DURATION_ROWS.map(([key, use]) => (
        <div key={key} className="grid grid-cols-[3.25rem_minmax(0,1fr)_3.25rem] items-center gap-2 text-xs">
          <span className="font-mono text-[11px] text-foreground">{key}</span>
          <div className="space-y-0.5">
            <div className="h-2 rounded-full bg-surface-sunken">
              <div
                className={cn("h-2 rounded-full", key === "base" ? "bg-primary" : "bg-primary/45")}
                style={{ width: `${(model.durations[key] / max) * 100}%` }}
              />
            </div>
            <div className="truncate text-[10px] text-muted-foreground">{use}</div>
          </div>
          <span className="text-right font-mono text-[11px] text-muted-foreground tabular-nums">
            {model.durations[key]} ms
          </span>
        </div>
      ))}
    </div>
  );
}

function StaggerChart({ model }: { model: MotionModel }) {
  const n = 5;
  const total = model.stagger * (n - 1) + model.durations.base || 1;
  return (
    <div className="space-y-1">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-10 shrink-0 font-mono text-[10px] text-muted-foreground">item {i + 1}</span>
          <div className="relative h-2.5 flex-1 rounded-full bg-surface-sunken">
            <div
              className="absolute inset-y-0 rounded-full bg-primary/70"
              style={{
                left: `${((model.stagger * i) / total) * 100}%`,
                width: `${(model.durations.base / total) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
      <p className="pt-1 text-[11px] text-muted-foreground">
        Each item waits {model.stagger} ms after the one before; five items are all in after{" "}
        <span className="font-mono text-foreground">{total} ms</span>.
      </p>
    </div>
  );
}

function PoseCard({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <div className="space-y-1.5 rounded-md border border-line bg-surface-sunken p-2.5">
      <div className="text-xs font-medium text-foreground">{title}</div>
      <ul className="space-y-0.5 text-[11px] leading-snug text-muted-foreground">
        {lines.map((l) => (
          <li key={l} className="flex gap-1.5">
            <span className="text-primary">·</span>
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── the stage ───────────────────────────────────────────────────────────── */

type Scene = "content" | "overlays" | "touch" | "fields";

function LiveStage({ model, reduced }: { model: MotionModel; reduced: boolean }) {
  const [scene, setScene] = useState<Scene>("content");
  const [speed, setSpeed] = useState("1");
  const [key, replay] = useReplay();
  const [invalid, setInvalid] = useState(false);
  const s = Number(speed);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl<Scene>
          label="What to watch"
          size="sm"
          value={scene}
          onValueChange={(v) => {
            setScene(v);
            replay();
          }}
          options={[
            { value: "content", label: "Content" },
            { value: "overlays", label: "Overlays" },
            { value: "touch", label: "Press & hover" },
            { value: "fields", label: "Fields" },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <SegmentedControl<string>
            label="Speed"
            size="sm"
            value={speed}
            onValueChange={(v) => {
              setSpeed(v);
              replay();
            }}
            options={[
              { value: "1", label: "1×" },
              { value: "0.5", label: "½×" },
              { value: "0.2", label: "⅕×" },
            ]}
          />
          <Button type="button" size="xs" variant="outline" onClick={replay}>
            <RotateCcw /> Replay
          </Button>
        </div>
      </div>

      {reduced && <Note>Reduced motion is on: every distance and duration is zero, so things simply appear.</Note>}

      <Stage
        model={model}
        speed={s}
        className="min-h-56 rounded-(--card-radius) border border-line bg-surface-sunken p-3"
      >
        {scene === "content" && (
          <div key={key} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {["Revenue", "Orders", "Visitors", "Refunds", "Churn", "Signups"].map((label, i) => (
              <div
                key={label}
                className="animate-enter rounded-(--card-radius) border border-line bg-card surface-card p-3 shadow-(--card-shadow)"
                style={{ "--stagger": i } as CSSProperties}
              >
                <div className="text-[11px] text-muted-foreground">{label}</div>
                <div className="text-lg font-semibold tabular-nums">{(i + 3) * 1270}</div>
              </div>
            ))}
          </div>
        )}

        {scene === "overlays" && (
          <div key={key} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    Popover
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60">
                  <PopoverTitle>Share link</PopoverTitle>
                  <PopoverDescription>Anyone with the link can view.</PopoverDescription>
                </PopoverContent>
              </Popover>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Menu
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Project</DropdownMenuLabel>
                  <DropdownMenuItem>Rename</DropdownMenuItem>
                  <DropdownMenuItem>Duplicate</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>Archive</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    Dialog
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Publish changes?</DialogTitle>
                    <DialogDescription>The dialog opened with the theme's overlay motion.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button>Publish</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm">
                    Tooltip
                  </Button>
                </TooltipTrigger>
                <TooltipContent>A tooltip</TooltipContent>
              </Tooltip>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Overlays open on the page itself, at real speed, so they also play the material's reveal (Material layer).
              The speed control does not reach them.
            </p>
          </div>
        )}

        {scene === "touch" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-medium">Press and hold</div>
              <div className="flex flex-wrap gap-2">
                <Button className="press">Primary</Button>
                <Button variant="outline" className="press">
                  Secondary
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Shrinks to {Math.round(model.press.scale * 100)}%{model.press.y ? `, sinks ${model.press.y}px` : ""}
                {model.press.rotate ? `, tilts ${model.press.rotate}°` : ""}.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium">Hover the card</div>
              <div className="lift rounded-(--card-radius) border border-line bg-card surface-card p-3 shadow-(--card-shadow)">
                <div className="text-sm font-medium">Quarterly report</div>
                <div className="text-[11px] text-muted-foreground">Rises {model.lift}px on hover</div>
              </div>
            </div>
          </div>
        )}

        {scene === "fields" && (
          <div key={key} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="text-xs font-medium">Focus lands, an error shakes</div>
              <Input placeholder="Click to focus" aria-invalid={invalid || undefined} />
              <Button type="button" size="xs" variant="outline" onClick={() => setInvalid((v) => !v)}>
                {invalid ? "Clear the error" : "Mark as invalid"}
              </Button>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium">A check is drawn, progress grows</div>
              <div className="flex items-center gap-2 text-sm">
                <Checkbox id="studio-remember" />
                <label htmlFor="studio-remember">Remember me</label>
              </div>
              <Progress value={68} />
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground sm:col-span-2">
              Fields follow the page's motion at real speed. With the style's own motion (no preset) they do not
              animate.
            </p>
          </div>
        )}
      </Stage>
    </div>
  );
}

/* ── the editor ──────────────────────────────────────────────────────────── */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function PoseEditor({ label, pose, onChange }: { label: string; pose: Pose; onChange: (p: Pose) => void }) {
  const set = (patch: Partial<Mutable<Pose>>) => onChange({ ...pose, ...patch });
  return (
    <div className="space-y-3 rounded-md border border-line p-3">
      <div className="text-xs font-semibold">{label}</div>
      <SliderField
        label="Opacity at start"
        value={pose.opacity ?? 0}
        min={0}
        max={1}
        step={0.05}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(opacity) => set({ opacity })}
      />
      <SliderField
        label="Travel"
        hint="How far it moves to reach its place."
        value={pose.distance ?? 0}
        min={-60}
        max={60}
        format={(v) => `${v}px`}
        onChange={(distance) => set({ distance })}
      />
      <SliderField
        label="Scale at start"
        value={pose.scale ?? 1}
        min={0.5}
        max={1.5}
        step={0.01}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(scale) => set({ scale })}
      />
      <SliderField
        label="Turn"
        value={pose.rotate ?? 0}
        min={-30}
        max={30}
        format={(v) => `${v}°`}
        onChange={(rotate) => set({ rotate })}
      />
      <SliderField
        label="Fold (top edge)"
        value={pose.rotateX ?? 0}
        min={-90}
        max={90}
        format={(v) => `${v}°`}
        onChange={(rotateX) => set({ rotateX })}
      />
      <SliderField
        label="Slant"
        value={pose.skew ?? 0}
        min={-30}
        max={30}
        format={(v) => `${v}°`}
        onChange={(skew) => set({ skew })}
      />
      <SliderField
        label="Blur at start"
        hint="Dropped on glass, liquid and holo: a blur would break their transparency."
        value={pose.blur ?? 0}
        min={0}
        max={24}
        format={(v) => `${v}px`}
        onChange={(blur) => set({ blur })}
      />
    </div>
  );
}

const EASING_DEFAULTS: Record<Easing["type"], Easing> = {
  bezier: { type: "bezier", value: [0.16, 1, 0.3, 1] },
  spring: { type: "spring", bounce: 0.3 },
  steps: { type: "steps", count: 6 },
};

function MotionEditor({ spec, onChange }: { spec: AnimationSpec; onChange: (s: AnimationSpec) => void }) {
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
    <div className="space-y-4">
      <Field label="Name">
        <Input value={spec.name} onChange={(e) => set({ name: e.target.value })} className="h-8 text-sm" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <SliderField
          label="Duration"
          hint="The base time; the four others derive from it."
          value={spec.duration}
          min={0}
          max={1500}
          step={10}
          format={(v) => `${v} ms`}
          onChange={(duration) => set({ duration })}
        />
        <SliderField
          label="Stagger"
          hint="Gap between siblings arriving."
          value={spec.stagger}
          min={0}
          max={300}
          step={5}
          format={(v) => `${v} ms`}
          onChange={(stagger) => set({ stagger })}
        />
      </div>
      <Field label="Easing">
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
      </Field>
      {bez && (
        <div className="grid grid-cols-2 gap-3">
          {(["x1", "y1", "x2", "y2"] as const).map((name, i) => (
            <SliderField
              key={name}
              label={name}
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
        <SliderField
          label="Bounce"
          hint="0 settles without passing rest; higher overshoots and wobbles."
          value={easing.bounce}
          min={0}
          max={0.9}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(bounce) => set({ easing: { type: "spring", bounce } })}
        />
      )}
      {easing.type === "steps" && (
        <SliderField
          label="Steps"
          value={easing.count}
          min={1}
          max={24}
          onChange={(count) => set({ easing: { type: "steps", count } })}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <PoseEditor label="Content entering" pose={spec.enter} onChange={(enter) => set({ enter })} />
        <PoseEditor label="Overlay opening" pose={spec.overlay} onChange={(overlay) => set({ overlay })} />
      </div>
      <Field label="Wipe" hint={WIPE_WORDS[spec.wipe ?? "none"]}>
        <SegmentedControl<Wipe>
          label="Wipe"
          stretch
          size="sm"
          value={spec.wipe ?? "none"}
          onValueChange={(wipe) => set({ wipe })}
          options={(["none", "left", "top", "letterbox", "iris"] as const).map((w) => ({ value: w, label: w }))}
        />
      </Field>
      <SliderField
        label="Glitch"
        hint="Above 0, arrivals jitter through four sliced frames."
        value={spec.glitch ?? 0}
        min={0}
        max={1}
        step={0.05}
        onChange={(glitch) => set({ glitch })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SliderField
          label="Press: scale"
          value={press.scale ?? 0.97}
          min={0.8}
          max={1.05}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(scale) => set({ press: { ...press, scale } })}
        />
        <SliderField
          label="Press: sink"
          value={press.y ?? 0}
          min={0}
          max={6}
          step={0.5}
          format={(v) => `${v}px`}
          onChange={(y) => set({ press: { ...press, y } })}
        />
        <SliderField
          label="Press: tilt"
          value={press.rotate ?? 0}
          min={-6}
          max={6}
          step={0.5}
          format={(v) => `${v}°`}
          onChange={(rotate) => set({ press: { ...press, rotate } })}
        />
        <SliderField
          label="Hover lift"
          value={spec.lift ?? 2}
          min={0}
          max={12}
          step={0.5}
          format={(v) => `${v}px`}
          onChange={(lift) => set({ lift })}
        />
      </div>
    </div>
  );
}

/* ── the layer ───────────────────────────────────────────────────────────── */

const PRESET_MODELS = ANIMATIONS.map((a) => modelFromSpec(a));

export function MotionLayer({ theme, onChange }: LayerProps) {
  const choice = theme.animation;
  const styleModel = useStyleMotion(theme.skin, true);
  const spec = choice === "auto" ? null : parseAnimation(choice);
  const model = spec ? modelFromSpec(spec) : styleModel;
  const editing = typeof choice === "object";
  const reduced = theme.motion === "reduced";

  const pick = (id: Theme["animation"]) => onChange((t) => ({ ...t, animation: id }));
  const edit = () => {
    const base = spec ?? ANIMATIONS[0];
    onChange((t) => ({ ...t, animation: { ...base, id: "custom", name: `${base.name} (edited)` } }));
  };

  return (
    <div>
      <LayerIntro
        title="Motion"
        lead="How everything moves: content arriving on screen, menus and dialogs opening, a button pressed, a card hovered, and the timing of all of it. Pick a preset to see it play; the panels below take it apart, play it on real components, and let you change every number."
        affects={["entrances", "overlays", "buttons", "cards", "fields", "page transitions"]}
      />

      <Section title="Presets" hint="Each card plays its motion; hover a card to play it again.">
        <div className="grid grid-cols-2 gap-2">
          {styleModel && (
            <OptionCard
              selected={choice === "auto"}
              onSelect={() => pick("auto")}
              title="As styled"
              meta={`${styleModel.durations.base} ms · the style's own`}
              description="The style's own timings; overlays use the components' default fade and zoom."
              preview={<MotionThumb model={styleModel} />}
            />
          )}
          {PRESET_MODELS.map((m) => (
            <OptionCard
              key={m.name}
              selected={typeof choice === "string" && choice === m.spec?.id}
              onSelect={() => pick(m.spec?.id as Theme["animation"])}
              title={m.name}
              meta={`${m.durations.base} ms · ${m.spec?.easing.type === "bezier" ? "curve" : m.spec?.easing.type}`}
              description={m.spec?.description}
              preview={<MotionThumb model={m} />}
            />
          ))}
          {editing && model && (
            <OptionCard
              selected
              onSelect={() => undefined}
              title={model.name}
              meta={`${model.durations.base} ms · edited`}
              description="Your own motion, below."
              preview={<MotionThumb model={model} />}
            />
          )}
        </div>
        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
          <div className="min-w-0">
            <label htmlFor="studio-reduced" className="text-xs font-medium">
              Reduced motion
            </label>
            <p className="text-[11px] text-muted-foreground">
              Wins over any preset: nothing travels, nothing lasts. Visitors who ask their system for less motion get
              this anyway.
            </p>
          </div>
          <Switch
            id="studio-reduced"
            checked={reduced}
            onCheckedChange={(on) => onChange((t) => ({ ...t, motion: on ? "reduced" : "full" }))}
          />
        </div>
      </Section>

      {model && (
        <>
          <Section
            title={`${model.name}, taken apart`}
            hint={
              model.source === "style"
                ? "Read from the style's stylesheet. Edit a copy to change any of it."
                : "Every number below is in the theme's JSON."
            }
            action={
              !editing && (
                <Button type="button" size="xs" variant="outline" onClick={edit}>
                  <Pencil /> Edit a copy
                </Button>
              )
            }
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Easing" value={model.easing.title} hint={model.easing.body}>
                <EasingCurve
                  key={`${model.easeCss}${model.durations.base}`}
                  model={model}
                  speed={1}
                  playing={!reduced}
                />
              </Field>
              <div className="min-w-0 space-y-4">
                <Field label="Durations" hint="Every component picks the one that fits its size.">
                  <Timings model={model} />
                </Field>
                <Field label="Stagger" value={`${model.stagger} ms`}>
                  <StaggerChart model={model} />
                </Field>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <PoseCard title="Content entering (lists, cards, messages)" lines={describePose(model.enter, "enter")} />
              <PoseCard
                title="Overlays opening (menus, popovers, dialogs)"
                lines={
                  model.overlay
                    ? describePose(model.overlay, "overlay")
                    : ["fades in and grows from 95%, sliding a little out of its trigger (the components' default)"]
                }
              />
              <PoseCard
                title="Clip and glitch"
                lines={[
                  WIPE_WORDS[model.wipe],
                  model.glitch > 0
                    ? `Glitch at ${Math.round(model.glitch * 100)}%: arrivals jitter through four sliced frames.`
                    : "No glitch.",
                ]}
              />
              <PoseCard
                title="Touch"
                lines={[
                  `A pressed button shrinks to ${Math.round(model.press.scale * 100)}%${model.press.y ? ` and sinks ${model.press.y}px` : ""}${model.press.rotate ? `, tilted ${model.press.rotate}°` : ""}.`,
                  model.lift ? `A hovered card rises ${model.lift}px.` : "A hovered card stays in place.",
                ]}
              />
            </div>
          </Section>

          <Section title="Watch it" hint="The motion on real components. Slow it down to see each step.">
            <LiveStage model={model} reduced={reduced} />
          </Section>
        </>
      )}

      <Section
        title="Edit"
        hint={
          editing
            ? "Every change applies at once. Pick a preset above to go back."
            : "Start from the active motion (or Calm, for the style's own) and change any number."
        }
      >
        {editing && spec ? (
          <MotionEditor spec={spec} onChange={(s) => onChange((t) => ({ ...t, animation: s }))} />
        ) : (
          <Button type="button" variant="outline" onClick={edit}>
            <Pencil /> Edit a copy of {spec?.name ?? "Calm"}
          </Button>
        )}
      </Section>
    </div>
  );
}
