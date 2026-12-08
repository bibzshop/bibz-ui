/**
 * The live theme as plain numbers for WebGL: every colour is resolved from the
 * CSS variables the active style and palette set, flattened over the page
 * ground (a glass surface is translucent), and re-read whenever <html> changes.
 */
import { useEffect, useState } from "react";

export type RGB = readonly [number, number, number];

export interface ThemeSnapshot {
  readonly skin: string;
  readonly dark: boolean;
  readonly background: RGB;
  readonly foreground: RGB;
  readonly muted: RGB;
  readonly primary: RGB;
  readonly card: RGB;
  readonly border: RGB;
  readonly fontDisplay: string;
  readonly fontBody: string;
  /** Changes whenever anything above does. */
  readonly key: string;
}

const VARS = ["background", "foreground", "muted-foreground", "primary", "card", "border"] as const;

let ctx: CanvasRenderingContext2D | null = null;

function flatten(color: string, ground: string): RGB {
  ctx ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", {
    willReadFrequently: true,
  });
  if (!ctx) return [128, 128, 128];
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function readSnapshot(): ThemeSnapshot {
  const html = document.documentElement;
  const probe = document.createElement("span");
  probe.style.display = "none";
  html.appendChild(probe);
  const read = (name: string) => {
    probe.style.color = `var(--${name})`;
    return getComputedStyle(probe).color;
  };
  const raw = Object.fromEntries(VARS.map((v) => [v, read(v)])) as Record<(typeof VARS)[number], string>;
  probe.style.fontFamily = "var(--type-display)";
  const fontDisplay = getComputedStyle(probe).fontFamily;
  probe.style.fontFamily = "var(--type-body)";
  const fontBody = getComputedStyle(probe).fontFamily;
  probe.remove();
  const ground = flatten(raw.background, "#808080");
  const groundCss = `rgb(${ground.join(",")})`;
  const snap = {
    skin: html.dataset.skin ?? "flat",
    dark: html.classList.contains("dark"),
    background: ground,
    foreground: flatten(raw.foreground, groundCss),
    muted: flatten(raw["muted-foreground"], groundCss),
    primary: flatten(raw.primary, groundCss),
    card: flatten(raw.card, groundCss),
    border: flatten(raw.border, groundCss),
    fontDisplay,
    fontBody,
  };
  return { ...snap, key: JSON.stringify(snap) };
}

/** The current snapshot; updates after the theme engine writes <html>. */
export function useThemeSnapshot(): ThemeSnapshot | null {
  const [snap, setSnap] = useState<ThemeSnapshot | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = readSnapshot();
        setSnap((prev) => (prev?.key === next.key ? prev : next));
      });
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-skin", "data-palette"],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return snap;
}

export const css = (c: RGB, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;
