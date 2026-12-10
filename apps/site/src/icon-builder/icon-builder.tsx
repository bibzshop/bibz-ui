/**
 * Bibz UI Icon Builder Studio:
 * Interactive Pixel & Pattern Grid Canvas, Cell Render Style Engine,
 * Starter Templates, Bibz Icon Rasterizer, Procedural Pattern Generator,
 * Multi-Frame Animation Timeline, Live Multi-Size Preview & Production Exports.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Slider } from "@/registry/base/ui/slider";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Circle,
  Contrast,
  Diamond,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Grid3x3,
  PaintBucket,
  Pencil,
  Plus,
  Redo2,
  RotateCw,
  Slash,
  Sparkle,
  Square,
  Trash2,
  Undo2,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { CanvasEditor } from "./canvas-editor";
import { ExportPanel } from "./export-panel";
import { generateAnimationFrames } from "./generators";
import {
  cloneGrid,
  createEmptyGrid,
  decodeStringsToGrid,
  flipGridX,
  flipGridY,
  invertGrid,
  resizeGrid,
  rotateGrid90,
  shiftGrid,
} from "./grid-ops";
import { SourceDeck, type SourceTab } from "./import-picker";
import { ICON_TEMPLATES } from "./templates";
import { AnimationTimeline } from "./timeline";
import {
  type AnimationPreset,
  type CellShape,
  DEFAULT_RENDER_STYLE,
  type DrawTool,
  GRID_SIZES,
  type GridSize,
  type IconBuilderDocument,
  type IconTemplate,
  type PlaybackMode,
  type RenderStyle,
  type SymmetryMode,
} from "./types";

interface HistorySnapshot {
  size: GridSize;
  frames: boolean[][];
  activeFrame: number;
}

const MAX_HISTORY = 60;

const TOOLS: readonly { id: DrawTool; label: string; icon: typeof Pencil }[] = [
  { id: "draw", label: "Draw", icon: Pencil },
  { id: "erase", label: "Erase", icon: Eraser },
  { id: "fill", label: "Fill", icon: PaintBucket },
  { id: "line", label: "Line", icon: Slash },
  { id: "rect", label: "Rect", icon: Square },
];

const SYMMETRIES: readonly { id: SymmetryMode; label: string; title: string }[] = [
  { id: "none", label: "Off", title: "No symmetry" },
  { id: "x", label: "Mirror X", title: "Horizontal mirror across vertical axis" },
  { id: "y", label: "Mirror Y", title: "Vertical mirror across horizontal axis" },
  { id: "xy", label: "4-Way", title: "4-way kaleidoscope symmetry" },
];

const CELL_SHAPES: readonly { id: CellShape; label: string; icon: typeof Square }[] = [
  { id: "square", label: "Square", icon: Square },
  { id: "rounded", label: "Rounded", icon: Square },
  { id: "circle", label: "Dot", icon: Circle },
  { id: "diamond", label: "Diamond", icon: Diamond },
  { id: "plus", label: "Plus", icon: Plus },
  { id: "halftone", label: "Halftone", icon: Sparkle },
];

function initialDocument(): IconBuilderDocument {
  const starter = ICON_TEMPLATES[0];
  if (!starter) {
    return {
      name: "Custom",
      size: 16,
      style: { ...DEFAULT_RENDER_STYLE },
      frames: [createEmptyGrid(16)],
      fps: 8,
      playbackMode: "loop",
    };
  }
  return {
    name: starter.name,
    size: 16,
    style: { ...DEFAULT_RENDER_STYLE, ...starter.style },
    frames: [decodeStringsToGrid(starter.rows, 16)],
    fps: 8,
    playbackMode: "loop",
  };
}

export interface IconBuilderProps {
  /** Optional Bibz icon name handed off from Explorer ("Edit in Builder"). */
  incomingIconName: string | null;
  onConsumeIncomingIcon: () => void;
}

