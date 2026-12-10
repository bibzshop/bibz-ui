/**
 * Multi-Frame Animation Timeline & One-Click Animation Generators.
 * Frame strip with live SVG thumbnails, add/duplicate/reorder/delete,
 * Onion Skin toggle, Play/Pause, Loop vs Ping-Pong, and FPS slider.
 */

import { Button } from "@/registry/base/ui/button";
import { Slider } from "@/registry/base/ui/slider";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Film,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  WandSparkles,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { ANIMATION_PRESETS } from "./generators";
import { PixelIconSvg } from "./pixel-preview-svg";
import type { AnimationPreset, GridSize, PlaybackMode, RenderStyle } from "./types";

export interface TimelineProps {
  frames: readonly (readonly boolean[])[];
  activeFrame: number;
  size: GridSize;
  renderStyle: RenderStyle;
  playing: boolean;
  fps: number;
  playbackMode: PlaybackMode;
  onionSkin: boolean;
  onSelectFrame: (index: number) => void;
  onAddBlankFrame: () => void;
  onDuplicateFrame: (index: number) => void;
  onDeleteFrame: (index: number) => void;
  onMoveFrame: (from: number, to: number) => void;
  onTogglePlaying: () => void;
  onFpsChange: (fps: number) => void;
  onPlaybackModeChange: (mode: PlaybackMode) => void;
  onOnionSkinChange: (on: boolean) => void;
  onApplyPreset: (preset: AnimationPreset) => void;
}

export function AnimationTimeline({
  frames,
  activeFrame,
  size,
  renderStyle,
  playing,
  fps,
  playbackMode,
  onionSkin,
  onSelectFrame,
  onAddBlankFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onMoveFrame,
  onTogglePlaying,
  onFpsChange,
  onPlaybackModeChange,
  onOnionSkinChange,
  onApplyPreset,
}: TimelineProps) {
  return (
    <div className="space-y-3 rounded-(--card-radius) border border-line bg-card p-3 sm:p-4">
      {/* Top playback bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <Film className="size-3.5" />
          <span>Timeline</span>
          <span className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-[11px] text-foreground">
            {frames.length} {frames.length === 1 ? "frame" : "frames"}
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={playing ? "default" : "outline"}
            onClick={onTogglePlaying}
            disabled={frames.length <= 1}
            title={frames.length <= 1 ? "Add a second frame or pick a motion preset to play" : "Play / Pause"}
          >
            {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
            {playing ? "Pause" : "Play"}
          </Button>

          <Button
            type="button"
            size="xs"
            variant={playbackMode === "pingpong" ? "soft" : "outline"}
            onClick={() => onPlaybackModeChange(playbackMode === "loop" ? "pingpong" : "loop")}
            title={playbackMode === "loop" ? "Loop playback" : "Ping-Pong playback"}
          >
            {playbackMode === "loop" ? <Repeat className="size-3" /> : <ArrowLeftRight className="size-3" />}
            {playbackMode === "loop" ? "Loop" : "Ping-Pong"}
          </Button>

          <Button
            type="button"
            size="xs"
            variant={onionSkin ? "soft" : "outline"}
            onClick={() => onOnionSkinChange(!onionSkin)}
            title="Show previous frame faintly behind the canvas"
          >
            {onionSkin ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
            Onion
          </Button>

          <div className="flex items-center gap-2 rounded-md border border-line bg-surface-sunken px-2 py-1">
            <span className="font-mono text-[11px] text-muted-foreground">{fps} fps</span>
            <Slider
              className="w-20"
              min={2}
              max={24}
              step={1}
              value={[fps]}
              onValueChange={([v]) => v !== undefined && onFpsChange(v)}
              aria-label="Animation FPS"
            />
          </div>
        </div>
      </div>

      {/* Frame cards strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {frames.map((frame, i) => {
          const isSelected = i === activeFrame;
          return (
            <div
              key={i}
              className={cn(
                "group relative flex shrink-0 flex-col items-center gap-1 rounded-md border p-1.5 transition-colors",
                isSelected
                  ? "border-primary bg-selected/60 text-foreground"
                  : "border-line bg-surface-sunken/70 text-muted-foreground hover:border-line-strong hover:text-foreground",
              )}
            >
              <button
                type="button"
                onClick={() => onSelectFrame(i)}
                className="flex flex-col items-center gap-1 focus-visible:outline-none"
                aria-label={`Select frame ${i + 1}`}
              >
                <div className="grid size-12 place-items-center rounded bg-background p-1.5 text-foreground">
                  <PixelIconSvg grid={frame} gridSize={size} renderStyle={renderStyle} pixelSize={36} />
                </div>
                <span className="font-mono text-[10px]">#{i + 1}</span>
              </button>

              {/* Micro frame actions */}
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => onMoveFrame(i, i - 1)}
                  title="Move left"
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                >
                  <ChevronLeft className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateFrame(i)}
                  title="Duplicate frame"
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Copy className="size-3" />
                </button>
                <button
                  type="button"
                  disabled={frames.length <= 1}
                  onClick={() => onDeleteFrame(i)}
                  title="Delete frame"
                  className="rounded p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive disabled:opacity-30"
                >
                  <Trash2 className="size-3" />
                </button>
                <button
                  type="button"
                  disabled={i === frames.length - 1}
                  onClick={() => onMoveFrame(i, i + 1)}
                  title="Move right"
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                >
                  <ChevronRight className="size-3" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Add blank / duplicate controls */}
        <div className="flex shrink-0 flex-col gap-1.5 pl-1">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => onDuplicateFrame(activeFrame)}
            className="justify-start"
          >
            <Copy className="size-3" />
            Duplicate
          </Button>
          <Button type="button" size="xs" variant="ghost" onClick={onAddBlankFrame} className="justify-start">
            <Plus className="size-3" />
            Blank
          </Button>
        </div>
      </div>

      {/* One-Click Animation Generators */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
        <span className="mr-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
          <WandSparkles className="size-3.5 text-primary" />
          Auto-animate:
        </span>
        {ANIMATION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApplyPreset(preset.id)}
            className="rounded-pill border border-line bg-surface-sunken px-2.5 py-0.5 text-xs text-foreground transition-colors hover:border-primary hover:bg-accent"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
