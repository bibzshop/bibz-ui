/**
 * Single-source-of-truth SVG primitive generator and production exporters:
 * - Static SVG
 * - Animated SVG (CSS @keyframes with prefers-reduced-motion fallback)
 * - React TSX component (Bibz-compatible, respects prefers-reduced-motion)
 * - Human-readable JSON pattern import/export
 */

import { countNeighbors, decodeStringsToGrid, encodeGridToStrings } from "./grid-ops";
import {
  DEFAULT_RENDER_STYLE,
  GRID_SIZES,
  type GridSize,
  type IconBuilderDocument,
  type PlaybackMode,
  type RenderStyle,
} from "./types";

export type SvgPrimitive =
  | { kind: "rect"; x: number; y: number; width: number; height: number; rx?: number }
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "polygon"; points: string }
  | { kind: "path"; d: string };

const fmt = (n: number) => {
  const rounded = Math.round(n * 1000) / 1000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
};

/** Build SVG primitives for every active cell in a single frame. */
export function frameToPrimitives(grid: readonly boolean[], size: number, style: RenderStyle): SvgPrimitive[] {
  const primitives: SvgPrimitive[] = [];
  const gap = Math.max(0, Math.min(0.44, style.gap));
  const strokeInset = style.mode === "stroke" ? style.strokeWidth / 2 : 0;
  const inset = Math.min(0.46, gap + strokeInset);
  const cellSpan = Math.max(0.08, 1 - inset * 2);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!grid[y * size + x]) continue;
      const cx = x + 0.5;
      const cy = y + 0.5;

      switch (style.shape) {
        case "square":
          primitives.push({ kind: "rect", x: x + inset, y: y + inset, width: cellSpan, height: cellSpan });
          break;

        case "rounded": {
          const rx = Math.min(cellSpan / 2, cellSpan * Math.max(0, Math.min(0.5, style.radius)));
          primitives.push({
            kind: "rect",
            x: x + inset,
            y: y + inset,
            width: cellSpan,
            height: cellSpan,
            rx: rx > 0.005 ? rx : undefined,
          });
          break;
        }

        case "circle":
          primitives.push({ kind: "circle", cx, cy, r: cellSpan / 2 });
          break;

        case "diamond": {
          const r = cellSpan / 2;
          const pts = `${fmt(cx)},${fmt(cy - r)} ${fmt(cx + r)},${fmt(cy)} ${fmt(cx)},${fmt(cy + r)} ${fmt(cx - r)},${fmt(cy)}`;
          primitives.push({ kind: "polygon", points: pts });
          break;
        }

        case "plus": {
          const arm = cellSpan / 2;
          const thick = Math.max(0.14, cellSpan * 0.32);
          const halfT = thick / 2;
          if (style.mode === "stroke") {
            const d = `M${fmt(cx - arm)} ${fmt(cy)}H${fmt(cx + arm)}M${fmt(cx)} ${fmt(cy - arm)}V${fmt(cy + arm)}`;
            primitives.push({ kind: "path", d });
          } else {
            const d = [
              `M${fmt(cx - halfT)} ${fmt(cy - arm)}`,
              `H${fmt(cx + halfT)}V${fmt(cy - halfT)}`,
              `H${fmt(cx + arm)}V${fmt(cy + halfT)}`,
              `H${fmt(cx + halfT)}V${fmt(cy + arm)}`,
              `H${fmt(cx - halfT)}V${fmt(cy + halfT)}`,
              `H${fmt(cx - arm)}V${fmt(cy - halfT)}`,
              `H${fmt(cx - halfT)}Z`,
            ].join("");
            primitives.push({ kind: "path", d });
          }
          break;
        }

        case "halftone": {
          // Neighbor-density scaling: core cells render fuller dots, edge cells taper delicately
          const neighbors = countNeighbors(grid, size, x, y);
          const scale = 0.42 + (neighbors / 8) * 0.58;
          const r = Math.max(0.08, (cellSpan / 2) * scale);
          primitives.push({ kind: "circle", cx, cy, r });
          break;
        }
      }
    }
  }

  return primitives;
}