export function IconBuilder({ incomingIconName, onConsumeIncomingIcon }: IconBuilderProps) {
  const [doc, setDoc] = useState<IconBuilderDocument>(initialDocument);
  const [activeFrame, setActiveFrame] = useState(0);
  const [tool, setTool] = useState<DrawTool>("draw");
  const [symmetry, setSymmetry] = useState<SymmetryMode>("none");
  const [showGridLines, setShowGridLines] = useState(true);
  const [onionSkin, setOnionSkin] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [sourceTab, setSourceTab] = useState<SourceTab>("templates");

  // Undo / Redo stacks
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  const docRef = useRef(doc);
  docRef.current = doc;
  const activeFrameRef = useRef(activeFrame);
  activeFrameRef.current = activeFrame;

  const pushHistory = useCallback(() => {
    const cur = docRef.current;
    const snap: HistorySnapshot = {
      size: cur.size,
      frames: cur.frames.map(cloneGrid),
      activeFrame: activeFrameRef.current,
    };
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snap]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      const prev = p[p.length - 1];
      if (!prev) return p;
      const cur = docRef.current;
      setFuture((f) => [
        { size: cur.size, frames: cur.frames.map(cloneGrid), activeFrame: activeFrameRef.current },
        ...f.slice(0, MAX_HISTORY - 1),
      ]);
      setDoc((d) => ({ ...d, size: prev.size, frames: prev.frames.map(cloneGrid) }));
      setActiveFrame(Math.min(prev.activeFrame, prev.frames.length - 1));
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      const next = f[0];
      if (!next) return f;
      const cur = docRef.current;
      setPast((p) => [
        ...p.slice(-(MAX_HISTORY - 1)),
        { size: cur.size, frames: cur.frames.map(cloneGrid), activeFrame: activeFrameRef.current },
      ]);
      setDoc((d) => ({ ...d, size: next.size, frames: next.frames.map(cloneGrid) }));
      setActiveFrame(Math.min(next.activeFrame, next.frames.length - 1));
      return f.slice(1);
    });
  }, []);

  // Keyboard shortcuts: Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z, Space (play/pause if multi-frame)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  // Snapshot before a live drag stroke begins
  const preStrokeSnapshotRef = useRef<HistorySnapshot | null>(null);

  const handleLiveGridChange = useCallback((nextGrid: boolean[]) => {
    if (!preStrokeSnapshotRef.current) {
      const cur = docRef.current;
      preStrokeSnapshotRef.current = {
        size: cur.size,
        frames: cur.frames.map(cloneGrid),
        activeFrame: activeFrameRef.current,
      };
    }
    setDoc((d) => {
      const frames = d.frames.slice();
      frames[activeFrameRef.current] = nextGrid;
      return { ...d, frames };
    });
  }, []);

  const handleCommitGridChange = useCallback(
    (nextGrid: boolean[]) => {
      const snap = preStrokeSnapshotRef.current;
      preStrokeSnapshotRef.current = null;
      if (snap) {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snap]);
        setFuture([]);
      } else {
        pushHistory();
      }
      setDoc((d) => {
        const frames = d.frames.slice();
        frames[activeFrameRef.current] = nextGrid;
        return { ...d, frames };
      });
    },
    [pushHistory],
  );

  const mutateActiveFrame = useCallback(
    (fn: (grid: boolean[], size: GridSize) => boolean[]) => {
      pushHistory();
      setDoc((d) => {
        const frames = d.frames.slice();
        const cur = frames[activeFrameRef.current] ?? createEmptyGrid(d.size);
        frames[activeFrameRef.current] = fn(cur, d.size);
        return { ...d, frames };
      });
    },
    [pushHistory],
  );

  const handleGridSizeChange = (newSize: GridSize) => {
    if (newSize === doc.size) return;
    pushHistory();
    setDoc((d) => ({
      ...d,
      size: newSize,
      frames: d.frames.map((f) => resizeGrid(f, d.size, newSize)),
    }));
  };

  const updateStyle = (patch: Partial<RenderStyle>) => {
    setDoc((d) => ({ ...d, style: { ...d.style, ...patch } }));
  };

  const handleApplyTemplate = useCallback(
    (tpl: IconTemplate) => {
      pushHistory();
      setPlaying(false);
      setDoc((d) => {
        const grid = decodeStringsToGrid(tpl.rows, d.size);
        return {
          ...d,
          name: tpl.name,
          style: tpl.style ? { ...d.style, ...tpl.style } : d.style,
          frames: [grid],
        };
      });
      setActiveFrame(0);
    },
    [pushHistory],
  );

  const handleApplyGridFromSource = useCallback(
    (grid: boolean[], name?: string, commit = true) => {
      if (commit) pushHistory();
      setDoc((d) => {
        const frames = d.frames.slice();
        frames[activeFrameRef.current] = grid;
        return {
          ...d,
          name: name ?? d.name,
          frames,
        };
      });
    },
    [pushHistory],
  );

  // Timeline operations
  const handleAddBlankFrame = () => {
    pushHistory();
    setDoc((d) => {
      const next = d.frames.slice();
      next.splice(activeFrame + 1, 0, createEmptyGrid(d.size));
      return { ...d, frames: next };
    });
    setActiveFrame(activeFrame + 1);
  };

  const handleDuplicateFrame = (index: number) => {
    pushHistory();
    setDoc((d) => {
      const next = d.frames.slice();
      const copy = cloneGrid(d.frames[index] ?? createEmptyGrid(d.size));
      next.splice(index + 1, 0, copy);
      return { ...d, frames: next };
    });
    setActiveFrame(index + 1);
  };

  const handleDeleteFrame = (index: number) => {
    if (doc.frames.length <= 1) return;
    pushHistory();
    setDoc((d) => {
      const next = d.frames.filter((_, i) => i !== index);
      return { ...d, frames: next };
    });
    setActiveFrame((prev) => Math.max(0, Math.min(prev, doc.frames.length - 2)));
    if (doc.frames.length - 1 <= 1) setPlaying(false);
  };

  const handleMoveFrame = (from: number, to: number) => {
    if (to < 0 || to >= doc.frames.length) return;
    pushHistory();
    setDoc((d) => {
      const next = d.frames.slice();
      const [item] = next.splice(from, 1);
      if (item) next.splice(to, 0, item);
      return { ...d, frames: next };
    });
    if (activeFrame === from) setActiveFrame(to);
  };

  const handleApplyAnimationPreset = (preset: AnimationPreset) => {
    pushHistory();
    const base = doc.frames[activeFrame] ?? createEmptyGrid(doc.size);
    const generated = generateAnimationFrames(base, doc.size, preset);
    setDoc((d) => ({ ...d, frames: generated }));
    setActiveFrame(0);
    setPlaying(true);
  };

  const handleImportDocument = (imported: IconBuilderDocument) => {
    pushHistory();
    setDoc(imported);
    setActiveFrame(0);
    setPlaying(imported.frames.length > 1);
  };

  const currentGrid = doc.frames[activeFrame] ?? createEmptyGrid(doc.size);
  const previousGrid = activeFrame > 0 ? (doc.frames[activeFrame - 1] ?? null) : null;

  return (
    <div className="space-y-4">
      {/* Top Studio Control Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-(--card-radius) border border-line bg-card px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2">
          <label htmlFor="icon-builder-name" className="text-xs font-medium text-muted-foreground">
            Name
          </label>
          <Input
            id="icon-builder-name"
            value={doc.name}
            onChange={(e) => setDoc((d) => ({ ...d, name: e.target.value }))}
            className="h-8 w-40 font-mono text-xs sm:w-48"
            placeholder="CustomIcon"
          />
        </div>

        {/* Grid Resolution Selector */}
        <div className="flex items-center gap-1 rounded-md border border-line bg-surface-sunken p-0.5">
          {GRID_SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => handleGridSizeChange(sz)}
              className={cn(
                "rounded-[calc(var(--radius)-2px)] px-2 py-1 font-mono text-xs transition-colors",
                doc.size === sz
                  ? "bg-background font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Cmd/Ctrl+Z)"
          >
            <Undo2 className="size-3.5" />
            Undo
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Cmd/Ctrl+Shift+Z)"
          >
            <Redo2 className="size-3.5" />
            Redo
          </Button>
          <Button
            type="button"
            size="xs"
            variant={showGridLines ? "soft" : "outline"}
            onClick={() => setShowGridLines((v) => !v)}
            title="Toggle pixel grid lines"
          >
            <Grid3x3 className="size-3.5" />
            Grid
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => mutateActiveFrame((_, sz) => createEmptyGrid(sz))}
            title="Clear active frame"
          >
            <Trash2 className="size-3.5" />
            Clear
          </Button>
        </div>
      </div>

      {/* Main 3-Column Workbench */}
      <div className="grid gap-4 lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_356px]">
        {/* LEFT RAIL: Tools, Symmetry, Transforms & Cell Style Engine */}
        <aside className="space-y-3 rounded-(--card-radius) border border-line bg-card p-3 sm:p-4">
          {/* Drawing Tools */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Tools</h3>
            <div className="grid grid-cols-5 gap-1 lg:grid-cols-3">
              {TOOLS.map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-md border py-2 text-[11px] font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line bg-surface-sunken text-muted-foreground hover:border-line-strong hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Symmetry Toggles */}
          <div className="space-y-2 border-t border-line pt-3">
            <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Symmetry</h3>
            <div className="grid grid-cols-4 gap-1 lg:grid-cols-2">
              {SYMMETRIES.map((sym) => (
                <button
                  key={sym.id}
                  type="button"
                  title={sym.title}
                  onClick={() => setSymmetry(sym.id)}
                  className={cn(
                    "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors",
                    symmetry === sym.id
                      ? "border-primary bg-selected text-selected-foreground"
                      : "border-line bg-surface-sunken text-muted-foreground hover:text-foreground",
                  )}
                >
                  {sym.label}
                </button>
              ))}
            </div>
          </div>

          {/* Shift, Rotate, Flip & Invert */}
          <div className="space-y-2 border-t border-line pt-3">
            <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Transform</h3>
            <div className="grid grid-cols-4 gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Shift left"
                onClick={() => mutateActiveFrame((g, sz) => shiftGrid(g, sz, -1, 0))}
              >
                <ArrowLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Shift up"
                onClick={() => mutateActiveFrame((g, sz) => shiftGrid(g, sz, 0, -1))}
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Shift down"
                onClick={() => mutateActiveFrame((g, sz) => shiftGrid(g, sz, 0, 1))}
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Shift right"
                onClick={() => mutateActiveFrame((g, sz) => shiftGrid(g, sz, 1, 0))}
              >
                <ArrowRight className="size-3.5" />
              </Button>

              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Rotate 90° clockwise"
                onClick={() => mutateActiveFrame((g, sz) => rotateGrid90(g, sz))}
              >
                <RotateCw className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Flip horizontally"
                onClick={() => mutateActiveFrame((g, sz) => flipGridX(g, sz))}
              >
                <FlipHorizontal className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Flip vertically"
                onClick={() => mutateActiveFrame((g, sz) => flipGridY(g, sz))}
              >
                <FlipVertical className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                title="Invert all cells"
                onClick={() => mutateActiveFrame((g) => invertGrid(g))}
              >
                <Contrast className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Cell Render Style Engine */}
          <div className="space-y-3 border-t border-line pt-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Cell Style</h3>
              <div className="flex rounded border border-line bg-surface-sunken p-0.5 text-[11px]">
                {(["fill", "stroke"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateStyle({ mode: m })}
                    className={cn(
                      "rounded px-1.5 py-0.5 capitalize transition-colors",
                      doc.style.mode === m
                        ? "bg-background font-medium text-foreground shadow-xs"
                        : "text-muted-foreground",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {CELL_SHAPES.map((sh) => {
                const ShapeIcon = sh.icon;
                const active = doc.style.shape === sh.id;
                return (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => updateStyle({ shape: sh.id })}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-md border py-1.5 text-[11px] transition-colors",
                      active
                        ? "border-primary bg-selected font-medium text-selected-foreground"
                        : "border-line bg-surface-sunken text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <ShapeIcon className={cn("size-3.5", sh.id === "rounded" && "rounded-sm")} />
                    <span>{sh.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Gap slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Cell gap</span>
                <span className="font-mono text-foreground">{Math.round(doc.style.gap * 100)}%</span>
              </div>
              <Slider
                min={0}
                max={0.42}
                step={0.02}
                value={[doc.style.gap]}
                onValueChange={([v]) => v !== undefined && updateStyle({ gap: v })}
                aria-label="Cell gap"
              />
            </div>

            {/* Radius slider when shape is rounded */}
            {doc.style.shape === "rounded" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Corner radius</span>
                  <span className="font-mono text-foreground">{Math.round(doc.style.radius * 200)}%</span>
                </div>
                <Slider
                  min={0}
                  max={0.5}
                  step={0.02}
                  value={[doc.style.radius]}
                  onValueChange={([v]) => v !== undefined && updateStyle({ radius: v })}
                  aria-label="Corner radius"
                />
              </div>
            )}

            {/* Stroke width slider when mode is stroke */}
            {doc.style.mode === "stroke" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Stroke weight</span>
                  <span className="font-mono text-foreground">{doc.style.strokeWidth.toFixed(2)}</span>
                </div>
                <Slider
                  min={0.06}
                  max={0.28}
                  step={0.02}
                  value={[doc.style.strokeWidth]}
                  onValueChange={([v]) => v !== undefined && updateStyle({ strokeWidth: v })}
                  aria-label="Cell stroke weight"
                />
              </div>
            )}
          </div>
        </aside>

        {/* CENTER STAGE: Interactive Canvas + Source Deck (Templates / Bibz Import / Pattern Engine) */}
        <div className="space-y-4 min-w-0">
          <div className="rounded-(--card-radius) border border-line bg-card p-3 sm:p-5">
            <CanvasEditor
              grid={currentGrid}
              previousGrid={previousGrid}
              size={doc.size}
              tool={tool}
              symmetry={symmetry}
              renderStyle={doc.style}
              onionSkin={onionSkin}
              showGridLines={showGridLines}
              onLiveChange={handleLiveGridChange}
              onCommitChange={handleCommitGridChange}
            />
          </div>

          <SourceDeck
            activeTab={sourceTab}
            onTabChange={setSourceTab}
            size={doc.size}
            renderStyle={doc.style}
            incomingIconName={incomingIconName}
            onConsumeIncomingIcon={onConsumeIncomingIcon}
            onApplyTemplate={handleApplyTemplate}
            onApplyGrid={handleApplyGridFromSource}
          />
        </div>

        {/* RIGHT RAIL: Multi-Size Live Preview & Production Exports */}
        <div className="min-w-0 lg:col-span-2 xl:col-span-1">
          <ExportPanel doc={doc} activeFrame={activeFrame} playing={playing} onImportDocument={handleImportDocument} />
        </div>
      </div>

      {/* BOTTOM FULL-WIDTH BAR: Multi-Frame Animation Timeline */}
      <AnimationTimeline
        frames={doc.frames}
        activeFrame={activeFrame}
        size={doc.size}
        renderStyle={doc.style}
        playing={playing}
        fps={doc.fps}
        playbackMode={doc.playbackMode}
        onionSkin={onionSkin}
        onSelectFrame={setActiveFrame}
        onAddBlankFrame={handleAddBlankFrame}
        onDuplicateFrame={handleDuplicateFrame}
        onDeleteFrame={handleDeleteFrame}
        onMoveFrame={handleMoveFrame}
        onTogglePlaying={() => setPlaying((p) => !p)}
        onFpsChange={(fps) => setDoc((d) => ({ ...d, fps }))}
        onPlaybackModeChange={(playbackMode: PlaybackMode) => setDoc((d) => ({ ...d, playbackMode }))}
        onOnionSkinChange={setOnionSkin}
        onApplyPreset={handleApplyAnimationPreset}
      />
    </div>
  );
}
