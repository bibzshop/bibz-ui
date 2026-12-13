"use client";

/**
 * Duel — Tinder-style swipe comparison block with two physical drag layouts
 * (`"stack"` 3-card layered Tinder deck and `"versus"` dual side-by-side cards),
 * three visual variants (`"poster"`, `"editorial"`, `"compact"`), live angled
 * drag stamps, reactive VS medallion, ELO podium summary, keyboard shortcuts,
 * undo history, and surgical Bibz material effects (`dither` on artwork only,
 * `glass` on floating overlays, dynamic `afterglow` on drag/win).
 *
 * Composable parts: `Duel`, `DuelDeck`, `DuelCard`, `DuelControls`, `DuelSummary`, `useDuel`.
 */
import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useIsPresent,
  useMotionValue,
  useTransform,
} from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { Progress } from "@/registry/base/ui/progress";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Crown,
  Equal,
  Flame,
  Heart,
  Medal,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  X,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";
import { DitherImage } from "@/registry/fx/ui/dither-image";

// ── Types ────────────────────────────────────────────────────────────────────

export interface DuelItemStat {
  readonly label: string;
  readonly value: string;
}

export interface DuelItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly category?: string;
  readonly image?: string;
  readonly badge?: string;
  readonly meta?: string;
  readonly stats?: readonly DuelItemStat[];
  readonly content?: React.ReactNode;
}

export type DuelOutcome = "left" | "right" | "tie" | "skip";
export type DuelLayout = "versus" | "stack";
export type DuelVariant = "poster" | "editorial" | "compact";
export type DuelPair = readonly [DuelItem, DuelItem];

export interface DuelVote {
  readonly round: number;
  readonly outcome: DuelOutcome;
  readonly layout: DuelLayout;
  readonly leftId?: string;
  readonly rightId?: string;
  readonly itemId?: string;
}

export interface DuelRankingEntry {
  readonly item: DuelItem;
  readonly elo: number;
  readonly wins: number;
  readonly losses: number;
  readonly ties: number;
  readonly skips: number;
  readonly matches: number;
}

export interface DuelChoiceMeta {
  readonly left?: DuelItem;
  readonly right?: DuelItem;
  readonly current?: DuelItem;
  readonly round: number;
}

export interface DuelCompletionSummary {
  readonly rankings: readonly DuelRankingEntry[];
  readonly votes: readonly DuelVote[];
}

export interface DuelContextValue {
  readonly layout: DuelLayout;
  readonly variant: DuelVariant;
  readonly effect: EffectProp;
  readonly resolvedEffect: ComponentEffect;
  readonly isControlled: boolean;
  readonly isComplete: boolean;
  readonly roundIndex: number;
  readonly totalRounds: number;
  readonly progress: number;
  readonly currentPair: DuelPair | null;
  readonly stackQueue: readonly DuelItem[];
  readonly votes: readonly DuelVote[];
  readonly rankings: readonly DuelRankingEntry[];
  readonly canUndo: boolean;
  readonly lastAction: DuelActionCue | null;
  readonly announcement: string;
  readonly choose: (outcome: DuelOutcome, sourceSide?: "left" | "right") => void;
  readonly undo: () => void;
  readonly reset: () => void;
}

interface DuelActionCue {
  readonly outcome: DuelOutcome;
  readonly sourceSide?: "left" | "right";
  readonly seq: number;
}

interface DuelScoreBucket {
  elo: number;
  wins: number;
  losses: number;
  ties: number;
  skips: number;
  matches: number;
}

interface DuelSessionSnapshot {
  readonly roundIndex: number;
  readonly scores: Record<string, DuelScoreBucket>;
  readonly votes: readonly DuelVote[];
}

// ── Default Built-in Poster Artwork & Items (zero network calls) ─────────────

const toSvgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const DEFAULT_DUEL_ITEMS: readonly DuelItem[] = [
  {
    id: "pavilion-01",
    title: "Solstice Pavilion",
    subtitle: "Board-formed concrete colonnade catching low winter sun over a basalt tidal basin.",
    category: "Architecture",
    badge: "Shortlist",
    meta: "Kyoto · 420 m²",
    stats: [
      { label: "Daylight", value: "94%" },
      { label: "Carbon", value: "−38%" },
      { label: "Span", value: "34 m" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="dg1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(224 44% 11%)"/>
          <stop offset="48%" stop-color="hsl(20 62% 38%)"/>
          <stop offset="100%" stop-color="hsl(38 92% 72%)"/>
        </linearGradient>
        <linearGradient id="dc1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(222 18% 26%)"/>
          <stop offset="100%" stop-color="hsl(224 30% 10%)"/>
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#dg1)"/>
      <circle cx="430" cy="196" r="76" fill="hsl(44 98% 88%)" opacity="0.94"/>
      <rect y="556" width="600" height="244" fill="hsl(224 34% 9%)"/>
      <path d="M72 556 V258 H402 V556 H328 V384 C328 332 288 296 238 296 C188 296 148 332 148 384 V556 Z" fill="url(#dc1)"/>
      <rect x="402" y="316" width="126" height="240" fill="hsl(224 24% 15%)"/>
      <rect x="430" y="362" width="70" height="62" fill="hsl(38 94% 76%)" opacity="0.86"/>
      <ellipse cx="238" cy="614" rx="146" ry="14" fill="hsl(38 92% 74%)" opacity="0.32"/>
    </svg>`),
  },
  {
    id: "nocturne-02",
    title: "Nocturne 35mm",
    subtitle: "Anamorphic night study captured on tungsten stock through rain-streaked glass.",
    category: "Cinema",
    badge: "Director's Cut",
    meta: "Tokyo · 2.39:1",
    stats: [
      { label: "Stock", value: "500T" },
      { label: "Lens", value: "40mm" },
      { label: "Grade", value: "HDR" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="dg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 9%)"/>
          <stop offset="52%" stop-color="hsl(196 72% 24%)"/>
          <stop offset="100%" stop-color="hsl(346 76% 34%)"/>
        </linearGradient>
        <radialGradient id="ds2" cx="50%" cy="44%" r="50%">
          <stop offset="0%" stop-color="hsl(182 96% 80%)" stop-opacity="0.92"/>
          <stop offset="54%" stop-color="hsl(348 88% 58%)" stop-opacity="0.44"/>
          <stop offset="100%" stop-color="hsl(220 50% 10%)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#dg2)"/>
      <rect width="600" height="800" fill="url(#ds2)"/>
      <polygon points="0,80 206,272 206,448 0,640" fill="hsl(220 48% 8%)" opacity="0.76"/>
      <polygon points="600,80 394,272 394,448 600,640" fill="hsl(220 48% 8%)" opacity="0.76"/>
      <rect x="206" y="272" width="188" height="176" rx="18" fill="hsl(184 96% 80%)" opacity="0.9"/>
      <rect x="234" y="304" width="132" height="112" rx="10" fill="hsl(216 56% 11%)"/>
      <rect x="0" y="356" width="600" height="7" fill="hsl(184 100% 84%)" opacity="0.34"/>
      <rect x="218" y="544" width="164" height="10" rx="5" fill="hsl(182 94% 78%)" opacity="0.72"/>
      <rect x="252" y="576" width="96" height="8" rx="4" fill="hsl(348 90% 66%)" opacity="0.68"/>
    </svg>`),
  },
  {
    id: "solstice-lp-03",
    title: "Harmonic Drift LP",
    subtitle: "Analog modular tape loops pressed on 180g heavyweight gatefold vinyl.",
    category: "Sound",
    badge: "First Press",
    meta: "45 RPM · 38m",
    stats: [
      { label: "Dynamic", value: "14 dB" },
      { label: "Edition", value: "500" },
      { label: "Tracks", value: "08" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="dg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(268 48% 13%)"/>
          <stop offset="52%" stop-color="hsl(330 62% 33%)"/>
          <stop offset="100%" stop-color="hsl(34 88% 60%)"/>
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#dg3)"/>
      <circle cx="300" cy="360" r="210" fill="hsl(244 26% 10%)"/>
      <circle cx="300" cy="360" r="180" fill="none" stroke="hsl(38 88% 74%)" stroke-width="2" opacity="0.45"/>
      <circle cx="300" cy="360" r="146" fill="none" stroke="hsl(330 74% 68%)" stroke-width="2" opacity="0.45"/>
      <circle cx="300" cy="360" r="112" fill="none" stroke="hsl(38 88% 74%)" stroke-width="2" opacity="0.45"/>
      <circle cx="300" cy="360" r="74" fill="hsl(30 92% 62%)"/>
      <circle cx="300" cy="360" r="15" fill="hsl(244 26% 10%)"/>
    </svg>`),
  },
  {
    id: "glacier-04",
    title: "Glacier Observatory",
    subtitle: "High-altitude cantilevered timber-and-steel shelter heated by solar thermal mass.",
    category: "Architecture",
    badge: "Alpine Prize",
    meta: "Valais · 2,840 m",
    stats: [
      { label: "Wind", value: "210 km/h" },
      { label: "Grid", value: "Off-grid" },
      { label: "Beds", value: "18" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="dg4" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 11%)"/>
          <stop offset="56%" stop-color="hsl(198 64% 33%)"/>
          <stop offset="100%" stop-color="hsl(176 70% 72%)"/>
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#dg4)"/>
      <circle cx="152" cy="172" r="46" fill="hsl(188 92% 88%)" opacity="0.88"/>
      <path d="M0 572 L134 294 L256 446 L402 224 L534 420 L600 356 L600 800 L0 800 Z" fill="hsl(214 44% 14%)"/>
      <path d="M134 294 L204 374 L134 414 Z" fill="hsl(188 78% 86%)" opacity="0.72"/>
      <path d="M402 224 L484 342 L402 384 Z" fill="hsl(188 78% 86%)" opacity="0.8"/>
      <rect x="218" y="392" width="212" height="58" rx="6" fill="hsl(218 36% 9%)"/>
      <rect x="242" y="410" width="164" height="22" rx="3" fill="hsl(42 98% 76%)"/>
    </svg>`),
  },
];

// ── Physics & ELO Utilities ──────────────────────────────────────────────────

const INITIAL_ELO = 1200;
const ELO_K = 32;
const SWIPE_THRESHOLD = 84;
const VELOCITY_THRESHOLD = 420;
const DRAG_LOCK_DISTANCE = 8;

interface VelocitySample {
  readonly t: number;
  readonly x: number;
  readonly y: number;
}

function computeVelocity(samples: readonly VelocitySample[]): { vx: number; vy: number } {
  const last = samples[samples.length - 1];
  if (!last) return { vx: 0, vy: 0 };
  const first = samples.find((s) => last.t - s.t <= 110) ?? samples[0];
  if (!first || last.t === first.t) return { vx: 0, vy: 0 };
  const dt = (last.t - first.t) / 1000;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

const preventNativeDrag: React.DragEventHandler<HTMLElement> = (event) => {
  event.preventDefault();
};

function createInitialScores(items: readonly DuelItem[]): Record<string, DuelScoreBucket> {
  const scores: Record<string, DuelScoreBucket> = {};
  for (const item of items) {
    scores[item.id] = { elo: INITIAL_ELO, wins: 0, losses: 0, ties: 0, skips: 0, matches: 0 };
  }
  return scores;
}

function cloneScores(scores: Record<string, DuelScoreBucket>): Record<string, DuelScoreBucket> {
  const next: Record<string, DuelScoreBucket> = {};
  for (const [id, bucket] of Object.entries(scores)) {
    next[id] = { ...bucket };
  }
  return next;
}

function extractUniqueItems(
  items: readonly DuelItem[] | undefined,
  pairs: readonly DuelPair[] | undefined,
): readonly DuelItem[] {
  if (items && items.length > 0) return items;
  if (pairs && pairs.length > 0) {
    const seen = new Map<string, DuelItem>();
    for (const [a, b] of pairs) {
      if (!seen.has(a.id)) seen.set(a.id, a);
      if (!seen.has(b.id)) seen.set(b.id, b);
    }
    return [...seen.values()];
  }
  return DEFAULT_DUEL_ITEMS;
}

/** Deterministic interleaved matchup schedule so items don't repeat back-to-back. */
function buildVersusPairs(items: readonly DuelItem[], maxRounds?: number): readonly DuelPair[] {
  const n = items.length;
  if (n < 2) return [];
  const raw: DuelPair[] = [];
  for (let stride = 1; stride <= Math.floor(n / 2); stride += 1) {
    for (let i = 0; i < n; i += 1) {
      const j = (i + stride) % n;
      if (stride * 2 === n && i >= n / 2) continue;
      const a = items[i];
      const b = items[j];
      if (a && b) raw.push([a, b]);
    }
  }
  const limit = maxRounds ?? Math.min(raw.length, Math.max(n, 6));
  return raw.slice(0, Math.max(1, limit));
}

function applyVersusOutcome(
  scores: Record<string, DuelScoreBucket>,
  left: DuelItem,
  right: DuelItem,
  outcome: DuelOutcome,
): Record<string, DuelScoreBucket> {
  const next = cloneScores(scores);
  const a = next[left.id] ?? { elo: INITIAL_ELO, wins: 0, losses: 0, ties: 0, skips: 0, matches: 0 };
  const b = next[right.id] ?? { elo: INITIAL_ELO, wins: 0, losses: 0, ties: 0, skips: 0, matches: 0 };
  next[left.id] = a;
  next[right.id] = b;

  if (outcome === "skip") {
    a.skips += 1;
    b.skips += 1;
    return next;
  }

  const expectedA = 1 / (1 + 10 ** ((b.elo - a.elo) / 400));
  const expectedB = 1 - expectedA;
  const scoreA = outcome === "left" ? 1 : outcome === "right" ? 0 : 0.5;
  const scoreB = 1 - scoreA;

  a.elo = Math.round(a.elo + ELO_K * (scoreA - expectedA));
  b.elo = Math.round(b.elo + ELO_K * (scoreB - expectedB));
  a.matches += 1;
  b.matches += 1;

  if (outcome === "left") {
    a.wins += 1;
    b.losses += 1;
  } else if (outcome === "right") {
    b.wins += 1;
    a.losses += 1;
  } else {
    a.ties += 1;
    b.ties += 1;
  }

  return next;
}

function applyStackOutcome(
  scores: Record<string, DuelScoreBucket>,
  item: DuelItem,
  outcome: DuelOutcome,
): Record<string, DuelScoreBucket> {
  const next = cloneScores(scores);
  const bucket = next[item.id] ?? { elo: INITIAL_ELO, wins: 0, losses: 0, ties: 0, skips: 0, matches: 0 };
  next[item.id] = bucket;

  if (outcome === "skip") {
    bucket.skips += 1;
    return next;
  }

  bucket.matches += 1;
  if (outcome === "right") {
    bucket.elo += 42;
    bucket.wins += 1;
  } else if (outcome === "tie") {
    bucket.elo += 72;
    bucket.wins += 1;
    bucket.ties += 1;
  } else {
    bucket.elo -= 28;
    bucket.losses += 1;
  }
  return next;
}

function computeRankings(
  items: readonly DuelItem[],
  scores: Record<string, DuelScoreBucket>,
): readonly DuelRankingEntry[] {
  return items
    .map((item, idx) => {
      const b = scores[item.id] ?? { elo: INITIAL_ELO, wins: 0, losses: 0, ties: 0, skips: 0, matches: 0 };
      return { item, ...b, idx };
    })
    .sort((a, b) => b.elo - a.elo || b.wins - a.wins || a.idx - b.idx)
    .map(({ idx: _idx, ...entry }) => entry);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

// ── Context ──────────────────────────────────────────────────────────────────

const DuelContext = React.createContext<DuelContextValue | null>(null);

/** Read the nearest `<Duel>` state, rankings, active effect, variant, and swipe actions. */
export function useDuel(): DuelContextValue {
  const ctx = React.useContext(DuelContext);
  if (!ctx) {
    throw new Error("useDuel must be used within a <Duel> component.");
  }
  return ctx;
}

// ── Angled Tinder Stamp Overlay ──────────────────────────────────────────────

interface SwipeStampProps {
  readonly label: string;
  readonly tone: "pick" | "pass" | "star";
  readonly position: "top-left" | "top-right" | "top-center";
  readonly opacity: MotionValue<number>;
  readonly scale: MotionValue<number>;
}

function SwipeStamp({ label, tone, position, opacity, scale }: SwipeStampProps) {
  const toneClass =
    tone === "pick"
      ? "border-success bg-inverse/82 text-success shadow-[0_10px_28px_-8px_color-mix(in_oklab,var(--success)_65%,transparent)] dark:bg-background/85"
      : tone === "pass"
        ? "border-destructive bg-inverse/82 text-destructive shadow-[0_10px_28px_-8px_color-mix(in_oklab,var(--destructive)_65%,transparent)] dark:bg-background/85"
        : "border-info bg-inverse/82 text-info shadow-[0_10px_28px_-8px_color-mix(in_oklab,var(--info)_65%,transparent)] dark:bg-background/85";

  const positionClass =
    position === "top-left"
      ? "top-6 left-5 -rotate-12"
      : position === "top-right"
        ? "top-6 right-5 rotate-12"
        : "top-7 left-1/2 -translate-x-1/2 -rotate-6";

  return (
    <motion.div
      aria-hidden="true"
      data-slot="duel-stamp"
      data-tone={tone}
      style={{ opacity, scale }}
      className={cn(
        "pointer-events-none absolute z-30 inline-flex select-none items-center gap-1.5 rounded-lg border-[2.5px] px-3.5 py-1.5 backdrop-blur-md",
        "font-mono text-sm font-black tracking-[0.18em] uppercase",
        toneClass,
        positionClass,
      )}
    >
      {tone === "pick" ? (
        <Check className="size-4 shrink-0" />
      ) : tone === "pass" ? (
        <X className="size-4 shrink-0" />
      ) : (
        <Sparkles className="size-4 shrink-0" />
      )}
      <span>{label}</span>
    </motion.div>
  );
}

// ── DuelCard ─────────────────────────────────────────────────────────────────

export interface DuelCardProps extends Omit<React.ComponentProps<"article">, "children"> {
  /** Candidate item displayed inside the card. */
  readonly item: DuelItem;
  /** Optional side slot when rendered in `"versus"` mode. */
  readonly side?: "left" | "right";
  /** Visual card anatomy: `"poster"` (full-bleed Tinder), `"editorial"` (gallery), or `"compact"`. */
  readonly variant?: DuelVariant;
  /** Override the surface effect; inherits from `<Duel>` by default. */
  readonly effect?: EffectProp;
  /** Render the interactive card in a highlighted/winner state. */
  readonly highlighted?: boolean;
  /** Live 0..1 drag intensity driving dynamic afterglow border luminescence. */
  readonly dragIntensity?: MotionValue<number>;
  /** Keyboard hint shown on the card (e.g. `"←"` or `"→"`). */
  readonly shortcutHint?: string;
  /** Optional footer action label for editorial/compact cards. */
  readonly actionLabel?: string;
  /** Click handler (guarded against drags when mounted inside `DuelDeck`). */
  readonly onSelect?: () => void;
  /** Optional custom slot rendered inside the card body. */
  readonly children?: React.ReactNode;
}

export function DuelCard({
  item,
  side,
  variant: explicitVariant,
  effect: explicitEffect,
  highlighted = false,
  dragIntensity,
  shortcutHint,
  actionLabel,
  onSelect,
  className,
  children,
  ...props
}: DuelCardProps) {
  const ctx = React.useContext(DuelContext);
  const variant: DuelVariant = explicitVariant ?? ctx?.variant ?? "poster";
  const layout: DuelLayout = ctx?.layout ?? "stack";
  const effectProp = explicitEffect ?? ctx?.effect ?? "inherit";
  const resolvedEffect = useActiveEffect(effectProp);

  const isGlass = resolvedEffect === "glass";
  const isDither = resolvedEffect === "dither" || resolvedEffect === "dot";
  const isAfterglow = resolvedEffect === "afterglow";
  const isShimmer = resolvedEffect === "shimmer";

  // Card surface ALWAYS remains crisp, clean, solid `bg-card` (never dithered or cluttered).
  // Under `dither`, ONLY `<DitherImage>` receives the Bayer 8x8 shader.
  // Under `glass`, ONLY floating overlays + subtle 1px top rim get frosted glass.
  // Under `afterglow`, card stays clean at rest and glows dynamically via `dragIntensity` or `highlighted`.
  const rootClassName = cn(
    "group relative isolate flex w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground shadow-(--card-shadow) select-none",
    "transition-[border-color,box-shadow] duration-base ease-standard",
    highlighted && "border-primary/70 ring-1 ring-primary/30",
    isAfterglow && !highlighted && "hover:border-primary/45",
    isAfterglow &&
      highlighted &&
      "border-primary/80 shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_40%,transparent),0_0_30px_-6px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
    variant === "poster" && (layout === "versus" ? "aspect-[4/3] sm:aspect-[4/5]" : "aspect-[3/4]"),
    variant === "editorial" && "h-full",
    variant === "compact" && "h-full",
    className,
  );

  // Dynamic razor-thin primary border glow that intensifies smoothly while dragging/tilting under `afterglow`
  const afterglowDragLayer =
    isAfterglow && dragIntensity ? (
      <motion.div
        aria-hidden="true"
        data-slot="duel-afterglow-rim"
        style={{ opacity: dragIntensity }}
        className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] border border-primary/85 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_45%,transparent),0_0_28px_-4px_color-mix(in_oklab,var(--primary)_62%,transparent)]"
      />
    ) : null;

  // Crisp 1px top specular catchlight rim for `glass` and `shimmer`
  const topSpecularRim =
    isGlass || isShimmer ? (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px"
        style={{
          background: isGlass
            ? "linear-gradient(90deg, transparent 6%, color-mix(in oklab, var(--foreground) 52%, transparent) 50%, transparent 94%)"
            : "linear-gradient(90deg, transparent 10%, color-mix(in oklab, var(--primary) 52%, transparent) 50%, transparent 90%)",
        }}
      />
    ) : null;

  // ── Variant: POSTER (full-bleed Tinder aesthetic) ──────────────────────────
  if (variant === "poster") {
    const posterPills: string[] = [];
    if (item.meta) posterPills.push(item.meta);
    if (item.stats && item.stats.length > 0 && posterPills.length < 2) {
      const firstStat = item.stats[0];
      if (firstStat) posterPills.push(`${firstStat.label} ${firstStat.value}`);
    }
    if (item.stats && item.stats.length > 1 && posterPills.length < 2) {
      const secondStat = item.stats[1];
      if (secondStat) posterPills.push(`${secondStat.label} ${secondStat.value}`);
    }

    return (
      <article
        data-slot="duel-card"
        data-variant="poster"
        data-side={side}
        data-effect={resolvedEffect}
        data-highlighted={highlighted ? "true" : undefined}
        draggable={false}
        onDragStart={preventNativeDrag}
        className={rootClassName}
        {...props}
      >
        {topSpecularRim}
        {afterglowDragLayer}

        {/* Full-bleed artwork — non-interactive so card captures 100% of drags */}
        <div
          draggable={false}
          onDragStart={preventNativeDrag}
          className="pointer-events-none absolute inset-0 select-none bg-muted"
        >
          {item.image ? (
            <DitherImage
              src={item.image}
              alt={item.title}
              active={isDither}
              mode="dot"
              tone="duotone"
              cellSize={4}
              revealOnHover={false}
              draggable={false}
              onDragStart={preventNativeDrag}
              className="pointer-events-none h-full w-full select-none rounded-none border-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full"
              style={{
                background:
                  "linear-gradient(155deg, color-mix(in oklab, var(--primary) 26%, var(--surface-inverse)) 0%, var(--surface-inverse) 100%)",
              }}
            />
          )}
        </div>

        {/* Smooth bottom dark-token scrim gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[64%] bg-gradient-to-t from-inverse/95 via-inverse/62 to-transparent dark:from-background/95 dark:via-background/65 dark:to-transparent"
        />

        {/* Floating top category & badge pills */}
        <div className="pointer-events-none relative z-20 flex items-center justify-between gap-2 p-4">
          {item.category ? (
            <span
              className={cn(
                "inline-flex items-center rounded-(--badge-radius) border px-2.5 py-1 text-[11px] font-medium tracking-wide",
                isGlass
                  ? "border-inverse-foreground/22 bg-inverse/38 text-inverse-foreground backdrop-blur-xl shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--text-inverse)_24%,transparent)] dark:border-foreground/20 dark:bg-background/38 dark:text-foreground dark:shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_22%,transparent)]"
                  : "border-inverse-foreground/15 bg-inverse/68 text-inverse-foreground backdrop-blur-md dark:border-foreground/15 dark:bg-background/70 dark:text-foreground",
              )}
            >
              {item.category}
            </span>
          ) : (
            <span />
          )}

          {item.badge ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-(--badge-radius) border px-2.5 py-1 font-mono text-[11px] font-medium",
                isGlass
                  ? "border-inverse-foreground/22 bg-inverse/38 text-inverse-foreground backdrop-blur-xl shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--text-inverse)_24%,transparent)] dark:border-foreground/20 dark:bg-background/38 dark:text-foreground"
                  : "border-inverse-foreground/15 bg-inverse/68 text-inverse-foreground backdrop-blur-md dark:border-foreground/15 dark:bg-background/70 dark:text-foreground",
              )}
            >
              <Sparkles className="size-3 text-primary" />
              {item.badge}
            </span>
          ) : null}
        </div>

        {/* Bottom-anchored display caption (frosted glass scrim panel under `glass`) */}
        <div
          className={cn(
            "relative z-20 mt-auto flex flex-col gap-2.5",
            isGlass
              ? "mx-3 mb-3 rounded-(--overlay-radius) border border-inverse-foreground/20 bg-inverse/44 p-4 backdrop-blur-xl shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--text-inverse)_22%,transparent)] dark:border-foreground/18 dark:bg-background/46 dark:shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
              : "px-5 pt-10 pb-5",
          )}
        >
          <div className="space-y-1">
            <h3 className="font-display text-xl leading-tight font-semibold tracking-display text-inverse-foreground sm:text-2xl dark:text-foreground">
              {item.title}
            </h3>
            {item.subtitle ? (
              <p className="line-clamp-2 text-xs leading-relaxed text-inverse-foreground/80 sm:text-sm dark:text-foreground/80">
                {item.subtitle}
              </p>
            ) : null}
          </div>

          {item.content ? (
            <div className="text-xs text-inverse-foreground dark:text-foreground">{item.content}</div>
          ) : null}
          {children}

          {posterPills.length > 0 || shortcutHint ? (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {posterPills.slice(0, 2).map((pill) => (
                  <span
                    key={pill}
                    className={cn(
                      "inline-flex items-center rounded-(--badge-radius) border px-2 py-0.5 font-mono text-[11px]",
                      isGlass
                        ? "border-inverse-foreground/18 bg-inverse-foreground/12 text-inverse-foreground/95 dark:border-foreground/18 dark:bg-foreground/10 dark:text-foreground/95"
                        : "border-inverse-foreground/15 bg-inverse-foreground/10 text-inverse-foreground/90 dark:border-foreground/15 dark:bg-foreground/10 dark:text-foreground/90",
                    )}
                  >
                    {pill}
                  </span>
                ))}
              </div>

              {shortcutHint ? (
                <Kbd className="border-inverse-foreground/20 bg-inverse-foreground/12 text-inverse-foreground dark:border-foreground/20 dark:bg-foreground/12 dark:text-foreground">
                  {shortcutHint}
                </Kbd>
              ) : null}
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  // ── Variant: COMPACT (sleek horizontal A/B comparison card) ────────────────
  if (variant === "compact") {
    return (
      <article
        data-slot="duel-card"
        data-variant="compact"
        data-side={side}
        data-effect={resolvedEffect}
        data-highlighted={highlighted ? "true" : undefined}
        draggable={false}
        onDragStart={preventNativeDrag}
        className={rootClassName}
        {...props}
      >
        {topSpecularRim}
        {afterglowDragLayer}

        <div className="relative z-10 flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-start gap-3.5">
            {item.image ? (
              <div
                draggable={false}
                onDragStart={preventNativeDrag}
                className="pointer-events-none relative size-16 shrink-0 select-none overflow-hidden rounded-(--button-radius) border border-line bg-muted sm:size-20"
              >
                <DitherImage
                  src={item.image}
                  alt={item.title}
                  active={isDither}
                  mode="dot"
                  tone="duotone"
                  cellSize={3}
                  revealOnHover={false}
                  draggable={false}
                  onDragStart={preventNativeDrag}
                  className="pointer-events-none h-full w-full select-none rounded-none border-0"
                />
              </div>
            ) : null}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.category ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-(--badge-radius) border px-2 py-0.5 text-[10px] font-medium tracking-wide",
                      isGlass
                        ? "border-foreground/15 bg-surface-overlay/70 surface-overlay text-foreground backdrop-blur-md"
                        : "border-line bg-muted/60 text-muted-foreground",
                    )}
                  >
                    {item.category}
                  </span>
                ) : null}
                {item.badge ? (
                  <span className="inline-flex items-center gap-1 rounded-(--badge-radius) border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary">
                    {item.badge}
                  </span>
                ) : null}
                {item.meta ? (
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">{item.meta}</span>
                ) : null}
              </div>

              <h3 className="truncate text-sm font-semibold tracking-tight text-card-foreground sm:text-base">
                {item.title}
              </h3>

              {item.subtitle ? (
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.subtitle}</p>
              ) : null}
            </div>
          </div>

          {item.content ? <div className="text-xs text-card-foreground">{item.content}</div> : null}
          {children}

          {(item.stats && item.stats.length > 0) || onSelect ? (
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5">
              {item.stats && item.stats.length > 0 ? (
                <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
                  {item.stats.slice(0, 3).map((stat) => (
                    <div key={stat.label} className="inline-flex items-baseline gap-1.5">
                      <dt className="text-[10px] tracking-wider text-muted-foreground uppercase">{stat.label}</dt>
                      <dd className="font-semibold text-card-foreground">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <span className="text-xs font-medium text-primary">{actionLabel ?? "Pick card"}</span>
              )}

              {shortcutHint ? <Kbd>{shortcutHint}</Kbd> : null}
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  // ── Variant: EDITORIAL (structured gallery card with 4:3 frame + clean footer)
  return (
    <article
      data-slot="duel-card"
      data-variant="editorial"
      data-side={side}
      data-effect={resolvedEffect}
      data-highlighted={highlighted ? "true" : undefined}
      draggable={false}
      onDragStart={preventNativeDrag}
      className={rootClassName}
      {...props}
    >
      {topSpecularRim}
      {afterglowDragLayer}

      {/* Top 4:3 artwork frame — ONLY this frame gets Bayer dithering under `dither` */}
      {item.image ? (
        <div
          draggable={false}
          onDragStart={preventNativeDrag}
          className="pointer-events-none relative aspect-[4/3] w-full shrink-0 select-none overflow-hidden border-b border-line bg-muted"
        >
          <DitherImage
            src={item.image}
            alt={item.title}
            active={isDither}
            mode="dot"
            tone="duotone"
            cellSize={4}
            revealOnHover={false}
            draggable={false}
            onDragStart={preventNativeDrag}
            className="pointer-events-none h-full w-full select-none rounded-none border-0"
          />

          {/* Subtle floating pills over media */}
          {item.category || item.badge ? (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
              {item.category ? (
                <span
                  className={cn(
                    "inline-flex items-center rounded-(--badge-radius) border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
                    isGlass
                      ? "border-inverse-foreground/22 bg-inverse/42 text-inverse-foreground backdrop-blur-xl dark:border-foreground/20 dark:bg-background/42 dark:text-foreground"
                      : "border-inverse-foreground/15 bg-inverse/72 text-inverse-foreground backdrop-blur-md dark:border-foreground/15 dark:bg-background/75 dark:text-foreground",
                  )}
                >
                  {item.category}
                </span>
              ) : (
                <span />
              )}

              {item.badge ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-(--badge-radius) border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                    isGlass
                      ? "border-inverse-foreground/22 bg-inverse/42 text-inverse-foreground backdrop-blur-xl dark:border-foreground/20 dark:bg-background/42 dark:text-foreground"
                      : "border-inverse-foreground/15 bg-inverse/72 text-inverse-foreground backdrop-blur-md dark:border-foreground/15 dark:bg-background/75 dark:text-foreground",
                  )}
                >
                  <Sparkles className="size-3 text-primary" />
                  {item.badge}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-line bg-muted/35 px-4 py-3">
          <div className="flex items-center gap-2">
            {item.category ? <Badge variant="secondary">{item.category}</Badge> : null}
            {item.meta ? <span className="font-mono text-xs text-muted-foreground">{item.meta}</span> : null}
          </div>
          {item.badge ? <Badge variant="outline">{item.badge}</Badge> : null}
        </div>
      )}

      {/* Clean typographic footer on 100% solid `bg-card` */}
      <div className="relative z-10 flex flex-1 flex-col gap-3.5 bg-card surface-card p-4 sm:p-5">
        <div className="space-y-1">
          {item.meta && item.image ? (
            <p className="font-mono text-[11px] tracking-wide text-muted-foreground">{item.meta}</p>
          ) : null}
          <h3 className="font-display text-base font-semibold tracking-tight text-card-foreground sm:text-lg">
            {item.title}
          </h3>
          {item.subtitle ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.subtitle}</p>
          ) : null}
        </div>

        {item.content ? <div className="text-sm text-card-foreground">{item.content}</div> : null}
        {children}

        {item.stats && item.stats.length > 0 ? (
          <dl className="mt-auto grid grid-cols-3 divide-x divide-line border-t border-line pt-3">
            {item.stats.slice(0, 3).map((stat, idx) => (
              <div key={stat.label} className={cn("flex flex-col gap-0.5", idx > 0 && "pl-3", idx < 2 && "pr-2")}>
                <dt className="truncate font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {stat.label}
                </dt>
                <dd className="truncate font-mono text-xs font-semibold text-card-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {onSelect ? (
          <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-3">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-(--button-radius) text-xs font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Check className="size-3.5" />
              <span>{actionLabel ?? "Pick card"}</span>
            </button>
            {shortcutHint ? <Kbd>{shortcutHint}</Kbd> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

// ── Internal Draggable Versus Card ───────────────────────────────────────────

interface VersusCardSlotProps {
  readonly item: DuelItem;
  readonly side: "left" | "right";
  readonly onDragXChange: (x: number) => void;
  readonly opposingDragX: MotionValue<number>;
  readonly reduced: boolean;
  readonly onPick: () => void;
  readonly onPass: () => void;
}

function VersusCardSlot({ item, side, onDragXChange, opposingDragX, reduced, onPick, onPass }: VersusCardSlotProps) {
  const m = useMotionPreset();
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const localX = useMotionValue(0);
  const committedRef = React.useRef(false);
  const suppressClickUntilRef = React.useRef(0);
  const [dragging, setDragging] = React.useState(false);

  const gestureRef = React.useRef<{
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    axis: "pending" | "horizontal" | "vertical";
    moved: boolean;
    samples: VelocitySample[];
  } | null>(null);

  React.useEffect(() => {
    const unsub = localX.on("change", (v) => {
      if (!committedRef.current) onDragXChange(v);
    });
    return () => {
      unsub();
      onDragXChange(0);
    };
  }, [localX, onDragXChange]);

  // Smooth tilt (-13deg..+13deg) and subtle lift while dragging
  const rotate = useTransform(localX, [-220, 0, 220], [-13, 0, 13]);
  const selfLift = useTransform(localX, [-160, 0, 160], [1.02, 1, 1.02]);
  const dragIntensity = useTransform(localX, (value) => Math.min(1, Math.abs(value) / SWIPE_THRESHOLD));

  // Scale opposing card down cleanly (0.94) and dim softly when the other card is dragged
  const opposingScale = useTransform(opposingDragX, [-160, 0, 160], [0.94, 1, 0.94]);
  const opposingOpacity = useTransform(opposingDragX, [-160, 0, 160], [0.64, 1, 0.64]);

  // Live angled stamps: drag outward = PICK, drag inward = PASS
  const pickOpacity = useTransform(
    localX,
    side === "left" ? [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.22, 0] : [0, SWIPE_THRESHOLD * 0.22, SWIPE_THRESHOLD],
    side === "left" ? [1, 0, 0] : [0, 0, 1],
  );
  const pickScale = useTransform(
    localX,
    side === "left" ? [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.22] : [SWIPE_THRESHOLD * 0.22, SWIPE_THRESHOLD],
    side === "left" ? [1, 0.72] : [0.72, 1],
  );

  const passOpacity = useTransform(
    localX,
    side === "left" ? [0, SWIPE_THRESHOLD * 0.22, SWIPE_THRESHOLD] : [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.22, 0],
    side === "left" ? [0, 0, 1] : [1, 0, 0],
  );
  const passScale = useTransform(
    localX,
    side === "left" ? [SWIPE_THRESHOLD * 0.22, SWIPE_THRESHOLD] : [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.22],
    side === "left" ? [0.72, 1] : [1, 0.72],
  );

  const snapBack = React.useCallback(() => {
    if (reduced) {
      localX.set(0);
      onDragXChange(0);
    } else {
      animate(localX, 0, { type: "spring", stiffness: 420, damping: 32 });
    }
  }, [localX, onDragXChange, reduced]);

  const finishPointer = React.useCallback(
    (pointerId: number, cancelled: boolean) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== pointerId) return;
      gestureRef.current = null;
      setDragging(false);

      if (g.axis !== "horizontal") return;
      suppressClickUntilRef.current = performance.now() + 200;

      if (cancelled || committedRef.current) {
        snapBack();
        return;
      }

      const dx = localX.get();
      const { vx } = computeVelocity(g.samples);
      const swipedOutward =
        side === "left"
          ? dx < -SWIPE_THRESHOLD || (vx < -VELOCITY_THRESHOLD && dx < -24)
          : dx > SWIPE_THRESHOLD || (vx > VELOCITY_THRESHOLD && dx > 24);
      const swipedInward =
        side === "left"
          ? dx > SWIPE_THRESHOLD || (vx > VELOCITY_THRESHOLD && dx > 24)
          : dx < -SWIPE_THRESHOLD || (vx < -VELOCITY_THRESHOLD && dx < -24);

      if (swipedOutward) {
        committedRef.current = true;
        onDragXChange(0);
        onPick();
      } else if (swipedInward) {
        committedRef.current = true;
        onDragXChange(0);
        onPass();
      } else {
        snapBack();
      }
    },
    [localX, onDragXChange, onPass, onPick, side, snapBack],
  );

  // Guard horizontal touch swipes from native browser scroll / edge-back cancellation while keeping vertical page scroll intact.
  React.useEffect(() => {
    const el = cardRef.current;
    if (!el || reduced) return;
    const onTouchMove = (event: TouchEvent) => {
      const g = gestureRef.current;
      if (!g || g.pointerType !== "touch") return;
      if (g.axis === "horizontal") {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;
      if (Math.abs(dx) >= 6 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        if (event.cancelable) event.preventDefault();
      }
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, [reduced]);

  React.useEffect(() => {
    const onWindowUp = (e: PointerEvent) => finishPointer(e.pointerId, e.type === "pointercancel");
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);
    return () => {
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowUp);
    };
  }, [finishPointer]);

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (reduced || committedRef.current || event.button !== 0) return;
    if ((event.target as Element).closest("button, a")) return;
    gestureRef.current = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      axis: "pending",
      moved: false,
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
    };
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId || committedRef.current) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);

    if (g.axis === "pending") {
      if (Math.max(ax, ay) < DRAG_LOCK_DISTANCE) return;
      if (ax > ay * 1.15) {
        g.axis = "horizontal";
        g.moved = true;
        setDragging(true);
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch {
          // Synthetic environments without pointer capture.
        }
      } else {
        g.axis = "vertical";
        gestureRef.current = null;
        return;
      }
    }

    if (g.axis !== "horizontal") return;
    g.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    if (g.samples.length > 16) g.samples.shift();
    localX.set(dx);
  };

  return (
    <motion.div
      data-slot="duel-versus-slot"
      data-side={side}
      style={reduced ? undefined : { scale: opposingScale, opacity: opposingOpacity }}
      className="relative h-full min-w-0"
    >
      <motion.div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e.pointerId, false)}
        onPointerCancel={(e) => finishPointer(e.pointerId, true)}
        onClick={() => {
          if (committedRef.current) return;
          if (performance.now() < suppressClickUntilRef.current) return;
          committedRef.current = true;
          onPick();
        }}
        whileHover={reduced || dragging ? undefined : { y: -Math.max(3, m.lift) }}
        style={reduced ? undefined : { x: localX, rotate, scale: selfLift }}
        className={cn(
          "relative h-full touch-pan-y select-none",
          !reduced && (dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
      >
        <SwipeStamp
          label="PICK"
          tone="pick"
          position={side === "left" ? "top-right" : "top-left"}
          opacity={pickOpacity}
          scale={pickScale}
        />
        <SwipeStamp
          label="PASS"
          tone="pass"
          position={side === "left" ? "top-left" : "top-right"}
          opacity={passOpacity}
          scale={passScale}
        />
        <DuelCard
          item={item}
          side={side}
          dragIntensity={dragIntensity}
          shortcutHint={side === "left" ? "←" : "→"}
          actionLabel={side === "left" ? "Pick left" : "Pick right"}
          onSelect={() => {
            if (committedRef.current) return;
            committedRef.current = true;
            onPick();
          }}
        />
      </motion.div>
    </motion.div>
  );
}

// ── Reactive Center VS Medallion ─────────────────────────────────────────────

interface VersusMedallionProps {
  readonly leftDragX: MotionValue<number>;
  readonly rightDragX: MotionValue<number>;
  readonly resolvedEffect: ComponentEffect;
  readonly reduced: boolean;
}

function VersusMedallion({ leftDragX, rightDragX, resolvedEffect, reduced }: VersusMedallionProps) {
  // Combined horizontal signal always points toward the dragged winner:
  // left card dragged left (-) OR right card dragged left (-) => negative (left winner)
  // right card dragged right (+) OR left card dragged right (+) => positive (right winner)
  const combinedX = useTransform([leftDragX, rightDragX], ([lx, rx]: number[]) => (lx ?? 0) + (rx ?? 0));

  const vsOpacity = useTransform(combinedX, [-46, -14, 0, 14, 46], [0, 1, 1, 1, 0]);
  const leftArrowOpacity = useTransform(combinedX, [-68, -18, 0], [1, 0, 0]);
  const rightArrowOpacity = useTransform(combinedX, [0, 18, 68], [0, 0, 1]);
  const medallionScale = useTransform(combinedX, [-110, 0, 110], [1.14, 1, 1.14]);
  const medallionShiftX = useTransform(combinedX, [-120, 0, 120], [-7, 0, 7]);
  const activeRingOpacity = useTransform(combinedX, [-80, -14, 0, 14, 80], [1, 0, 0, 0, 1]);

  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none z-30 flex items-center justify-center md:absolute md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2"
    >
      <motion.div
        data-slot="duel-vs-medallion"
        style={reduced ? undefined : { scale: medallionScale, x: medallionShiftX }}
        className={cn(
          "relative flex size-11 items-center justify-center rounded-full border font-mono text-xs font-black tracking-widest shadow-overlay",
          isGlass
            ? "border-foreground/18 bg-surface-overlay/72 surface-overlay text-foreground backdrop-blur-xl shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_20%,transparent),var(--surface-overlay-shadow)]"
            : "border-line bg-card surface-card text-foreground",
        )}
      >
        {/* Dynamic active winner halo when dragging */}
        <motion.div
          style={reduced ? { opacity: 0 } : { opacity: activeRingOpacity }}
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full border border-primary/80",
            isAfterglow
              ? "shadow-[0_0_24px_-2px_color-mix(in_oklab,var(--primary)_72%,transparent)]"
              : "shadow-[0_0_14px_-4px_color-mix(in_oklab,var(--primary)_45%,transparent)]",
          )}
        />

        <motion.span style={reduced ? undefined : { opacity: vsOpacity }} className="relative z-10">
          VS
        </motion.span>

        <motion.span
          style={reduced ? { opacity: 0 } : { opacity: leftArrowOpacity }}
          className="absolute inset-0 z-10 flex items-center justify-center text-primary"
        >
          <ArrowLeft className="size-4" />
        </motion.span>

        <motion.span
          style={reduced ? { opacity: 0 } : { opacity: rightArrowOpacity }}
          className="absolute inset-0 z-10 flex items-center justify-center text-primary"
        >
          <ArrowRight className="size-4" />
        </motion.span>
      </motion.div>
    </div>
  );
}

// ── Internal Versus Stage ────────────────────────────────────────────────────

function VersusStage() {
  const { currentPair, roundIndex, lastAction, choose, resolvedEffect, variant } = useDuel();
  const m = useMotionPreset();
  const leftDragX = useMotionValue(0);
  const rightDragX = useMotionValue(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset drag offsets on round change
  React.useEffect(() => {
    leftDragX.set(0);
    rightDragX.set(0);
  }, [roundIndex, currentPair?.[0].id, currentPair?.[1].id, leftDragX, rightDragX]);

  const stageVariants = React.useMemo(
    () => ({
      hidden: m.reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: m.reduced ? m.transition.fast : m.spring.soft,
      },
      exit: (cue: DuelActionCue | null) => {
        if (m.reduced) return { opacity: 0, transition: m.transition.fast };
        const outcome = cue?.outcome;
        if (outcome === "left" || outcome === "right") {
          return {
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        return { opacity: 0, transition: m.transition.exit };
      },
    }),
    [m],
  );

  const sideCardVariants = React.useCallback(
    (side: "left" | "right") => ({
      hidden: m.reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: m.reduced ? m.transition.fast : m.spring.soft,
      },
      exit: (cue: DuelActionCue | null) => {
        if (m.reduced) return { opacity: 0, transition: m.transition.fast };
        const outcome = cue?.outcome;
        if (outcome === side) {
          return {
            x: side === "left" ? -340 : 340,
            y: -26,
            rotate: side === "left" ? -14 : 14,
            scale: 1.04,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        if (outcome === "tie") {
          return {
            y: -110,
            scale: 0.96,
            opacity: 0,
            transition: { duration: Math.max(0.22, m.duration.base), ease: m.ease.exit },
          };
        }
        if (outcome === "skip") {
          return {
            y: 36,
            scale: 0.94,
            opacity: 0,
            transition: m.transition.exit,
          };
        }
        return {
          y: 20,
          scale: 0.92,
          opacity: 0,
          transition: m.transition.exit,
        };
      },
    }),
    [m],
  );

  const leftVariants = React.useMemo(() => sideCardVariants("left"), [sideCardVariants]);
  const rightVariants = React.useMemo(() => sideCardVariants("right"), [sideCardVariants]);

  const setLeftDragX = React.useCallback((v: number) => leftDragX.set(v), [leftDragX]);
  const setRightDragX = React.useCallback((v: number) => rightDragX.set(v), [rightDragX]);

  if (!currentPair) return null;
  const [leftItem, rightItem] = currentPair;
  const pairKey = `${roundIndex}-${leftItem.id}-${rightItem.id}`;

  return (
    <div
      data-slot="duel-versus-stage"
      className={cn("relative mx-auto w-full overflow-x-clip px-1 py-1", variant === "poster" && "max-w-3xl")}
    >
      <AnimatePresence mode="popLayout" initial={false} custom={lastAction}>
        <motion.div
          key={pairKey}
          custom={lastAction}
          variants={stageVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="relative grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 md:gap-7"
        >
          <motion.div custom={lastAction} variants={leftVariants} className="min-w-0">
            <VersusCardSlot
              item={leftItem}
              side="left"
              onDragXChange={setLeftDragX}
              opposingDragX={rightDragX}
              reduced={m.reduced}
              onPick={() => choose("left", "left")}
              onPass={() => choose("right", "left")}
            />
          </motion.div>

          <VersusMedallion
            leftDragX={leftDragX}
            rightDragX={rightDragX}
            resolvedEffect={resolvedEffect}
            reduced={m.reduced}
          />

          <motion.div custom={lastAction} variants={rightVariants} className="min-w-0">
            <VersusCardSlot
              item={rightItem}
              side="right"
              onDragXChange={setRightDragX}
              opposingDragX={leftDragX}
              reduced={m.reduced}
              onPick={() => choose("right", "right")}
              onPass={() => choose("left", "right")}
            />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ── Internal 3-Card Physical Tinder Stack Stage ──────────────────────────────

interface StackTopCardProps {
  readonly item: DuelItem;
  readonly onPullChange: (pull: number) => void;
  readonly reduced: boolean;
  readonly lastAction: DuelActionCue | null;
  readonly onPick: () => void;
  readonly onPass: () => void;
  readonly onStar: () => void;
}

function StackTopCard({ item, onPullChange, reduced, lastAction, onPick, onPass, onStar }: StackTopCardProps) {
  const m = useMotionPreset();
  const isPresent = useIsPresent();
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  // Each card owns its own MotionValues so an exiting card flies smoothly from its exact release point
  // and NEVER collides with or teleports behind the next card's drag state.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const committedRef = React.useRef(false);
  const [dragging, setDragging] = React.useState(false);

  const gestureRef = React.useRef<{
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    mode: "pending" | "dragging";
    samples: VelocitySample[];
  } | null>(null);

  const rotate = useTransform(x, [-240, 0, 240], [-15, 0, 15]);
  const dragIntensity = useTransform([x, y], ([xv, yv]: number[]) => {
    const dist = Math.hypot(xv ?? 0, Math.min(0, yv ?? 0));
    return Math.min(1, dist / SWIPE_THRESHOLD);
  });

  const pickOpacity = useTransform(x, [0, SWIPE_THRESHOLD * 0.2, SWIPE_THRESHOLD], [0, 0, 1]);
  const pickScale = useTransform(x, [SWIPE_THRESHOLD * 0.2, SWIPE_THRESHOLD], [0.74, 1]);

  const passOpacity = useTransform(x, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.2, 0], [1, 0, 0]);
  const passScale = useTransform(x, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.2], [1, 0.74]);

  const starOpacity = useTransform(y, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.2, 0], [1, 0, 0]);
  const starScale = useTransform(y, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.2], [1, 0.74]);

  React.useEffect(() => {
    const updatePull = () => {
      if (committedRef.current) return;
      const dist = Math.hypot(x.get(), Math.min(0, y.get()));
      onPullChange(Math.min(1, dist / SWIPE_THRESHOLD));
    };
    const unsubX = x.on("change", updatePull);
    const unsubY = y.on("change", updatePull);
    return () => {
      unsubX();
      unsubY();
    };
  }, [x, y, onPullChange]);

  const snapBack = React.useCallback(() => {
    if (reduced) {
      x.set(0);
      y.set(0);
      onPullChange(0);
    } else {
      animate(x, 0, { type: "spring", stiffness: 420, damping: 32 });
      animate(y, 0, { type: "spring", stiffness: 420, damping: 32 });
    }
  }, [x, y, onPullChange, reduced]);

  const finishPointer = React.useCallback(
    (pointerId: number, cancelled: boolean) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== pointerId) return;
      gestureRef.current = null;
      setDragging(false);

      if (g.mode !== "dragging") return;
      if (cancelled || committedRef.current) {
        snapBack();
        return;
      }

      const dx = x.get();
      const dy = y.get();
      const { vx, vy } = computeVelocity(g.samples);
      const horizontalDominant = Math.abs(dx) >= Math.abs(dy) || Math.abs(vx) >= Math.abs(vy);

      if (dx > SWIPE_THRESHOLD || (vx > VELOCITY_THRESHOLD && dx > 24 && horizontalDominant)) {
        committedRef.current = true;
        onPullChange(1);
        onPick();
      } else if (dx < -SWIPE_THRESHOLD || (vx < -VELOCITY_THRESHOLD && dx < -24 && horizontalDominant)) {
        committedRef.current = true;
        onPullChange(1);
        onPass();
      } else if (dy < -SWIPE_THRESHOLD || (vy < -VELOCITY_THRESHOLD && dy < -24 && !horizontalDominant)) {
        committedRef.current = true;
        onPullChange(1);
        onStar();
      } else {
        snapBack();
      }
    },
    [x, y, onPass, onPick, onPullChange, onStar, snapBack],
  );

  // On touchscreens, allow downward finger motion to scroll the page naturally while locking
  // left/right/upward swipes so the browser never cancels the card gesture.
  React.useEffect(() => {
    const el = cardRef.current;
    if (!el || reduced) return;
    const onTouchMove = (event: TouchEvent) => {
      const g = gestureRef.current;
      if (!g || g.pointerType !== "touch") return;
      if (g.mode === "dragging") {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;
      // Downward scroll yields to browser; left/right/upward locks card swipe.
      if (Math.abs(dx) >= 6 || dy <= -8) {
        if (!(dy > 6 && dy > Math.abs(dx) * 1.25) && event.cancelable) {
          event.preventDefault();
        }
      }
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, [reduced]);

  React.useEffect(() => {
    const onWindowUp = (e: PointerEvent) => finishPointer(e.pointerId, e.type === "pointercancel");
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);
    return () => {
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowUp);
    };
  }, [finishPointer]);

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (reduced || committedRef.current || event.button !== 0) return;
    if ((event.target as Element).closest("button, a")) return;
    gestureRef.current = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      mode: "pending",
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
    };
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId || committedRef.current) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const dist = Math.hypot(dx, dy);

    if (g.mode === "pending") {
      const threshold = g.pointerType === "touch" ? DRAG_LOCK_DISTANCE : 4;
      if (dist < threshold) return;
      // On touch, a predominantly downward drag scrolls the page instead of trapping the user.
      if (g.pointerType === "touch" && dy > 0 && dy > Math.abs(dx) * 1.25) {
        gestureRef.current = null;
        return;
      }
      g.mode = "dragging";
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // Synthetic environments without pointer capture.
      }
    }

    g.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    if (g.samples.length > 16) g.samples.shift();
    x.set(dx);
    // Damped downward motion keeps the card feeling grounded while upward SUPER swipes feel crisp.
    y.set(dy > 0 ? dy * 0.25 : dy * 0.78);
  };

  const stackCardVariants = React.useMemo(
    () => ({
      hidden: reduced ? { opacity: 0 } : { scale: 0.95, y: 12, rotate: -2, opacity: 0.94 },
      visible: {
        scale: 1,
        y: 0,
        rotate: 0,
        opacity: 1,
        transition: reduced ? m.transition.fast : m.spring.soft,
      },
      exit: (cue: DuelActionCue | null) => {
        if (reduced) return { opacity: 0, transition: m.transition.fast };
        const outcome = cue?.outcome;
        if (outcome === "right") {
          return {
            x: 520,
            y: -28,
            rotate: 22,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        if (outcome === "left") {
          return {
            x: -520,
            y: 24,
            rotate: -22,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        if (outcome === "tie") {
          return {
            x: 0,
            y: -460,
            rotate: -4,
            scale: 1.04,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        return {
          y: 44,
          scale: 0.92,
          opacity: 0,
          transition: m.transition.exit,
        };
      },
    }),
    [reduced, m],
  );

  return (
    <motion.div
      ref={cardRef}
      data-slot="duel-stack-top"
      custom={lastAction}
      variants={stackCardVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e.pointerId, false)}
      onPointerCancel={(e) => finishPointer(e.pointerId, true)}
      style={reduced ? undefined : { x, y, rotate }}
      className={cn(
        "relative z-30 h-full w-full touch-pan-y select-none",
        !reduced && (dragging ? "cursor-grabbing" : "cursor-grab"),
        (!isPresent || committedRef.current) && "pointer-events-none z-40",
      )}
    >
      <SwipeStamp label="PICK" tone="pick" position="top-left" opacity={pickOpacity} scale={pickScale} />
      <SwipeStamp label="PASS" tone="pass" position="top-right" opacity={passOpacity} scale={passScale} />
      <SwipeStamp label="SUPER" tone="star" position="top-center" opacity={starOpacity} scale={starScale} />
      <DuelCard item={item} dragIntensity={dragIntensity} />
    </motion.div>
  );
}

function StackStage() {
  const { stackQueue, roundIndex, lastAction, choose, variant } = useDuel();
  const m = useMotionPreset();
  const deckPull = useMotionValue(0);

  const secondScale = useTransform(deckPull, [0, 1], [0.95, 1]);
  const secondY = useTransform(deckPull, [0, 1], [12, 0]);
  const secondRotate = useTransform(deckPull, [0, 1], [-2, 0]);

  const thirdScale = useTransform(deckPull, [0, 1], [0.9, 0.95]);
  const thirdY = useTransform(deckPull, [0, 1], [22, 12]);
  const thirdRotate = useTransform(deckPull, [0, 1], [2, -2]);

  const handlePullChange = React.useCallback((pull: number) => deckPull.set(pull), [deckPull]);

  // Reset depth pull cleanly when the next top card mounts (does NOT touch the exiting card's own MotionValues).
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset depth pull on round change
  React.useEffect(() => {
    deckPull.set(0);
  }, [roundIndex, stackQueue[0]?.id, deckPull]);

  if (stackQueue.length === 0) return null;

  const topCard = stackQueue[0];
  const secondCard = stackQueue[1];
  const thirdCard = stackQueue[2];

  const widthClass = variant === "poster" ? "max-w-[360px]" : variant === "compact" ? "max-w-lg" : "max-w-md";

  return (
    <div data-slot="duel-stack-stage" className="relative mx-auto w-full overflow-x-clip px-2 pt-2 pb-8">
      <div className={cn("relative mx-auto w-full", widthClass)}>
        {/* Depth card #3 — scale 0.90, peek 22px, subtle +2deg fan tilt */}
        {thirdCard ? (
          <motion.div
            key={`depth-3-${thirdCard.id}`}
            aria-hidden="true"
            data-slot="duel-stack-depth"
            data-depth="2"
            style={m.reduced ? { scale: 0.9, y: 22, rotate: 2 } : { scale: thirdScale, y: thirdY, rotate: thirdRotate }}
            className="pointer-events-none absolute inset-0 z-10 origin-bottom opacity-72"
          >
            <DuelCard item={thirdCard} className="h-full" />
          </motion.div>
        ) : null}

        {/* Depth card #2 — scale 0.95, peek 12px, subtle -2deg fan tilt */}
        {secondCard ? (
          <motion.div
            key={`depth-2-${secondCard.id}`}
            aria-hidden="true"
            data-slot="duel-stack-depth"
            data-depth="1"
            style={
              m.reduced ? { scale: 0.95, y: 12, rotate: -2 } : { scale: secondScale, y: secondY, rotate: secondRotate }
            }
            className="pointer-events-none absolute inset-0 z-20 origin-bottom opacity-90"
          >
            <DuelCard item={secondCard} className="h-full" />
          </motion.div>
        ) : null}

        {/* Active interactive top card */}
        <AnimatePresence mode="popLayout" initial={false} custom={lastAction}>
          {topCard ? (
            <StackTopCard
              key={`${roundIndex}-${topCard.id}`}
              item={topCard}
              onPullChange={handlePullChange}
              reduced={m.reduced}
              lastAction={lastAction}
              onPick={() => choose("right")}
              onPass={() => choose("left")}
              onStar={() => choose("tie")}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── DuelDeck ─────────────────────────────────────────────────────────────────

export interface DuelDeckProps extends React.ComponentProps<"div"> {
  /** Custom fallback rendered when a session has completed instead of `<DuelSummary />`. */
  readonly completeFallback?: React.ReactNode;
}

export function DuelDeck({ completeFallback, className, ...props }: DuelDeckProps) {
  const { layout, isComplete } = useDuel();

  if (isComplete) {
    return (
      <div data-slot="duel-deck" data-state="complete" className={cn("w-full", className)} {...props}>
        {completeFallback ?? <DuelSummary />}
      </div>
    );
  }

  return (
    <div data-slot="duel-deck" data-layout={layout} className={cn("w-full", className)} {...props}>
      {layout === "stack" ? <StackStage /> : <VersusStage />}
    </div>
  );
}

// ── DuelControls (Refined Floating Circular Action Dock) ─────────────────────

export interface DuelControlsProps extends React.ComponentProps<"div"> {
  /** Show the minimalist keyboard shortcut hints below the circular dock. Default `true`. */
  readonly showShortcuts?: boolean;
}

export function DuelControls({ showShortcuts = true, className, ...props }: DuelControlsProps) {
  const { layout, isComplete, canUndo, resolvedEffect, choose, undo } = useDuel();
  const m = useMotionPreset();

  if (isComplete) return null;

  const isStack = layout === "stack";
  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";

  const hoverSpring = m.reduced ? undefined : { scale: 1.08, y: -2 };
  const tapSpring = m.reduced ? undefined : { scale: 0.92 };

  return (
    <div
      data-slot="duel-controls"
      data-layout={layout}
      className={cn("flex flex-col items-center gap-2.5", className)}
      {...props}
    >
      {/* Floating circular action dock — crisp solid `bg-card` by default, frosted glass only under `glass` */}
      <div
        data-slot="duel-controls-dock"
        className={cn(
          "inline-flex items-center gap-2.5 rounded-full border px-3.5 py-2 transition-[border-color,box-shadow] duration-base sm:gap-3 sm:px-4",
          isGlass
            ? "border-foreground/15 bg-surface-overlay/65 surface-overlay backdrop-blur-xl shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_18%,transparent),var(--surface-overlay-shadow)]"
            : "border-line bg-card surface-card shadow-overlay",
          isAfterglow &&
            "hover:border-primary/45 hover:shadow-[0_0_24px_-10px_color-mix(in_oklab,var(--primary)_42%,transparent)]",
        )}
      >
        {/* Left action: Pass (stack) or Pick Left (versus) */}
        <motion.button
          type="button"
          aria-label={isStack ? "Pass (Left arrow)" : "Pick left card (Left arrow)"}
          title={isStack ? "Pass (←)" : "Pick left (←)"}
          onClick={() => choose("left", "left")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-destructive/30 bg-destructive/10 text-destructive hover:border-destructive/50 hover:bg-destructive/18"
              : "border-primary/30 bg-primary/10 text-primary hover:border-primary/50 hover:bg-primary/18",
          )}
        >
          {isStack ? <X className="size-5" /> : <ArrowLeft className="size-5" />}
        </motion.button>

        {/* Undo */}
        <motion.button
          type="button"
          aria-label="Undo last choice (Z)"
          title="Undo (Z)"
          disabled={!canUndo}
          onClick={undo}
          whileHover={canUndo ? hoverSpring : undefined}
          whileTap={canUndo ? tapSpring : undefined}
          transition={m.spring.snappy}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-line bg-background/70 text-muted-foreground transition-colors outline-none hover:border-line-strong hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35"
        >
          <RotateCcw className="size-4" />
        </motion.button>

        {/* Super (stack) or Tie (versus) */}
        <motion.button
          type="button"
          aria-label={isStack ? "Super pick (Up arrow)" : "Call it a tie (Up arrow)"}
          title={isStack ? "Super (↑)" : "Tie (↑)"}
          onClick={() => choose("tie")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-info/30 bg-info/10 text-info hover:border-info/50 hover:bg-info/18"
              : "border-warning/35 bg-warning/12 text-warning-ink hover:border-warning/55 hover:bg-warning/20 dark:text-warning",
          )}
        >
          {isStack ? <Sparkles className="size-5" /> : <Equal className="size-5" />}
        </motion.button>

        {/* Right action: Pick (stack) or Pick Right (versus) */}
        <motion.button
          type="button"
          aria-label={isStack ? "Pick card (Right arrow)" : "Pick right card (Right arrow)"}
          title={isStack ? "Pick (→)" : "Pick right (→)"}
          onClick={() => choose("right", "right")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-success/30 bg-success/10 text-success hover:border-success/50 hover:bg-success/18"
              : "border-primary/30 bg-primary/10 text-primary hover:border-primary/50 hover:bg-primary/18",
          )}
        >
          {isStack ? <Heart className="size-5" /> : <ArrowRight className="size-5" />}
        </motion.button>
      </div>

      {/* Crisp minimalist shortcut legend (desktop / fine pointers) */}
      {showShortcuts ? (
        <div
          aria-hidden="true"
          className="hidden flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] text-muted-foreground sm:flex pointer-coarse:hidden"
        >
          <span className="inline-flex items-center gap-1">
            <Kbd>←</Kbd>
            <span>{isStack ? "Pass" : "Left"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>↑</Kbd>
            <span>{isStack ? "Super" : "Tie"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>→</Kbd>
            <span>{isStack ? "Pick" : "Right"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>Z</Kbd>
            <span>Undo</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

// ── DuelSummary (End-of-deck ELO Podium) ─────────────────────────────────────

export interface DuelSummaryProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Heading rendered above the podium. Default `"Final podium"`. */
  readonly title?: React.ReactNode;
  /** Label for the replay button. Default `"Play again"`. */
  readonly replayLabel?: string;
}

export function DuelSummary({
  title = "Final podium",
  replayLabel = "Play again",
  className,
  ...props
}: DuelSummaryProps) {
  const { rankings, votes, canUndo, resolvedEffect, reset, undo } = useDuel();
  const m = useMotionPreset();
  const podium = rankings.slice(0, 3);
  const runnerUps = rankings.slice(3);

  const isDither = resolvedEffect === "dither" || resolvedEffect === "dot";
  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";

  const podiumIcons = [Crown, Trophy, Medal] as const;

  return (
    <section
      data-slot="duel-summary"
      className={cn(
        "w-full rounded-(--card-radius) border border-line bg-card surface-card p-5 text-card-foreground shadow-(--card-shadow) sm:p-6",
        className,
      )}
      {...props}
    >
      <motion.div
        initial={m.reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={m.reduced ? m.transition.fast : m.spring.soft}
        className="flex w-full flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="size-4 text-primary" />
              <h3 className="text-base font-semibold tracking-tight text-card-foreground sm:text-lg">{title}</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Ranked across {votes.length} {votes.length === 1 ? "decision" : "decisions"} by live ELO score.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canUndo ? (
              <Button type="button" variant="outline" size="sm" onClick={undo}>
                <RotateCcw className="size-3.5" />
                Undo last
              </Button>
            ) : null}
            <Button type="button" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" />
              {replayLabel}
            </Button>
          </div>
        </div>

        {/* Top-3 Podium Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {podium.map((entry, idx) => {
            const RankIcon = podiumIcons[idx] ?? Medal;
            const isChampion = idx === 0;
            return (
              <motion.div
                key={entry.item.id}
                initial={m.reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={m.reduced ? m.transition.fast : { ...m.spring.snappy, delay: m.delay(idx) }}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-(--card-radius) border bg-card surface-card",
                  isChampion ? "border-primary/65 ring-1 ring-primary/25" : "border-line",
                  isAfterglow &&
                    isChampion &&
                    "shadow-[0_0_26px_-6px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
                )}
              >
                {entry.item.image ? (
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-muted">
                    <DitherImage
                      src={entry.item.image}
                      alt={entry.item.title}
                      active={isDither}
                      mode="dot"
                      tone="duotone"
                      cellSize={4}
                      revealOnHover={false}
                      draggable={false}
                      onDragStart={preventNativeDrag}
                      className="pointer-events-none h-full w-full select-none rounded-none border-0"
                    />
                    <span
                      className={cn(
                        "absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-(--badge-radius) border px-2 py-0.5 font-mono text-[11px] font-bold",
                        isChampion
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : isGlass
                            ? "border-inverse-foreground/22 bg-inverse/45 text-inverse-foreground backdrop-blur-xl dark:border-foreground/20 dark:bg-background/45 dark:text-foreground"
                            : "border-inverse-foreground/15 bg-inverse/75 text-inverse-foreground backdrop-blur-sm dark:border-foreground/15 dark:bg-background/80 dark:text-foreground",
                      )}
                    >
                      <RankIcon className="size-3" />#{idx + 1}
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col gap-2 bg-card surface-card p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-card-foreground">{entry.item.title}</p>
                      {entry.item.category ? (
                        <p className="truncate text-xs text-muted-foreground">{entry.item.category}</p>
                      ) : null}
                    </div>
                    <Badge variant={isChampion ? "default" : "secondary"} className="shrink-0 font-mono">
                      {entry.elo}
                    </Badge>
                  </div>

                  <div className="mt-auto flex items-center gap-3 pt-1 font-mono text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 text-success">
                      <Flame className="size-3" />
                      {entry.wins}W
                    </span>
                    {entry.ties > 0 ? <span>{entry.ties}T</span> : null}
                    <span>{entry.losses}L</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Remaining standings */}
        {runnerUps.length > 0 ? (
          <ol className="divide-y divide-line overflow-hidden rounded-(--button-radius) border border-line bg-background/50">
            {runnerUps.map((entry, i) => (
              <li key={entry.item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">#{i + 4}</span>
                  <span className="truncate font-medium text-foreground">{entry.item.title}</span>
                  {entry.item.category ? (
                    <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                      {entry.item.category}
                    </span>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-xs">
                  <span className="text-muted-foreground">
                    {entry.wins}W · {entry.losses}L
                  </span>
                  <span className="font-semibold text-foreground">{entry.elo}</span>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </motion.div>
    </section>
  );
}

// ── Duel Root Component ──────────────────────────────────────────────────────

export interface DuelProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Candidate deck for full out-of-the-box swipe sessions. */
  readonly items?: readonly DuelItem[];
  /** Explicit pairs for `"versus"` sessions (overrides auto-generated matchups). */
  readonly pairs?: readonly DuelPair[];
  /** Low-level controlled single-round left card (or active card in `"stack"` mode). */
  readonly left?: DuelItem;
  /** Low-level controlled single-round right card. */
  readonly right?: DuelItem;
  /** Swipe interaction layout: side-by-side `"versus"` cards or 3-card `"stack"`. Default `"versus"`. */
  readonly layout?: DuelLayout;
  /** Visual card anatomy: full-bleed `"poster"`, structured `"editorial"`, or sleek `"compact"`. Default `"poster"`. */
  readonly variant?: DuelVariant;
  /** Surface material effect (`"inherit"` follows global `data-effect`). Default `"inherit"`. */
  readonly effect?: EffectProp;
  /** Maximum rounds to schedule when auto-pairing `items` in `"versus"` mode. */
  readonly maxRounds?: number;
  /** Called on every swipe, click, or keyboard decision. */
  readonly onChoose?: (outcome: DuelOutcome, meta: DuelChoiceMeta) => void;
  /** Called when a full session finishes all rounds. */
  readonly onComplete?: (summary: DuelCompletionSummary) => void;
  /** Enable keyboard shortcuts (`←`, `↑`, `→`, `Space`, `Z`). Default `true`. */
  readonly keyboard?: boolean;
  /** Show the top round/progress bar in default layout. Default `true`. */
  readonly showProgress?: boolean;
  /** Show the floating circular action controls in default layout. Default `true`. */
  readonly showControls?: boolean;
  /** Optional heading rendered in the session header. */
  readonly title?: React.ReactNode;
  /** Optional composable children (`DuelDeck`, `DuelControls`, `DuelSummary`). */
  readonly children?: React.ReactNode;
}

export function Duel({
  items,
  pairs,
  left,
  right,
  layout = "versus",
  variant = "poster",
  effect = "inherit",
  maxRounds,
  onChoose,
  onComplete,
  keyboard = true,
  showProgress = true,
  showControls = true,
  title,
  children,
  className,
  ...props
}: DuelProps) {
  const resolvedEffect = useActiveEffect(effect);
  const isControlled = Boolean(left || right);

  const deckItems = React.useMemo(() => extractUniqueItems(items, pairs), [items, pairs]);
  const scheduledPairs = React.useMemo(
    () => (pairs && pairs.length > 0 ? pairs : buildVersusPairs(deckItems, maxRounds)),
    [pairs, deckItems, maxRounds],
  );

  const totalRounds = isControlled ? 1 : layout === "stack" ? deckItems.length : scheduledPairs.length;

  const [roundIndex, setRoundIndex] = React.useState(0);
  const [scores, setScores] = React.useState<Record<string, DuelScoreBucket>>(() => createInitialScores(deckItems));
  const [votes, setVotes] = React.useState<readonly DuelVote[]>([]);
  const [history, setHistory] = React.useState<readonly DuelSessionSnapshot[]>([]);
  const [lastAction, setLastAction] = React.useState<DuelActionCue | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const seqRef = React.useRef(0);
  const layoutRef = React.useRef(layout);

  const deckSignature = React.useMemo(() => deckItems.map((i) => i.id).join("|"), [deckItems]);
  const deckSignatureRef = React.useRef(deckSignature);

  React.useEffect(() => {
    if (layoutRef.current !== layout || deckSignatureRef.current !== deckSignature) {
      layoutRef.current = layout;
      deckSignatureRef.current = deckSignature;
      setRoundIndex(0);
      setScores(createInitialScores(deckItems));
      setVotes([]);
      setHistory([]);
      setLastAction(null);
      setAnnouncement("");
    }
  }, [layout, deckSignature, deckItems]);

  const isComplete = !isControlled && totalRounds > 0 && roundIndex >= totalRounds;

  const currentPair: DuelPair | null = React.useMemo(() => {
    if (isControlled) {
      return left && right ? ([left, right] as const) : null;
    }
    if (layout !== "versus" || isComplete) return null;
    return scheduledPairs[roundIndex] ?? null;
  }, [isControlled, left, right, layout, isComplete, scheduledPairs, roundIndex]);

  const stackQueue: readonly DuelItem[] = React.useMemo(() => {
    if (isControlled) {
      return [left, right].filter((item): item is DuelItem => Boolean(item));
    }
    if (layout !== "stack" || isComplete) return [];
    return deckItems.slice(roundIndex);
  }, [isControlled, left, right, layout, isComplete, deckItems, roundIndex]);

  const rankings = React.useMemo(() => computeRankings(deckItems, scores), [deckItems, scores]);

  const choose = React.useCallback(
    (outcome: DuelOutcome, sourceSide?: "left" | "right") => {
      if (isComplete) return;

      seqRef.current += 1;
      setLastAction({ outcome, sourceSide, seq: seqRef.current });

      if (isControlled) {
        const current = left ?? right;
        onChoose?.(outcome, { left, right, current, round: roundIndex });
        setAnnouncement(
          outcome === "left"
            ? `Selected ${left?.title ?? "left card"}.`
            : outcome === "right"
              ? `Selected ${right?.title ?? "right card"}.`
              : outcome === "tie"
                ? "Marked as tie."
                : "Skipped round.",
        );
        return;
      }

      const snapshot: DuelSessionSnapshot = { roundIndex, scores, votes };
      setHistory((prev) => [...prev, snapshot]);

      let nextScores = scores;
      let nextVote: DuelVote;
      let label = "";

      if (layout === "versus" && currentPair) {
        const [a, b] = currentPair;
        nextScores = applyVersusOutcome(scores, a, b, outcome);
        nextVote = { round: roundIndex, outcome, layout, leftId: a.id, rightId: b.id };
        label =
          outcome === "left"
            ? `Picked ${a.title}.`
            : outcome === "right"
              ? `Picked ${b.title}.`
              : outcome === "tie"
                ? `Tied ${a.title} and ${b.title}.`
                : "Skipped matchup.";
        onChoose?.(outcome, { left: a, right: b, round: roundIndex });
      } else if (layout === "stack" && stackQueue[0]) {
        const current = stackQueue[0];
        nextScores = applyStackOutcome(scores, current, outcome);
        nextVote = { round: roundIndex, outcome, layout, itemId: current.id };
        label =
          outcome === "right"
            ? `Picked ${current.title}.`
            : outcome === "left"
              ? `Passed on ${current.title}.`
              : outcome === "tie"
                ? `Super picked ${current.title}.`
                : `Skipped ${current.title}.`;
        onChoose?.(outcome, { current, round: roundIndex });
      } else {
        return;
      }

      const nextVotes = [...votes, nextVote];
      const nextRound = roundIndex + 1;
      setScores(nextScores);
      setVotes(nextVotes);
      setRoundIndex(nextRound);

      if (nextRound >= totalRounds) {
        const finalRankings = computeRankings(deckItems, nextScores);
        const winner = finalRankings[0]?.item.title;
        setAnnouncement(winner ? `${label} Session complete. Top pick: ${winner}.` : `${label} Session complete.`);
        onComplete?.({ rankings: finalRankings, votes: nextVotes });
      } else {
        setAnnouncement(`${label} Round ${nextRound + 1} of ${totalRounds}.`);
      }
    },
    [
      isComplete,
      isControlled,
      left,
      right,
      onChoose,
      roundIndex,
      scores,
      votes,
      layout,
      currentPair,
      stackQueue,
      totalRounds,
      deckItems,
      onComplete,
    ],
  );

  const undo = React.useCallback(() => {
    if (isControlled || history.length === 0) return;
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setRoundIndex(prev.roundIndex);
    setScores(prev.scores);
    setVotes(prev.votes);
    setLastAction(null);
    setAnnouncement(`Undid last choice. Back to round ${prev.roundIndex + 1} of ${totalRounds}.`);
  }, [isControlled, history, totalRounds]);

  const reset = React.useCallback(() => {
    setRoundIndex(0);
    setScores(createInitialScores(deckItems));
    setVotes([]);
    setHistory([]);
    setLastAction(null);
    setAnnouncement("Session restarted.");
  }, [deckItems]);

  // Guarded keyboard shortcuts: ← (left/pass), → (right/pick), ↑ (tie/super), Space (skip), Z (undo)
  React.useEffect(() => {
    if (!keyboard) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (event.key === "ArrowLeft" && !isComplete) {
        event.preventDefault();
        choose("left", "left");
      } else if (event.key === "ArrowRight" && !isComplete) {
        event.preventDefault();
        choose("right", "right");
      } else if (event.key === "ArrowUp" && !isComplete) {
        event.preventDefault();
        choose("tie");
      } else if (event.code === "Space" && !isComplete) {
        if (event.target instanceof HTMLElement && event.target.closest("button, a, [role='button']")) return;
        event.preventDefault();
        choose("skip");
      } else if (event.key.toLowerCase() === "z" && history.length > 0) {
        event.preventDefault();
        undo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [keyboard, isComplete, choose, undo, history.length]);

  const progress =
    totalRounds > 0 ? Math.min(100, Math.round((Math.min(roundIndex, totalRounds) / totalRounds) * 100)) : 0;

  const contextValue = React.useMemo<DuelContextValue>(
    () => ({
      layout,
      variant,
      effect,
      resolvedEffect,
      isControlled,
      isComplete,
      roundIndex,
      totalRounds,
      progress,
      currentPair,
      stackQueue,
      votes,
      rankings,
      canUndo: !isControlled && history.length > 0,
      lastAction,
      announcement,
      choose,
      undo,
      reset,
    }),
    [
      layout,
      variant,
      effect,
      resolvedEffect,
      isControlled,
      isComplete,
      roundIndex,
      totalRounds,
      progress,
      currentPair,
      stackQueue,
      votes,
      rankings,
      history.length,
      lastAction,
      announcement,
      choose,
      undo,
      reset,
    ],
  );

  const leader = rankings[0];

  return (
    <DuelContext.Provider value={contextValue}>
      <section
        data-slot="duel"
        data-layout={layout}
        data-variant={variant}
        data-effect={resolvedEffect}
        className={cn("flex w-full flex-col gap-5", className)}
        {...props}
      >
        {/* Polite screen-reader announcements */}
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </div>

        {children ?? (
          <>
            {/* Session header + live progress bar */}
            {showProgress && !isControlled ? (
              <div data-slot="duel-header" className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-7 items-center justify-center rounded-(--button-radius) border border-line bg-card surface-card text-primary">
                      {layout === "stack" ? <Flame className="size-4" /> : <Swords className="size-4" />}
                    </span>
                    <div className="flex items-baseline gap-2">
                      {title ? (
                        <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
                      ) : (
                        <h2 className="text-sm font-semibold tracking-tight text-foreground">
                          {layout === "stack" ? "Swipe deck" : "Head-to-head duel"}
                        </h2>
                      )}
                      <span className="font-mono text-xs text-muted-foreground">
                        {isComplete
                          ? `${totalRounds}/${totalRounds} complete`
                          : `${layout === "stack" ? "Card" : "Round"} ${Math.min(roundIndex + 1, totalRounds)} / ${totalRounds}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {leader && votes.length > 0 ? (
                      <Badge variant="secondary" className="gap-1 font-mono text-[11px]">
                        <ArrowUp className="size-3 text-success" />
                        {leader.item.title} · {leader.elo}
                      </Badge>
                    ) : (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {layout === "stack" ? "Drag right to pick · left to pass" : "Drag a card or tap to pick"}
                      </span>
                    )}
                  </div>
                </div>

                <Progress
                  value={progress}
                  aria-label="Duel progress"
                  className={cn("h-1.5", resolvedEffect === "glass" && "bg-foreground/12")}
                />
              </div>
            ) : null}

            <DuelDeck />
            {showControls ? <DuelControls /> : null}
          </>
        )}
      </section>
    </DuelContext.Provider>
  );
}
