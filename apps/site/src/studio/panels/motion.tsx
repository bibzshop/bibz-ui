/** How the parts answer a hand, then how things arrive: pick one, feel it here, then change its numbers. */

import { useEffect, useRef } from "react";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Label } from "@/registry/base/ui/label";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import {
  ANIMATIONS,
  type AnimationSpec,
  type Easing,
  type Pose,
  parseAnimation,
  type Wipe,
} from "@/registry/core/lib/engine";
import { ChevronDown, Play } from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { useReducedMotion } from "../../hooks";
import { NervesPick } from "../axes";
import { replayFrames } from "../live";
import { modelFromSpec, useStyleMotion } from "../motion-model";
import { EasingCurve, MotionThumb } from "../motion-parts";
import { useStudioContext } from "../state";
import { withNerves } from "../theme-ops";
import { Fold, Folds, Hint, Pick, ResetAction, Section, SectionAction, SliderRow } from "../ui";

const MODELS = ANIMATIONS.map((a) => ({ id: a.id, model: modelFromSpec(a) }));

const specOf = (theme: Theme): AnimationSpec =>
  (theme.animation === "auto" ? null : parseAnimation(theme.animation)) ?? ANIMATIONS[0];

type Loose<T> = { -readonly [K in keyof T]?: T[K] };

/** The theme with its motion changed by hand: the preset becomes a copy that keeps its name. */
const tuned = (theme: Theme, patch: Loose<AnimationSpec>): Theme => ({
  ...theme,
  animation: { ...specOf(theme), id: "custom", ...patch },
});

const ms = (v: number) => `${v} ms`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const deg = (v: number) => `${v}°`;
const px = (v: number) => `${v}px`;

const POSE: readonly {
  key: keyof Pose;
  label: string;
  rest: number;
  min: number;
  max: number;
  step?: number;
  format: (v: number) => string;
}[] = [
  { key: "distance", label: "Travel", rest: 0, min: -60, max: 60, format: px },
  { key: "scale", label: "Size at start", rest: 1, min: 0.5, max: 1.5, step: 0.01, format: pct },
  { key: "opacity", label: "Opacity at start", rest: 0, min: 0, max: 1, step: 0.05, format: pct },
  { key: "rotate", label: "Turn", rest: 0, min: -30, max: 30, format: deg },
  { key: "rotateX", label: "Fold", rest: 0, min: -90, max: 90, format: deg },
  { key: "skew", label: "Slant", rest: 0, min: -30, max: 30, format: deg },
  { key: "blur", label: "Blur", rest: 0, min: 0, max: 24, format: px },
];

function PoseFields({ part }: { part: "enter" | "overlay" }) {
  const { theme } = useStudioContext();
  const pose = specOf(theme)[part];
  return POSE.map((f) => (
    <SliderRow
      key={f.key}
      label={f.label}
      value={pose[f.key] ?? f.rest}
      min={f.min}
      max={f.max}
      step={f.step}
      format={f.format}
      update={(t, v) => tuned(t, { [part]: { ...specOf(t)[part], [f.key]: v } })}
    />
  ));
}

const EASINGS: Record<Easing["type"], Easing> = {
  bezier: { type: "bezier", value: [0.16, 1, 0.3, 1] },
  spring: { type: "spring", bounce: 0.3 },
  steps: { type: "steps", count: 6 },
};

