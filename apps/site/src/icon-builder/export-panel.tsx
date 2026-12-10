/**
 * Live Multi-Size Preview & Production Exports Panel:
 * - Previews at 16px, 24px, 32px, 48px, 64px (animated if multi-frame)
 * - Context previews: light surface, inverted badge, primary accent, mock buttons
 * - Production exports: Static SVG, Animated SVG, React TSX, JSON (with import)
 */

import { useMemo, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Check, Code2, Copy, Download, FileCode, FileJson, Upload } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock } from "../code-block";
import { AnimatedPixelIcon } from "./pixel-preview-svg";
import {
  buildAnimatedSvg,
  buildJsonExport,
  buildReactTsx,
  buildStaticSvg,
  downloadTextFile,
  parseJsonImport,
  toPascalComponentName,
} from "./svg-export";
import type { IconBuilderDocument } from "./types";

const PREVIEW_SIZES = [16, 24, 32, 48, 64] as const;

type ExportTab = "svg" | "tsx" | "json";

export interface ExportPanelProps {
  doc: IconBuilderDocument;
  activeFrame: number;
  playing: boolean;
  onImportDocument: (doc: IconBuilderDocument) => void;
}

export function ExportPanel({ doc, activeFrame, playing, onImportDocument }: ExportPanelProps) {
  const [exportTab, setExportTab] = useState<ExportTab>("svg");
  const [animateSvg, setAnimateSvg] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importDraft, setImportDraft] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const isMultiFrame = doc.frames.length > 1;
  const slugName =
    doc.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "pixel-icon";

  const staticSvg = useMemo(() => buildStaticSvg(doc, activeFrame), [doc, activeFrame]);
  const animatedSvg = useMemo(() => buildAnimatedSvg(doc), [doc]);
  const svgCode = isMultiFrame && animateSvg ? animatedSvg : staticSvg;
  const tsxCode = useMemo(() => buildReactTsx(doc), [doc]);
  const jsonCode = useMemo(() => buildJsonExport(doc), [doc]);

  const activeCode = exportTab === "svg" ? svgCode : exportTab === "tsx" ? tsxCode : jsonCode;
  const activeFile =
    exportTab === "svg"
      ? `${slugName}.svg`
      : exportTab === "tsx"
        ? `${toPascalComponentName(doc.name)}.tsx`
        : `${slugName}.json`;

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
  };

  const handleDownload = () => {
    const mime =
      exportTab === "svg"
        ? "image/svg+xml;charset=utf-8"
        : exportTab === "tsx"
          ? "text/tsx;charset=utf-8"
          : "application/json;charset=utf-8";
    downloadTextFile(activeFile, activeCode, mime);
  };

  const handleImportJson = () => {
    const res = parseJsonImport(importDraft);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setImportError(null);
    setShowImportBox(false);
    setImportDraft("");
    onImportDocument(res.doc);
  };

  return (
    <div className="space-y-4">
      {/* Live Multi-Size Preview */}
      <div className="space-y-3 rounded-(--card-radius) border border-line bg-card p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Live Preview</h3>
          {isMultiFrame && (
            <span className="rounded-pill bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
              {playing ? `Playing ${doc.fps}fps` : `${doc.frames.length}f paused`}
            </span>
          )}
        </div>

        {/* Scale ruler: 16 / 24 / 32 / 48 / 64 */}
        <div className="flex flex-wrap items-end justify-between gap-2 rounded-md border border-line bg-surface-sunken px-3 py-4">
          {PREVIEW_SIZES.map((px) => (
            <div key={px} className="flex flex-col items-center gap-1.5">
              <div className="grid place-items-center text-foreground">
                <AnimatedPixelIcon
                  frames={doc.frames}
                  activeFrameIndex={activeFrame}
                  gridSize={doc.size}
                  renderStyle={doc.style}
                  fps={doc.fps}
                  playing={playing}
                  playbackMode={doc.playbackMode}
                  pixelSize={px}
                />
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">{px}</span>
            </div>
          ))}
        </div>

        {/* Real UI surfaces & mock buttons */}
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-md border border-line bg-background p-2.5 text-foreground">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={28}
            />
            <span className="text-[10px] text-muted-foreground">Surface</span>
          </div>

          <div className="flex flex-col items-center justify-center gap-1.5 rounded-md border border-line bg-foreground p-2.5 text-background">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={28}
            />
            <span className="text-[10px] opacity-75">Inverted</span>
          </div>

          <div className="flex flex-col items-center justify-center gap-1.5 rounded-md bg-primary p-2.5 text-primary-foreground">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={28}
            />
            <span className="text-[10px] opacity-80">Accent</span>
          </div>
        </div>

        {/* Mock Bibz UI buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Button type="button" size="sm" variant="default">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={16}
            />
            Launch
          </Button>
          <Button type="button" size="sm" variant="outline">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={16}
            />
            Action
          </Button>
          <Button type="button" size="icon-sm" variant="soft" aria-label="Icon button preview">
            <AnimatedPixelIcon
              frames={doc.frames}
              activeFrameIndex={activeFrame}
              gridSize={doc.size}
              renderStyle={doc.style}
              fps={doc.fps}
              playing={playing}
              playbackMode={doc.playbackMode}
              pixelSize={16}
            />
          </Button>
        </div>
      </div>

      {/* Production Exports */}
      <div className="space-y-3 rounded-(--card-radius) border border-line bg-card p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Export Code</h3>
          <div className="flex items-center gap-1">
            <Button type="button" size="xs" variant="outline" onClick={() => copyText(exportTab, activeCode)}>
              {copiedKey === exportTab ? <Check className="size-3" /> : <Copy className="size-3" />}
              {copiedKey === exportTab ? "Copied" : "Copy"}
            </Button>
            <Button type="button" size="xs" variant="default" onClick={handleDownload}>
              <Download className="size-3" />
              {activeFile.split(".").at(-1)?.toUpperCase()}
            </Button>
          </div>
        </div>

        {/* Export format tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-line bg-surface-sunken p-0.5">
          {(
            [
              { id: "svg", label: isMultiFrame && animateSvg ? "Animated SVG" : "SVG", icon: FileCode },
              { id: "tsx", label: "React TSX", icon: Code2 },
              { id: "json", label: "JSON", icon: FileJson },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExportTab(tab.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--radius)-2px)] px-2 py-1 text-xs font-medium transition-colors",
                  exportTab === tab.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Toggle Static vs Animated SVG when multi-frame */}
        {exportTab === "svg" && isMultiFrame && (
          <div className="flex items-center justify-between rounded-md border border-line bg-surface-sunken px-2.5 py-1.5 text-xs">
            <span className="text-muted-foreground">SVG Mode</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setAnimateSvg(true)}
                className={cn(
                  "rounded px-2 py-0.5 text-[11px]",
                  animateSvg ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                Animated ({doc.frames.length}f)
              </button>
              <button
                type="button"
                onClick={() => setAnimateSvg(false)}
                className={cn(
                  "rounded px-2 py-0.5 text-[11px]",
                  !animateSvg ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                Static (frame #{activeFrame + 1})
              </button>
            </div>
          </div>
        )}

        {/* JSON Paste-Import option */}
        {exportTab === "json" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Share or restore pattern JSON</span>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => {
                  setShowImportBox((s) => !s);
                  setImportError(null);
                }}
              >
                <Upload className="size-3" />
                {showImportBox ? "Cancel" : "Import JSON"}
              </Button>
            </div>
            {showImportBox && (
              <div className="space-y-2 rounded-md border border-line bg-surface-sunken p-2">
                <textarea
                  rows={5}
                  value={importDraft}
                  onChange={(e) => setImportDraft(e.target.value)}
                  placeholder="Paste exported JSON pattern here…"
                  className="w-full rounded border border-line bg-background p-2 font-mono text-xs text-foreground outline-none focus-visible:border-ring"
                />
                {importError && <p className="text-xs text-destructive">{importError}</p>}
                <Button type="button" size="xs" onClick={handleImportJson}>
                  Load Pattern
                </Button>
              </div>
            )}
          </div>
        )}

        <CodeBlock code={activeCode} file={activeFile} dense />
      </div>
    </div>
  );
}
