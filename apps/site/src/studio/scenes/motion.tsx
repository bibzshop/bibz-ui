/**
 * The motion lab: four benches for the four things a motion decides (content
 * arriving, overlays opening, press and hover, timing), each said in words and
 * each with its replay. Any change in the bubble replays the bench it drives;
 * the speed control slows arrivals down to see each step.
 */
import { type CSSProperties, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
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
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { parseAnimation } from "@/registry/core/lib/engine";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { describePose, revealSummary, WIPE_WORDS } from "../describe";
import { modelFromSpec, useStyleMotion } from "../motion-model";
import { EasingCurve, MotionStage, StaggerChart, Timings, useReplay } from "../motion-parts";
import { useAutoplay } from "../state";
import { Spot } from "../ui";
import { Bench, ReplayButton } from "./parts";

const ARRIVALS = ["Revenue", "Orders", "Visitors", "Refunds", "Churn", "Signups"];

const sentence = (parts: readonly string[]) => {
  const text = parts.join(", ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
};

/** Holds a state for a moment: a press or a hover the stage performs by itself. */
function usePulse(ms: number) {
  const [on, setOn] = useState(false);
  const timer = useRef(0);
  const fire = () => {
    window.clearTimeout(timer.current);
    setOn(true);
    timer.current = window.setTimeout(() => setOn(false), ms);
  };
  return [on, fire] as const;
}

/**
 * Opens the menu and closes it after a while. A replay while it is open lets
 * its exit finish first: re-opening mid-exit cuts the exit short and the
 * entrance restarts from a half-gone menu.
 */
function useMenuDemo(exitMs: number, lingerMs: number) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  openRef.current = open;
  const timers = useRef<number[]>([]);
  const play = () => {
    for (const t of timers.current) window.clearTimeout(t);
    const wait = openRef.current ? exitMs + 60 : 140;
    setOpen(false);
    timers.current = [
      window.setTimeout(() => setOpen(true), wait),
      window.setTimeout(() => setOpen(false), wait + lingerMs),
    ];
  };
  return { open, setOpen, play };
}

export function MotionScene({ theme }: { theme: Theme }) {
  const styleModel = useStyleMotion(theme.skin, true);
  const spec = theme.animation === "auto" ? null : parseAnimation(theme.animation);
  const model = spec ? modelFromSpec(spec) : styleModel;
  const reduced = theme.motion === "reduced";
  const [speed, setSpeed] = useState("1");
  const [arrival, replayArrival] = useReplay();
  const menu = useMenuDemo(model?.durations.fast ?? 150, 2600);
  const [pressed, press] = usePulse(520);
  const [lifted, lift] = usePulse(900);

  useAutoplay(
    [
      "animation",
      "motion.duration",
      "motion.stagger",
      "motion.easing",
      "motion.enter",
      "motion.wipe",
      "motion.glitch",
      "reduced",
      "look",
    ],
    replayArrival,
  );
  useAutoplay(["animation", "motion.overlay", "reveal"], menu.play, 700);
  useAutoplay(["motion.press"], press);
  useAutoplay(["motion.lift"], lift);

  if (!model) return null;
  const s = Number(speed);
  const pressStyle: CSSProperties | undefined = pressed
    ? {
        scale: String(model.press.scale),
        transform: `translateY(${model.press.y}px) rotate(${model.press.rotate}deg)`,
      }
    : undefined;

  return (
    <div className="space-y-3">
      <div
        className={cn("flex flex-wrap items-center justify-between gap-3 border border-line bg-background px-4 py-3")}
      >
        <div className="min-w-0">
          <div className="text-base leading-tight font-semibold type-display">{model.name}</div>
          <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
            {model.durations.base} ms · {model.easing.title.toLowerCase()} · stagger {model.stagger} ms
            {reduced ? " · reduced motion on" : ""}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl<string>
            label="Speed of arrivals"
            size="sm"
            value={speed}
            onValueChange={(v) => {
              setSpeed(v);
              replayArrival();
            }}
            options={[
              { value: "1", label: "1×" },
              { value: "0.5", label: "½×" },
              { value: "0.2", label: "⅕×" },
            ]}
          />
          <ReplayButton
            onClick={() => {
              replayArrival();
              menu.play();
              press();
              lift();
            }}
          >
            Replay all
          </ReplayButton>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <Bench
          title="1 · Content arriving"
          lead={`${sentence(describePose(model.enter, "enter"))} ${WIPE_WORDS[model.wipe]}${
            model.glitch > 0 ? ` Glitch at ${Math.round(model.glitch * 100)}%.` : ""
          }`}
          action={<ReplayButton onClick={replayArrival} />}
        >
          <Spot
            on={[
              "animation",
              "motion.duration",
              "motion.stagger",
              "motion.easing",
              "motion.enter",
              "motion.wipe",
              "motion.glitch",
            ]}
            label="Arrivals"
          >
            <MotionStage model={model} speed={s} className="min-h-44">
              <div key={arrival} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ARRIVALS.map((label, i) => (
                  <div
                    key={label}
                    className="animate-enter rounded-(--card-radius) border border-line bg-card surface-card p-3 shadow-(--card-shadow)"
                    style={{ "--stagger": i } as CSSProperties}
                  >
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className="text-xl font-semibold tabular-nums type-display">{(i + 3) * 1270}</div>
                  </div>
                ))}
              </div>
            </MotionStage>
          </Spot>
          {s !== 1 && (
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              Slowed to {speed === "0.5" ? "half" : "a fifth of the"} speed here only.
            </p>
          )}
        </Bench>

        <Bench
          title="2 · Overlays opening"
          lead={
            model.overlay
              ? sentence(describePose(model.overlay, "overlay"))
              : "Fades in and grows from 95%, sliding a little out of its trigger: the components' default."
          }
          action={<ReplayButton onClick={menu.play} />}
        >
          <Spot
            on={["animation", "motion.overlay", "reveal"]}
            label="Overlays"
            className="flex min-h-44 flex-wrap items-start gap-2"
          >
            <DropdownMenu open={menu.open} onOpenChange={menu.setOpen} modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Menu</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuLabel>Project</DropdownMenuLabel>
                <DropdownMenuItem>Rename</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Archive</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Popover</Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-60">
                <PopoverTitle>Share link</PopoverTitle>
                <PopoverDescription>Anyone with the link can view.</PopoverDescription>
              </PopoverContent>
            </Popover>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Dialog</Button>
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
                <Button variant="outline">Tooltip</Button>
              </TooltipTrigger>
              <TooltipContent>A tooltip</TooltipContent>
            </Tooltip>
          </Spot>
          <p className="font-mono text-[11px] text-muted-foreground">
            Real overlays at real speed. They also play the material's reveal ({revealSummary(theme).toLowerCase()}).
          </p>
        </Bench>

        <Bench
          title="3 · Press & hover"
          lead={`A held button shrinks to ${Math.round(model.press.scale * 100)}%${
            model.press.y ? `, sinks ${model.press.y}px` : ""
          }${model.press.rotate ? `, leans ${model.press.rotate}°` : ""}. ${
            model.lift ? `A hovered card rises ${model.lift}px.` : "A hovered card stays in place."
          }`}
          action={
            <ReplayButton
              onClick={() => {
                press();
                lift();
              }}
            />
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Spot on={["animation", "motion.press"]} label="Press" className="flex flex-wrap items-center gap-2">
              <Button className="press transition-[scale,transform] duration-fast" style={pressStyle}>
                Press and hold
              </Button>
              <Button variant="outline" className="press transition-[scale,transform] duration-fast" style={pressStyle}>
                Or me
              </Button>
            </Spot>
            <Spot on={["animation", "motion.lift"]} label="Hover lift">
              <div
                className="lift rounded-(--card-radius) border border-line bg-card surface-card p-3 shadow-(--card-shadow)"
                style={lifted ? { transform: `translateY(-${model.lift}px)` } : undefined}
              >
                <div className="text-sm font-medium">Quarterly report</div>
                <div className="text-xs text-muted-foreground">Hover this card</div>
              </div>
            </Spot>
          </div>
        </Bench>

        <Bench title="4 · Timing" lead={`${model.easing.title}. ${model.easing.body}`}>
          <div className="grid gap-5 md:grid-cols-2">
            <Spot on={["animation", "motion.easing", "motion.duration"]} label="Easing">
              <EasingCurve
                key={`${model.easeCss}${model.durations.base}${speed}`}
                model={model}
                speed={s}
                playing={!reduced}
              />
            </Spot>
            <div className="min-w-0 space-y-4">
              <Spot on={["animation", "motion.duration"]} label="Durations">
                <Timings model={model} />
              </Spot>
              <Spot on={["animation", "motion.stagger", "motion.duration"]} label="Stagger">
                <StaggerChart model={model} />
              </Spot>
            </div>
          </div>
        </Bench>
      </div>
    </div>
  );
}