function EasingFields() {
  const { theme, edit } = useStudioContext();
  const spec = specOf(theme);
  const { easing } = spec;
  return (
    <>
      <EasingCurve model={modelFromSpec(spec)} />
      <SegmentedControl<Easing["type"]>
        label="Easing"
        stretch
        size="sm"
        value={easing.type}
        onValueChange={(type) => edit((t) => tuned(t, { easing: EASINGS[type] }))}
        options={[
          { value: "bezier", label: "Curve" },
          { value: "spring", label: "Spring" },
          { value: "steps", label: "Steps" },
        ]}
      />
      {easing.type === "spring" && (
        <SliderRow
          label="Bounce"
          value={easing.bounce}
          min={0}
          max={0.9}
          step={0.01}
          format={pct}
          update={(t, bounce) => tuned(t, { easing: { type: "spring", bounce } })}
        />
      )}
      {easing.type === "steps" && (
        <SliderRow
          label="Frames"
          value={easing.count}
          min={1}
          max={24}
          update={(t, count) => tuned(t, { easing: { type: "steps", count } })}
        />
      )}
      {easing.type === "bezier" && (
        <div className="grid grid-cols-2 gap-4">
          {(["Start x", "Start y", "End x", "End y"] as const).map((label, i) => (
            <SliderRow
              key={label}
              label={label}
              value={easing.value[i] ?? 0}
              min={i % 2 ? -0.5 : 0}
              max={i % 2 ? 2 : 1}
              step={0.01}
              format={(v) => v.toFixed(2)}
              update={(t, v) => {
                const now = specOf(t).easing;
                const value = [...(now.type === "bezier" ? now.value : easing.value)] as [
                  number,
                  number,
                  number,
                  number,
                ];
                value[i] = v;
                return tuned(t, { easing: { type: "bezier", value } });
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}

export function MotionPanel() {
  const { theme, edit } = useStudioContext();
  const own = useStyleMotion(theme.skin, true);
  const still = useReducedMotion();
  const choice = theme.animation;
  const spec = specOf(theme);
  const isTuned = typeof choice === "object";
  const origin = isTuned ? ANIMATIONS.find((a) => a.name === choice.name) : undefined;

  // The stage plays every new motion by itself.
  const played = useRef(choice);
  useEffect(() => {
    if (played.current === choice) return;
    played.current = choice;
    replayFrames();
  }, [choice]);

  const pick = (animation: Theme["animation"]) => edit((t) => ({ ...t, animation }));
  return (
    <>
      {still && theme.motion === "reduced" && (
        <Hint action="Turn on" onAction={() => edit((t) => ({ ...t, motion: "full" }))}>
          Motion is off in this theme.
        </Hint>
      )}
      <Section title="Behaviour">
        <NervesPick theme={theme} onPick={(nerves) => edit((t) => withNerves(t, nerves))} />
      </Section>

      <Section title="Feel it">
        <div className="flex gap-2">
          <Button type="button" className="flex-1">
            Press me
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" className="flex-1">
                Open me <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Rename</DropdownMenuItem>
              <DropdownMenuItem>Share</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Section>

      <Section
        title="How things arrive"
        action={
          <SectionAction onClick={replayFrames}>
            <Play /> Play
          </SectionAction>
        }
      >
        <div className="grid grid-cols-3 gap-x-2.5 gap-y-3">
          {own && (
            <Pick label="Style's own" selected={choice === "auto"} onSelect={() => pick("auto")}>
              <MotionThumb model={own} />
            </Pick>
          )}
          {MODELS.map(({ id, model }) => (
            <Pick
              key={id}
              label={model.name}
              title={model.spec?.description}
              selected={choice === id || origin?.id === id}
              onSelect={() => pick(id as Theme["animation"])}
            >
              <MotionThumb model={model} />
            </Pick>
          ))}
        </div>
      </Section>

      <Section
        title="Pace"
        action={
          isTuned && (
            <ResetAction onClick={() => pick((origin?.id ?? "auto") as Theme["animation"])}>
              {origin ? `Back to ${origin.name}` : "Reset"}
            </ResetAction>
          )
        }
      >
        <SliderRow
          label="Duration"
          value={choice === "auto" ? (own?.durations.base ?? spec.duration) : spec.duration}
          min={0}
          max={1000}
          step={10}
          format={ms}
          update={(t, duration) => tuned(t, { duration })}
        />
        <SliderRow
          label="Cascade"
          value={choice === "auto" ? (own?.stagger ?? spec.stagger) : spec.stagger}
          min={0}
          max={200}
          step={5}
          format={ms}
          update={(t, stagger) => tuned(t, { stagger })}
        />
      </Section>

      <Folds>
        <Fold title="Easing" summary={spec.easing.type === "bezier" ? "curve" : spec.easing.type}>
          <EasingFields />
        </Fold>
        <Fold title="Content arriving">
          <PoseFields part="enter" />
        </Fold>
        <Fold title="Menus and dialogs opening">
          <PoseFields part="overlay" />
        </Fold>
        <Fold title="Press and hover">
          <SliderRow
            label="Size when pressed"
            value={spec.press?.scale ?? 0.97}
            min={0.8}
            max={1.05}
            step={0.01}
            format={pct}
            update={(t, scale) => tuned(t, { press: { ...specOf(t).press, scale } })}
          />
          <SliderRow
            label="Sink when pressed"
            value={spec.press?.y ?? 0}
            min={0}
            max={6}
            step={0.5}
            format={px}
            update={(t, y) => tuned(t, { press: { ...specOf(t).press, y } })}
          />
          <SliderRow
            label="Rise on hover"
            value={spec.lift ?? 2}
            min={0}
            max={12}
            step={0.5}
            format={px}
            update={(t, lift) => tuned(t, { lift })}
          />
        </Fold>
        <Fold title="Reveal and glitch" summary={spec.wipe && spec.wipe !== "none" ? spec.wipe : undefined}>
          <SegmentedControl<Wipe>
            label="Reveal"
            stretch
            size="sm"
            value={spec.wipe ?? "none"}
            onValueChange={(wipe) => edit((t) => tuned(t, { wipe }))}
            options={[
              { value: "none", label: "None" },
              { value: "left", label: "Left" },
              { value: "top", label: "Top" },
              { value: "letterbox", label: "Bars" },
              { value: "iris", label: "Iris" },
            ]}
          />
          <SliderRow
            label="Glitch"
            value={spec.glitch ?? 0}
            min={0}
            max={1}
            step={0.05}
            format={pct}
            update={(t, glitch) => tuned(t, { glitch })}
          />
        </Fold>
      </Folds>
      <Label className="leading-normal font-normal flex min-h-8 items-center justify-between gap-3 text-[13px]">
        No motion at all
        <Switch
          checked={theme.motion === "reduced"}
          onCheckedChange={(on) => edit((t) => ({ ...t, motion: on ? "reduced" : "full" }))}
        />
      </Label>
    </>
  );
}
