/**
 * Shared types, curated multi-font pairings, sample presets, and on-demand
 * font-loading hooks for the showcase Fonts Studio.
 */
import { type RefObject, useEffect, useState } from "react";
import {
  FONTS,
  type FontChoice,
  type FontGenre,
  type FontId,
  type FontOption,
  type FontRole,
} from "@/registry/core/lib/fonts";
import { loadFont } from "../fonts";

export interface FontPairing {
  readonly id: string;
  readonly name: string;
  readonly vibe: string;
  readonly description: string;
  readonly display: FontId;
  readonly body: FontId;
  readonly code: FontId;
}

export interface TypographyControls {
  readonly sample: string;
  readonly size: number;
  readonly weight: number;
  readonly tracking: number;
  readonly leading: number;
}

export const DEFAULT_TYPOGRAPHY: TypographyControls = {
  sample: "The quick brown fox jumps over the lazy dog — 0123456789",
  size: 24,
  weight: 400,
  tracking: 0,
  leading: 1.35,
};

export const WEIGHT_OPTIONS = [300, 400, 500, 600, 700, 800] as const;

export const SAMPLE_PRESETS: readonly { readonly id: string; readonly label: string; readonly text: string }[] = [
  {
    id: "pangram",
    label: "Pangram",
    text: "The quick brown fox jumps over the lazy dog — 0123456789",
  },
  {
    id: "editorial",
    label: "Editorial",
    text: "Design systems endure when typography carries the hierarchy on its own.",
  },
  {
    id: "ui",
    label: "UI Copy",
    text: "Deploy to production · 99.98% uptime · 142ms p95 latency",
  },
  {
    id: "diacritics",
    label: "Diacritics",
    text: "Élégance typographique : cœur, façade, naïve, œuvre & £48.90",
  },
  {
    id: "code",
    label: "Code & Glyphs",
    text: "const scale = (n: number) => (n !== 0 && n <= 128 ? n * 1.25 : 16);",
  },
];

export const ROLE_META: readonly { readonly role: FontRole; readonly label: string; readonly cssVar: string }[] = [
  { role: "display", label: "Display", cssVar: "--type-display" },
  { role: "body", label: "Body", cssVar: "--type-body" },
  { role: "code", label: "Code", cssVar: "--type-code" },
];

export const GENRE_SHORT: Record<FontGenre, string> = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
  display: "Display",
  pixel: "Pixel",
};

export const FONT_BY_ID: ReadonlyMap<FontId, FontOption> = new Map(FONTS.map((f) => [f.id, f]));

export function getFont(id: FontId): FontOption {
  return FONT_BY_ID.get(id) ?? FONTS[0];
}

export function getFontOrNull(choice: FontChoice): FontOption | null {
  if (choice === "style") return null;
  return FONT_BY_ID.get(choice) ?? null;
}

export function isVariableFont(font: FontOption): boolean {
  return font.pkg.startsWith("@fontsource-variable/");
}

export function fontInstallCommand(ids: readonly FontId[]): string {
  const unique = [...new Set(ids)];
  return `pnpm dlx shadcn@latest add ${unique.map((id) => `@bibz/font-${id}`).join(" ")}`;
}

export function pairingImportSnippet(display: FontId, body: FontId, code: FontId): string {
  const unique = [...new Set([display, body, code])];
  return unique.map((id) => `import "${getFont(id).pkg}";`).join("\n");
}

export function pairingCssSnippet(display: FontId, body: FontId, code: FontId): string {
  const d = getFont(display);
  const b = getFont(body);
  const c = getFont(code);
  return `:root {\n  --type-display: ${d.family};\n  --type-body: ${b.family};\n  --type-code: ${c.family};\n}`;
}