function primitiveToTag(p: SvgPrimitive): string {
  switch (p.kind) {
    case "rect":
      return p.rx !== undefined
        ? `<rect x="${fmt(p.x)}" y="${fmt(p.y)}" width="${fmt(p.width)}" height="${fmt(p.height)}" rx="${fmt(p.rx)}" />`
        : `<rect x="${fmt(p.x)}" y="${fmt(p.y)}" width="${fmt(p.width)}" height="${fmt(p.height)}" />`;
    case "circle":
      return `<circle cx="${fmt(p.cx)}" cy="${fmt(p.cy)}" r="${fmt(p.r)}" />`;
    case "polygon":
      return `<polygon points="${p.points}" />`;
    case "path":
      return `<path d="${p.d}" />`;
  }
}

function rootPaintAttrs(style: RenderStyle): string {
  if (style.mode === "stroke") {
    return `fill="none" stroke="currentColor" stroke-width="${fmt(style.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"`;
  }
  return `fill="currentColor"`;
}

/** Expand playback frame order (adds reversed interior frames for ping-pong mode). */
export function playbackSequence(frameCount: number, mode: PlaybackMode): number[] {
  if (frameCount <= 1) return [0];
  const seq = Array.from({ length: frameCount }, (_, i) => i);
  if (mode === "pingpong" && frameCount > 2) {
    for (let i = frameCount - 2; i >= 1; i--) {
      seq.push(i);
    }
  }
  return seq;
}

/** Clean standalone static SVG for a single frame. */
export function buildStaticSvg(doc: IconBuilderDocument, frameIndex = 0): string {
  const frame = doc.frames[frameIndex] ?? doc.frames[0] ?? [];
  const primitives = frameToPrimitives(frame, doc.size, doc.style);
  const inner = primitives.map((p) => `  ${primitiveToTag(p)}`).join("\n");
  const paint = rootPaintAttrs(doc.style);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.size} ${doc.size}" width="24" height="24" ${paint}>\n${inner}\n</svg>`;
}

/** Self-contained animated SVG using CSS keyframes + reduced-motion safety. */
export function buildAnimatedSvg(doc: IconBuilderDocument): string {
  if (doc.frames.length <= 1) return buildStaticSvg(doc, 0);

  const seq = playbackSequence(doc.frames.length, doc.playbackMode);
  const totalSteps = seq.length;
  const duration = Math.max(0.1, totalSteps / Math.max(1, doc.fps));
  const paint = rootPaintAttrs(doc.style);

  // Build unique frame visibility keyframes per frame index
  const styleLines: string[] = [];
  for (let f = 0; f < doc.frames.length; f++) {
    const activeSteps = seq.map((idx, step) => (idx === f ? step : -1)).filter((s) => s >= 0);
    const stops = new Map<string, number>();
    stops.set("0%", activeSteps.includes(0) ? 1 : 0);
    for (let s = 0; s < totalSteps; s++) {
      const startPct = `${fmt((s / totalSteps) * 100)}%`;
      const endPct = `${fmt(((s + 1) / totalSteps) * 100 - 0.01)}%`;
      const val = activeSteps.includes(s) ? 1 : 0;
      stops.set(startPct, val);
      stops.set(endPct, val);
    }
    stops.set("100%", activeSteps.includes(0) ? 1 : 0);
    const body = Array.from(stops.entries())
      .map(([pct, op]) => `${pct}{opacity:${op}}`)
      .join("");
    styleLines.push(`    .f${f}{opacity:${f === 0 ? 1 : 0};animation:kf${f} ${fmt(duration)}s steps(1,end) infinite}`);
    styleLines.push(`    @keyframes kf${f}{${body}}`);
  }
  styleLines.push(
    `    @media (prefers-reduced-motion:reduce){g[class^="f"]{animation:none!important;opacity:0!important}.f0{opacity:1!important}}`,
  );

  const groups = doc.frames
    .map((frame, i) => {
      const prims = frameToPrimitives(frame, doc.size, doc.style)
        .map((p) => `    ${primitiveToTag(p)}`)
        .join("\n");
      return `  <g class="f${i}">\n${prims}\n  </g>`;
    })
    .join("\n");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.size} ${doc.size}" width="24" height="24" ${paint}>`,
    `  <style>`,
    ...styleLines,
    `  </style>`,
    groups,
    `</svg>`,
  ].join("\n");
}

export function toPascalComponentName(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  const base = cleaned || "CustomPixel";
  const safe = /^[0-9]/.test(base) ? `Icon${base}` : base;
  return safe.endsWith("Icon") ? safe : `${safe}Icon`;
}

/** Ready-to-paste React TSX component (static or animated with prefers-reduced-motion). */
export function buildReactTsx(doc: IconBuilderDocument): string {
  const componentName = toPascalComponentName(doc.name);
  const isStroke = doc.style.mode === "stroke";
  const paintProps = isStroke
    ? `fill="none"\n      stroke="currentColor"\n      strokeWidth={${fmt(doc.style.strokeWidth)}}\n      strokeLinecap="round"\n      strokeLinejoin="round"`
    : `fill="currentColor"`;

  if (doc.frames.length <= 1) {
    const prims = frameToPrimitives(doc.frames[0] ?? [], doc.size, doc.style)
      .map((p) => `      ${primitiveToTag(p)}`)
      .join("\n");

    return `import type { SVGProps } from "react";

export interface ${componentName}Props extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function ${componentName}({ size = 24, className, ...props }: ${componentName}Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 ${doc.size} ${doc.size}"
      width={size}
      height={size}
      ${paintProps}
      aria-hidden="true"
      className={className}
      {...props}
    >
${prims}
    </svg>
  );
}
`;
  }

  const seq = playbackSequence(doc.frames.length, doc.playbackMode);
  const frameBlocks = doc.frames
    .map((frame) => {
      const prims = frameToPrimitives(frame, doc.size, doc.style)
        .map((p) => `    ${primitiveToTag(p)}`)
        .join("\n");
      return `  (\n    <>\n${prims}\n    </>\n  )`;
    })
    .join(",\n");

  return `"use client";

import { type ReactNode, type SVGProps, useEffect, useState } from "react";

const SEQUENCE = [${seq.join(", ")}] as const;

const FRAMES: readonly ReactNode[] = [
${frameBlocks}
];

export interface ${componentName}Props extends SVGProps<SVGSVGElement> {
  size?: number | string;
  fps?: number;
  playing?: boolean;
}

export function ${componentName}({
  size = 24,
  fps = ${doc.fps},
  playing = true,
  className,
  ...props
}: ${componentName}Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing || fps <= 0) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(0);
      return;
    }
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % SEQUENCE.length);
    }, Math.round(1000 / fps));
    return () => window.clearInterval(id);
  }, [fps, playing]);

  const frameIndex = SEQUENCE[step] ?? 0;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 ${doc.size} ${doc.size}"
      width={size}
      height={size}
      ${paintProps}
      aria-hidden="true"
      className={className}
      {...props}
    >
      {FRAMES[frameIndex]}
    </svg>
  );
}
`;
}

export interface SerializedPatternJson {
  format: "bibz-pixel-icon/v1";
  name: string;
  size: GridSize;
  style: RenderStyle;
  fps: number;
  playbackMode: PlaybackMode;
  frames: string[][];
}

export function buildJsonExport(doc: IconBuilderDocument): string {
  const payload: SerializedPatternJson = {
    format: "bibz-pixel-icon/v1",
    name: doc.name,
    size: doc.size,
    style: doc.style,
    fps: doc.fps,
    playbackMode: doc.playbackMode,
    frames: doc.frames.map((f) => encodeGridToStrings(f, doc.size)),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonImport(raw: string): { ok: true; doc: IconBuilderDocument } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<SerializedPatternJson>;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "JSON root must be an object." };
    }
    const rawSize = Number(parsed.size);
    const size: GridSize = (GRID_SIZES as readonly number[]).includes(rawSize) ? (rawSize as GridSize) : 16;
    if (!Array.isArray(parsed.frames) || parsed.frames.length === 0) {
      return { ok: false, error: 'Missing "frames" array of ASCII row strings.' };
    }
    const frames = parsed.frames.map((frame) => {
      if (!Array.isArray(frame)) throw new Error("Each frame must be an array of strings.");
      return decodeStringsToGrid(frame.map(String), size);
    });
    const style: RenderStyle = {
      ...DEFAULT_RENDER_STYLE,
      ...(parsed.style && typeof parsed.style === "object" ? parsed.style : {}),
    };
    const fps = Math.max(2, Math.min(24, Number(parsed.fps) || 8));
    const playbackMode: PlaybackMode = parsed.playbackMode === "pingpong" ? "pingpong" : "loop";
    const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : "Imported Icon";
    return {
      ok: true,
      doc: { name, size, style, frames, fps, playbackMode },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid JSON pattern." };
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