export const CURATED_PAIRINGS: readonly FontPairing[] = [
  {
    id: "modern-saas",
    name: "Modern SaaS",
    vibe: "Product & UI",
    description: "Geometric display headings with crisp interface sans and crisp tabular code.",
    display: "plus-jakarta-sans",
    body: "inter",
    code: "jetbrains-mono",
  },
  {
    id: "editorial-magazine",
    name: "Editorial Magazine",
    vibe: "Publication",
    description: "High-contrast serif titles over warm long-form reading serif and structured mono.",
    display: "playfair-display",
    body: "source-serif-4",
    code: "ibm-plex-mono",
  },
  {
    id: "swiss-technical",
    name: "Swiss Technical",
    vibe: "Engineering",
    description: "Engineered grotesque headlines paired with industrial sans and matching mono.",
    display: "space-grotesk",
    body: "ibm-plex-sans",
    code: "space-mono",
  },
  {
    id: "precision-system",
    name: "Precision System",
    vibe: "Unified",
    description: "Single-foundry neo-grotesque discipline across headlines, body copy, and terminal.",
    display: "geist",
    body: "geist",
    code: "geist-mono",
  },
  {
    id: "neo-brutalist",
    name: "Neo-Brutalist Studio",
    vibe: "Expressive",
    description: "Quirky ink-trapped grotesque display balanced by clean geometric body and wide mono.",
    display: "bricolage-grotesque",
    body: "dm-sans",
    code: "martian-mono",
  },
  {
    id: "literary-craft",
    name: "Literary Craft",
    vibe: "Warm Serif",
    description: "Optical soft-serif display with refined Newsreader prose and quiet monospace.",
    display: "fraunces",
    body: "newsreader",
    code: "commit-mono",
  },
  {
    id: "editorial-sans",
    name: "Instrument Contrast",
    vibe: "Minimal",
    description: "Tall condensed serif display contrasting sharply with calm, modern Instrument Sans.",
    display: "instrument-serif",
    body: "instrument-sans",
    code: "dm-mono",
  },
  {
    id: "avant-garde",
    name: "Kinetic Poster",
    vibe: "Bold Display",
    description: "Wide avant-garde display statements anchored by humanist Manrope and ligature code.",
    display: "syne",
    body: "manrope",
    code: "fira-code",
  },
  {
    id: "pixel-arcade",
    name: "Pixel Arcade",
    vibe: "Retro Bitmap",
    description: "Crisp bitmap headlines, readable pixel body copy, and CRT-inspired terminal type.",
    display: "silkscreen",
    body: "pixelify-sans",
    code: "vt323",
  },
];

export const COMPARE_PRESETS: readonly { readonly label: string; readonly ids: readonly FontId[] }[] = [
  { label: "UI Sans", ids: ["inter", "geist", "plus-jakarta-sans", "dm-sans"] },
  { label: "Editorial Serif", ids: ["fraunces", "playfair-display", "newsreader", "instrument-serif"] },
  { label: "Coding Mono", ids: ["jetbrains-mono", "fira-code", "geist-mono", "martian-mono"] },
  { label: "Expressive Display", ids: ["bricolage-grotesque", "syne", "space-grotesk", "unbounded"] },
  { label: "Pixel Faces", ids: ["pixelify-sans", "silkscreen", "vt323", "doto"] },
];

export const DEFAULT_COMPARE_IDS: readonly FontId[] = ["inter", "fraunces", "space-grotesk"];

/** Eagerly loads a list of FontIds and reports which ones have resolved. */
export function useFontsLoaded(ids: readonly FontId[]): ReadonlySet<FontId> {
  const [loaded, setLoaded] = useState<ReadonlySet<FontId>>(() => new Set());
  const key = [...new Set(ids)].sort().join(",");

  useEffect(() => {
    let alive = true;
    const unique = [...new Set(ids)];
    for (const id of unique) {
      void loadFont(id).then(() => {
        if (!alive) return;
        setLoaded((prev) => {
          if (prev.has(id)) return prev;
          const next = new Set(prev);
          next.add(id);
          return next;
        });
      });
    }
    return () => {
      alive = false;
    };
  }, [key]);

  return loaded;
}

/** Lazily loads a single font once its card enters the viewport. */
export function useLazyFont(id: FontId, ref: RefObject<HTMLElement | null>): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      void loadFont(id).then(() => setReady(true));
      return;
    }
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void loadFont(id).then(() => {
          if (alive) setReady(true);
        });
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [id, ref]);

  return ready;
}
