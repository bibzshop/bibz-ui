"use client";

/**
 * Duel — Tinder-style swipe comparison block with two physical drag modes
 * (`"versus"` dual side-by-side swipe cards and `"stack"` 3-card layered stack),
 * live slanted drag stamps, ELO & win-tally podium summary, keyboard shortcuts,
 * undo history, and first-class Bibz material effects (`glass`, `dither`,
 * `afterglow`, `grainient`, `shimmer`, `dot`).
 *
 * Works out of the box with `<Duel />` or a custom `items` / `pairs` list, or in
 * low-level controlled single-round mode via `left`, `right`, and `onChoose`.
 * Composable parts: `Duel`, `DuelDeck`, `DuelCard`, `DuelControls`, `DuelSummary`, `useDuel`.
 */
import { AnimatePresence, type MotionValue, motion, type PanInfo, useMotionValue, useTransform } from "motion/react";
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
  SkipForward,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Undo2,
  X,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import {
  type ComponentEffect,
  cn,
  type EffectProp,
  effectClass,
  effectProps,
  useActiveEffect,
} from "@/registry/core/lib/utils";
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

// ── Default Built-in Artwork & Items (zero network calls) ────────────────────

const toSvgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const DEFAULT_DUEL_ITEMS: readonly DuelItem[] = [
  {
    id: "pavilion-01",
    title: "Solstice Pavilion",
    subtitle: "Cast-in-place board-formed concrete gallery overlooking a basalt tidal basin.",
    category: "Architecture",
    badge: "2026 Shortlist",
    meta: "Kyoto · 420 m²",
    stats: [
      { label: "Daylight", value: "94%" },
      { label: "Carbon", value: "−38%" },
      { label: "Acoustics", value: "0.7s" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(222 38% 14%)"/>
          <stop offset="56%" stop-color="hsl(24 58% 42%)"/>
          <stop offset="100%" stop-color="hsl(38 88% 72%)"/>
        </linearGradient>
        <linearGradient id="c1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(220 18% 26%)"/>
          <stop offset="100%" stop-color="hsl(222 28% 10%)"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g1)"/>
      <circle cx="480" cy="116" r="54" fill="hsl(44 96% 86%)" opacity="0.92"/>
      <path d="M0 300 H640 V400 H0 Z" fill="hsl(222 32% 11%)"/>
      <path d="M84 300 V132 H420 V300 H348 V212 C348 176 312 152 276 152 C240 152 204 176 204 212 V300 Z" fill="url(#c1)"/>
      <rect x="420" y="168" width="136" height="132" fill="hsl(224 24% 16%)"/>
      <rect x="448" y="200" width="80" height="46" fill="hsl(38 92% 76%)" opacity="0.82"/>
      <ellipse cx="276" cy="346" rx="140" ry="12" fill="hsl(38 90% 74%)" opacity="0.34"/>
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
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(214 54% 10%)"/>
          <stop offset="54%" stop-color="hsl(196 68% 24%)"/>
          <stop offset="100%" stop-color="hsl(344 74% 34%)"/>
        </linearGradient>
        <radialGradient id="s2" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stop-color="hsl(182 94% 76%)" stop-opacity="0.9"/>
          <stop offset="55%" stop-color="hsl(348 86% 58%)" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="hsl(220 50% 10%)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g2)"/>
      <rect width="640" height="400" fill="url(#s2)"/>
      <polygon points="0,0 240,148 240,252 0,400" fill="hsl(220 46% 9%)" opacity="0.72"/>
      <polygon points="640,0 400,148 400,252 640,400" fill="hsl(220 46% 9%)" opacity="0.72"/>
      <rect x="240" y="148" width="160" height="104" rx="12" fill="hsl(184 94% 78%)" opacity="0.88"/>
      <rect x="264" y="170" width="112" height="60" rx="6" fill="hsl(214 54% 12%)"/>
      <rect x="0" y="294" width="640" height="106" fill="hsl(220 48% 8%)" opacity="0.65"/>
      <rect x="256" y="314" width="128" height="8" rx="4" fill="hsl(182 92% 76%)" opacity="0.7"/>
      <rect x="284" y="338" width="72" height="6" rx="3" fill="hsl(348 88% 66%)" opacity="0.65"/>
    </svg>`),
  },
  {
    id: "solstice-lp-03",
    title: "Harmonic Drift LP",
    subtitle: "Analog modular tape loops pressed on 180g heavyweight gatefold vinyl.",
    category: "Sound",
    badge: "First Pressing",
    meta: "45 RPM · 38 min",
    stats: [
      { label: "Dynamic", value: "14 dB" },
      { label: "Edition", value: "500" },
      { label: "Tracks", value: "08" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(268 48% 14%)"/>
          <stop offset="52%" stop-color="hsl(328 62% 34%)"/>
          <stop offset="100%" stop-color="hsl(36 86% 62%)"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g3)"/>
      <circle cx="320" cy="200" r="154" fill="hsl(240 24% 10%)"/>
      <circle cx="320" cy="200" r="130" fill="none" stroke="hsl(36 86% 72%)" stroke-width="2" opacity="0.45"/>
      <circle cx="320" cy="200" r="104" fill="none" stroke="hsl(328 74% 68%)" stroke-width="2" opacity="0.45"/>
      <circle cx="320" cy="200" r="78" fill="none" stroke="hsl(36 86% 72%)" stroke-width="2" opacity="0.45"/>
      <circle cx="320" cy="200" r="52" fill="hsl(32 90% 62%)"/>
      <circle cx="320" cy="200" r="12" fill="hsl(240 24% 10%)"/>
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
      { label: "Capacity", value: "18" },
    ],
    image: toSvgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="g4" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(216 56% 12%)"/>
          <stop offset="60%" stop-color="hsl(198 62% 34%)"/>
          <stop offset="100%" stop-color="hsl(176 68% 72%)"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g4)"/>
      <path d="M0 320 L146 154 L276 262 L416 112 L552 248 L640 194 L640 400 L0 400 Z" fill="hsl(212 42% 16%)"/>
      <path d="M146 154 L206 206 L146 232 Z" fill="hsl(188 72% 84%)" opacity="0.7"/>
      <path d="M416 112 L488 188 L416 218 Z" fill="hsl(188 72% 84%)" opacity="0.76"/>
      <rect x="272" y="218" width="164" height="46" rx="4" fill="hsl(218 32% 10%)"/>
      <rect x="292" y="232" width="124" height="16" rx="2" fill="hsl(42 98% 76%)"/>
    </svg>`),
  },
];

// ── ELO & Matchup Utilities ──────────────────────────────────────────────────

const INITIAL_ELO = 1200;
const ELO_K = 32;
const SWIPE_THRESHOLD = 92;
const VELOCITY_THRESHOLD = 460;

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
  // Stride-based pairing spreads appearances cleanly across rounds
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

/** Read the nearest `<Duel>` state, rankings, active effect, and swipe actions. */
export function useDuel(): DuelContextValue {
  const ctx = React.useContext(DuelContext);
  if (!ctx) {
    throw new Error("useDuel must be used within a <Duel> component.");
  }
  return ctx;
}

// ── Slanted Stamp Overlay ────────────────────────────────────────────────────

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
      ? "border-success bg-success/18 text-success shadow-[0_6px_24px_-6px_color-mix(in_oklab,var(--success)_55%,transparent)]"
      : tone === "pass"
        ? "border-destructive bg-destructive/18 text-destructive shadow-[0_6px_24px_-6px_color-mix(in_oklab,var(--destructive)_55%,transparent)]"
        : "border-info bg-info/18 text-info shadow-[0_6px_24px_-6px_color-mix(in_oklab,var(--info)_55%,transparent)]";

  const positionClass =
    position === "top-left"
      ? "top-5 left-5 -rotate-12"
      : position === "top-right"
        ? "top-5 right-5 rotate-12"
        : "top-6 left-1/2 -translate-x-1/2 -rotate-6";

  return (
    <motion.div
      aria-hidden="true"
      data-slot="duel-stamp"
      data-tone={tone}
      style={{ opacity, scale }}
      className={cn(
        "pointer-events-none absolute z-30 select-none rounded-md border-[3px] px-3.5 py-1 backdrop-blur-sm",
        "font-mono text-sm font-black tracking-[0.2em] uppercase",
        toneClass,
        positionClass,
      )}
    >
      {label}
    </motion.div>
  );
}

// ── DuelCard ─────────────────────────────────────────────────────────────────

export interface DuelCardProps extends Omit<React.ComponentProps<"article">, "children"> {
  /** Candidate item displayed inside the card. */
  readonly item: DuelItem;
  /** Optional side slot when rendered in `"versus"` mode. */
  readonly side?: "left" | "right";
  /** Override the surface effect; inherits from `<Duel>` by default. */
  readonly effect?: EffectProp;
  /** Render the interactive card in a highlighted/winner state. */
  readonly highlighted?: boolean;
  /** Keyboard hint shown in the footer bar (e.g. `"←"` or `"→"`). */
  readonly shortcutHint?: string;
  /** Optional footer action label. */
  readonly actionLabel?: string;
  /** Click handler (guarded against drags when mounted inside `DuelDeck`). */
  readonly onSelect?: () => void;
  /** Optional custom slot rendered inside the card body. */
  readonly children?: React.ReactNode;
}

export function DuelCard({
  item,
  side,
  effect: explicitEffect,
  highlighted = false,
  shortcutHint,
  actionLabel,
  onSelect,
  className,
  children,
  onPointerMove,
  ...props
}: DuelCardProps) {
  const ctx = React.useContext(DuelContext);
  const effectProp = explicitEffect ?? ctx?.effect ?? "inherit";
  const resolvedEffect = useActiveEffect(effectProp);

  const isGlass = resolvedEffect === "glass";
  const isDither = resolvedEffect === "dither";
  const isAfterglow = resolvedEffect === "afterglow";
  const isGrainient = resolvedEffect === "grainient";
  const isShimmer = resolvedEffect === "shimmer";
  const isDot = resolvedEffect === "dot";

  const handlePointerMove: React.PointerEventHandler<HTMLElement> = (event) => {
    onPointerMove?.(event);
    if (!isAfterglow && !isGlass) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--fx-x", `${Math.round(event.clientX - rect.left)}px`);
    event.currentTarget.style.setProperty("--fx-y", `${Math.round(event.clientY - rect.top)}px`);
  };

  return (
    <article
      data-slot="duel-card"
      data-side={side}
      data-effect={resolvedEffect}
      data-highlighted={highlighted ? "true" : undefined}
      {...effectProps(effectProp)}
      onPointerMove={handlePointerMove}
      className={cn(
        "group relative isolate flex h-full w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised text-card-foreground shadow-(--card-shadow) select-none",
        "transition-[border-color,box-shadow,background-color] duration-base ease-standard",
        onSelect && "cursor-grab active:cursor-grabbing",
        highlighted && "border-primary/70 ring-2 ring-primary/30",
        effectClass(resolvedEffect),
        isAfterglow &&
          "before:pointer-events-none before:absolute before:inset-0 before:z-20 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-base hover:before:opacity-100 before:bg-[radial-gradient(240px_circle_at_var(--fx-x,50%)_var(--fx-y,30%),color-mix(in_oklab,var(--primary)_22%,transparent),transparent_72%)]",
        isAfterglow &&
          highlighted &&
          "shadow-[0_0_0_2px_color-mix(in_oklab,var(--primary)_36%,transparent),0_0_34px_-4px_color-mix(in_oklab,var(--primary)_58%,transparent)]",
        className,
      )}
      {...props}
    >
      {/* Glass specular top rim & frosted catchlight */}
      {isGlass ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent 5%, color-mix(in oklab, var(--foreground) 58%, transparent) 50%, transparent 95%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-75"
            style={{
              background:
                "linear-gradient(155deg, color-mix(in oklab, var(--foreground) 12%, transparent) 0%, transparent 38%, color-mix(in oklab, var(--primary) 7%, transparent) 100%)",
            }}
          />
        </>
      ) : null}

      {/* Shimmer top specular highlight */}
      {isShimmer ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent 10%, color-mix(in oklab, var(--primary) 48%, transparent) 50%, transparent 90%)",
          }}
        />
      ) : null}

      {/* Media artwork header with genuine Bayer DitherImage integration */}
      {item.image ? (
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-line bg-muted">
          <DitherImage
            src={item.image}
            alt={item.title}
            active={isDither}
            mode="dot"
            tone="duotone"
            cellSize={4}
            revealOnHover
            className="h-full w-full rounded-none border-0"
          />

          {/* Subtle bottom gradient scrim for legible media badges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16"
            style={{
              background: isGlass
                ? "linear-gradient(180deg, transparent 0%, color-mix(in oklab, var(--background) 62%, transparent) 100%)"
                : "linear-gradient(180deg, transparent 0%, color-mix(in oklab, var(--background) 44%, transparent) 100%)",
            }}
          />

          {/* Top overlay category & badge pills */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
            {item.category ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-(--badge-radius) border px-2 py-0.5 text-[11px] font-medium tracking-wide",
                  isGlass
                    ? "border-foreground/20 bg-background/55 text-foreground backdrop-blur-md"
                    : "border-line bg-background/85 text-foreground backdrop-blur-sm",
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
                  "inline-flex items-center gap-1 rounded-(--badge-radius) border px-2 py-0.5 font-mono text-[11px] font-medium",
                  isGlass
                    ? "border-primary/35 bg-primary/20 text-foreground backdrop-blur-md"
                    : "border-primary/30 bg-background/85 text-primary backdrop-blur-sm",
                )}
              >
                <Sparkles className="size-3" />
                {item.badge}
              </span>
            ) : null}
          </div>

          {/* Bottom-left metadata chip on the media */}
          {item.meta ? (
            <div className="pointer-events-none absolute bottom-2.5 left-3 z-20">
              <span
                className={cn(
                  "inline-flex items-center rounded-(--badge-radius) border px-2 py-0.5 font-mono text-[11px]",
                  isGlass
                    ? "border-foreground/15 bg-background/50 text-foreground backdrop-blur-md"
                    : "border-line bg-background/80 text-muted-foreground backdrop-blur-sm",
                )}
              >
                {item.meta}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-b border-line px-4 py-3",
            isGlass ? "bg-background/30 backdrop-blur-md" : "bg-muted/40",
          )}
        >
          <div className="flex items-center gap-2">
            {item.category ? <Badge variant="secondary">{item.category}</Badge> : null}
            {item.meta ? <span className="font-mono text-xs text-muted-foreground">{item.meta}</span> : null}
          </div>
          {item.badge ? <Badge variant="outline">{item.badge}</Badge> : null}
        </div>
      )}

      {/* Card body */}
      <div
        className={cn(
          "relative z-10 flex flex-1 flex-col gap-3 p-4 sm:p-5",
          isGlass && "bg-surface-raised/25 backdrop-blur-xs",
          isGrainient && "bg-surface-raised/40",
        )}
      >
        <div className="space-y-1">
          <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">{item.title}</h3>
          {item.subtitle ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.subtitle}</p>
          ) : null}
        </div>

        {item.content ? <div className="text-sm text-foreground">{item.content}</div> : null}

        {item.stats && item.stats.length > 0 ? (
          <dl className="mt-auto grid grid-cols-3 gap-2 pt-1">
            {item.stats.slice(0, 3).map((stat) => (
              <div
                key={stat.label}
                className={cn(
                  "flex flex-col gap-0.5 rounded-(--button-radius) border px-2.5 py-1.5",
                  isGlass
                    ? "border-foreground/15 bg-background/35 backdrop-blur-sm"
                    : isDot
                      ? "border-line bg-background/75"
                      : "border-line bg-muted/45",
                )}
              >
                <dt className="truncate font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {stat.label}
                </dt>
                <dd className="truncate font-mono text-xs font-semibold text-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {onSelect ? (
          <div className="mt-1 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect();
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-(--button-radius) text-xs font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Check className="size-3.5" />
              <span>{actionLabel ?? "Pick this card"}</span>
            </button>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="hidden sm:inline">Drag or press</span>
              {shortcutHint ? <Kbd>{shortcutHint}</Kbd> : null}
            </div>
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
  readonly dragX: MotionValue<number>;
  readonly opposingDragX: MotionValue<number>;
  readonly reduced: boolean;
  readonly onPick: () => void;
  readonly onPass: () => void;
}

function VersusCardSlot({ item, side, dragX, opposingDragX, reduced, onPick, onPass }: VersusCardSlotProps) {
  const m = useMotionPreset();
  const draggingRef = React.useRef(false);

  // Tilt proportional to drag X (-14deg..+14deg)
  const rotate = useTransform(dragX, [-220, 0, 220], [-14, 0, 14]);
  const selfLift = useTransform(dragX, [-160, 0, 160], [1.02, 1, 1.02]);

  // Smoothly scale down & dim when the opposing card is being dragged
  const opposingScale = useTransform(opposingDragX, [-160, 0, 160], [0.93, 1, 0.93]);
  const opposingOpacity = useTransform(opposingDragX, [-160, 0, 160], [0.52, 1, 0.52]);

  // Live slanted stamps: dragging outward = WINNER/PICK, dragging inward = PASS
  const pickOpacity = useTransform(
    dragX,
    side === "left" ? [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25, 0] : [0, SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD],
    side === "left" ? [1, 0, 0] : [0, 0, 1],
  );
  const pickScale = useTransform(
    dragX,
    side === "left" ? [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25] : [SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD],
    side === "left" ? [1, 0.72] : [0.72, 1],
  );

  const passOpacity = useTransform(
    dragX,
    side === "left" ? [0, SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD] : [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25, 0],
    side === "left" ? [0, 0, 1] : [1, 0, 0],
  );
  const passScale = useTransform(
    dragX,
    side === "left" ? [SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD] : [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25],
    side === "left" ? [0.72, 1] : [1, 0.72],
  );

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const dx = info.offset.x;
    const vx = info.velocity.x;
    const swipedOutward =
      side === "left"
        ? dx < -SWIPE_THRESHOLD || vx < -VELOCITY_THRESHOLD
        : dx > SWIPE_THRESHOLD || vx > VELOCITY_THRESHOLD;
    const swipedInward =
      side === "left"
        ? dx > SWIPE_THRESHOLD || vx > VELOCITY_THRESHOLD
        : dx < -SWIPE_THRESHOLD || vx < -VELOCITY_THRESHOLD;

    if (swipedOutward) {
      onPick();
    } else if (swipedInward) {
      onPass();
    }
    requestAnimationFrame(() => {
      draggingRef.current = false;
    });
  };

  return (
    <motion.div
      data-slot="duel-versus-slot"
      data-side={side}
      style={reduced ? undefined : { scale: opposingScale, opacity: opposingOpacity }}
      className="relative h-full min-w-0"
    >
      <motion.div
        drag={reduced ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        dragSnapToOrigin
        onDragStart={() => {
          draggingRef.current = true;
        }}
        onDragEnd={handleDragEnd}
        onClick={() => {
          if (!draggingRef.current) onPick();
        }}
        whileHover={reduced ? undefined : { y: -Math.max(3, m.lift) }}
        style={reduced ? undefined : { x: dragX, rotate, scale: selfLift }}
        className="relative h-full touch-pan-y"
      >
        <SwipeStamp
          label="WINNER"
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
          shortcutHint={side === "left" ? "←" : "→"}
          actionLabel={side === "left" ? "Pick left" : "Pick right"}
          onSelect={onPick}
        />
      </motion.div>
    </motion.div>
  );
}

// ── Internal Versus Stage ────────────────────────────────────────────────────

function VersusStage() {
  const { currentPair, roundIndex, lastAction, choose, resolvedEffect } = useDuel();
  const m = useMotionPreset();
  const leftDragX = useMotionValue(0);
  const rightDragX = useMotionValue(0);

  // Reset shared drag motion values whenever the active round changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset drag offsets on round change
  React.useEffect(() => {
    leftDragX.set(0);
    rightDragX.set(0);
  }, [roundIndex, currentPair?.[0].id, currentPair?.[1].id, leftDragX, rightDragX]);

  const cardVariants = React.useMemo(
    () => ({
      hidden: m.reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.95 },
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
        if (outcome === side) {
          return {
            x: side === "left" ? -320 : 320,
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
          y: 24,
          scale: 0.91,
          opacity: 0,
          transition: m.transition.exit,
        };
      },
    }),
    [m],
  );

  const leftVariants = React.useMemo(() => sideCardVariants("left"), [sideCardVariants]);
  const rightVariants = React.useMemo(() => sideCardVariants("right"), [sideCardVariants]);

  if (!currentPair) return null;
  const [leftItem, rightItem] = currentPair;
  const pairKey = `${roundIndex}-${leftItem.id}-${rightItem.id}`;

  return (
    <div data-slot="duel-versus-stage" className="relative w-full">
      <AnimatePresence mode="popLayout" initial={false} custom={lastAction}>
        <motion.div
          key={pairKey}
          custom={lastAction}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="relative grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-6"
        >
          <motion.div custom={lastAction} variants={leftVariants} className="min-w-0">
            <VersusCardSlot
              item={leftItem}
              side="left"
              dragX={leftDragX}
              opposingDragX={rightDragX}
              reduced={m.reduced}
              onPick={() => choose("left", "left")}
              onPass={() => choose("right", "left")}
            />
          </motion.div>

          {/* Centered VS emblem */}
          <div
            aria-hidden="true"
            className="pointer-events-none z-30 flex items-center justify-center md:absolute md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2"
          >
            <div
              className={cn(
                "flex size-11 items-center justify-center rounded-full border border-line bg-surface-raised font-mono text-xs font-black tracking-widest text-foreground shadow-(--card-shadow)",
                resolvedEffect === "glass" && effectClass("glass"),
                resolvedEffect === "afterglow" &&
                  "border-primary/60 shadow-[0_0_24px_-4px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
                resolvedEffect === "dither" && "border-primary/50",
              )}
            >
              VS
            </div>
          </div>

          <motion.div custom={lastAction} variants={rightVariants} className="min-w-0">
            <VersusCardSlot
              item={rightItem}
              side="right"
              dragX={rightDragX}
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

// ── Internal Classic Tinder Stack Stage ──────────────────────────────────────

interface StackTopCardProps {
  readonly item: DuelItem;
  readonly dragX: MotionValue<number>;
  readonly dragY: MotionValue<number>;
  readonly reduced: boolean;
  readonly lastAction: DuelActionCue | null;
  readonly onPick: () => void;
  readonly onPass: () => void;
  readonly onStar: () => void;
}

function StackTopCard({ item, dragX, dragY, reduced, lastAction, onPick, onPass, onStar }: StackTopCardProps) {
  const m = useMotionPreset();
  const rotate = useTransform(dragX, [-240, 0, 240], [-15, 0, 15]);

  const pickOpacity = useTransform(dragX, [0, SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD], [0, 0, 1]);
  const pickScale = useTransform(dragX, [SWIPE_THRESHOLD * 0.25, SWIPE_THRESHOLD], [0.72, 1]);

  const passOpacity = useTransform(dragX, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25, 0], [1, 0, 0]);
  const passScale = useTransform(dragX, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25], [1, 0.72]);

  const starOpacity = useTransform(dragY, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25, 0], [1, 0, 0]);
  const starScale = useTransform(dragY, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.25], [1, 0.72]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { x, y } = info.offset;
    const { x: vx, y: vy } = info.velocity;

    if (x > SWIPE_THRESHOLD || vx > VELOCITY_THRESHOLD) {
      onPick();
    } else if (x < -SWIPE_THRESHOLD || vx < -VELOCITY_THRESHOLD) {
      onPass();
    } else if (y < -SWIPE_THRESHOLD || vy < -VELOCITY_THRESHOLD) {
      onStar();
    }
  };

  const stackCardVariants = React.useMemo(
    () => ({
      hidden: reduced ? { opacity: 0 } : { scale: 0.95, y: 12, opacity: 0.92 },
      visible: {
        scale: 1,
        y: 0,
        opacity: 1,
        transition: reduced ? m.transition.fast : m.spring.soft,
      },
      exit: (cue: DuelActionCue | null) => {
        if (reduced) return { opacity: 0, transition: m.transition.fast };
        const outcome = cue?.outcome;
        if (outcome === "right") {
          return {
            x: 460,
            y: -28,
            rotate: 20,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        if (outcome === "left") {
          return {
            x: -460,
            y: 24,
            rotate: -20,
            opacity: 0,
            transition: { duration: Math.max(0.24, m.duration.slow), ease: m.ease.exit },
          };
        }
        if (outcome === "tie") {
          return {
            x: 0,
            y: -420,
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
      data-slot="duel-stack-top"
      custom={lastAction}
      variants={stackCardVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      drag={!reduced}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.85}
      dragSnapToOrigin
      onDragEnd={handleDragEnd}
      style={reduced ? undefined : { x: dragX, y: dragY, rotate }}
      className="relative z-30 h-full w-full touch-none"
    >
      <SwipeStamp label="PICK" tone="pick" position="top-left" opacity={pickOpacity} scale={pickScale} />
      <SwipeStamp label="PASS" tone="pass" position="top-right" opacity={passOpacity} scale={passScale} />
      <SwipeStamp label="STAR" tone="star" position="top-center" opacity={starOpacity} scale={starScale} />
      <DuelCard item={item} className="cursor-grab active:cursor-grabbing" />
    </motion.div>
  );
}

function StackStage() {
  const { stackQueue, roundIndex, lastAction, choose } = useDuel();
  const m = useMotionPreset();
  const topDragX = useMotionValue(0);
  const topDragY = useMotionValue(0);

  // Pull card #2 up subtly as card #1 is dragged in any direction
  const dragPull = useTransform([topDragX, topDragY], ([xVal, yVal]: number[]) => {
    const dist = Math.hypot(xVal ?? 0, yVal ?? 0);
    return Math.min(1, dist / SWIPE_THRESHOLD);
  });
  const secondScale = useTransform(dragPull, [0, 1], [0.95, 0.992]);
  const secondY = useTransform(dragPull, [0, 1], [10, 2]);
  const thirdScale = useTransform(dragPull, [0, 1], [0.9, 0.945]);
  const thirdY = useTransform(dragPull, [0, 1], [20, 11]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset drag coordinates when top card advances
  React.useEffect(() => {
    topDragX.set(0);
    topDragY.set(0);
  }, [roundIndex, stackQueue[0]?.id, topDragX, topDragY]);

  if (stackQueue.length === 0) return null;

  const topCard = stackQueue[0];
  const secondCard = stackQueue[1];
  const thirdCard = stackQueue[2];

  return (
    <div data-slot="duel-stack-stage" className="relative mx-auto w-full max-w-md pt-1 pb-7">
      <div className="relative">
        {/* Depth card #3 */}
        {thirdCard ? (
          <motion.div
            key={`depth-3-${thirdCard.id}`}
            aria-hidden="true"
            data-slot="duel-stack-depth"
            data-depth="2"
            style={m.reduced ? { scale: 0.9, y: 20 } : { scale: thirdScale, y: thirdY }}
            className="pointer-events-none absolute inset-0 z-10 origin-bottom opacity-70"
          >
            <DuelCard item={thirdCard} className="h-full" />
          </motion.div>
        ) : null}

        {/* Depth card #2 */}
        {secondCard ? (
          <motion.div
            key={`depth-2-${secondCard.id}`}
            aria-hidden="true"
            data-slot="duel-stack-depth"
            data-depth="1"
            style={m.reduced ? { scale: 0.95, y: 10 } : { scale: secondScale, y: secondY }}
            className="pointer-events-none absolute inset-0 z-20 origin-bottom opacity-88"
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
              dragX={topDragX}
              dragY={topDragY}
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

// ── DuelControls ─────────────────────────────────────────────────────────────

export interface DuelControlsProps extends React.ComponentProps<"div"> {
  /** Show the keyboard shortcut legend below the circular dock. Default `true`. */
  readonly showShortcuts?: boolean;
}

export function DuelControls({ showShortcuts = true, className, ...props }: DuelControlsProps) {
  const { layout, isComplete, canUndo, resolvedEffect, effect, choose, undo } = useDuel();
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
      className={cn("flex flex-col items-center gap-3", className)}
      {...props}
    >
      {/* Floating circular Tinder-style action dock */}
      <div
        data-slot="duel-controls-dock"
        {...effectProps(effect)}
        className={cn(
          "inline-flex items-center gap-2.5 rounded-full border border-line bg-surface-raised/90 px-4 py-2.5 shadow-(--card-shadow) sm:gap-3.5 sm:px-5",
          isGlass && effectClass("glass"),
          isAfterglow && effectClass("afterglow"),
          resolvedEffect === "dither" && "border-primary/45",
        )}
      >
        {/* Left action: Pick Left (versus) or Pass (stack) */}
        <motion.button
          type="button"
          aria-label={isStack ? "Pass (Left arrow)" : "Pick left card (Left arrow)"}
          title={isStack ? "Pass (←)" : "Pick left (←)"}
          onClick={() => choose("left", "left")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border shadow-(--button-shadow) transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-destructive/35 bg-destructive/12 text-destructive hover:bg-destructive/20"
              : "border-primary/30 bg-primary/12 text-primary hover:bg-primary/20",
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
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-line bg-background/80 text-muted-foreground shadow-(--button-shadow) transition-colors outline-none hover:border-line-strong hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
        >
          <Undo2 className="size-4" />
        </motion.button>

        {/* Tie / Star */}
        <motion.button
          type="button"
          aria-label={isStack ? "Super star (Up arrow)" : "Call it a tie (Up arrow)"}
          title={isStack ? "Star (↑)" : "Tie (↑)"}
          onClick={() => choose("tie")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-11 cursor-pointer items-center justify-center rounded-full border shadow-(--button-shadow) transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-info/35 bg-info/12 text-info hover:bg-info/20"
              : "border-warning/40 bg-warning/14 text-warning-ink hover:bg-warning/22 dark:text-warning",
          )}
        >
          {isStack ? <Star className="size-5" /> : <Equal className="size-5" />}
        </motion.button>

        {/* Skip */}
        <motion.button
          type="button"
          aria-label="Skip round (Space)"
          title="Skip (Space)"
          onClick={() => choose("skip")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-line bg-background/80 text-muted-foreground shadow-(--button-shadow) transition-colors outline-none hover:border-line-strong hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <SkipForward className="size-4" />
        </motion.button>

        {/* Right action: Pick Right (versus) or Pick/Like (stack) */}
        <motion.button
          type="button"
          aria-label={isStack ? "Pick card (Right arrow)" : "Pick right card (Right arrow)"}
          title={isStack ? "Pick (→)" : "Pick right (→)"}
          onClick={() => choose("right", "right")}
          whileHover={hoverSpring}
          whileTap={tapSpring}
          transition={m.spring.snappy}
          className={cn(
            "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border shadow-(--button-shadow) transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            isStack
              ? "border-success/35 bg-success/12 text-success hover:bg-success/20"
              : "border-primary/30 bg-primary/12 text-primary hover:bg-primary/20",
          )}
        >
          {isStack ? <Heart className="size-5" /> : <ArrowRight className="size-5" />}
        </motion.button>
      </div>

      {/* Keyboard legend */}
      {showShortcuts ? (
        <div
          aria-hidden="true"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground"
        >
          <span className="inline-flex items-center gap-1">
            <Kbd>←</Kbd>
            <span>{isStack ? "Pass" : "Left"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>↑</Kbd>
            <span>{isStack ? "Star" : "Tie"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>→</Kbd>
            <span>{isStack ? "Pick" : "Right"}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>Space</Kbd>
            <span>Skip</span>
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
  const { rankings, votes, canUndo, resolvedEffect, effect, reset, undo } = useDuel();
  const m = useMotionPreset();
  const podium = rankings.slice(0, 3);
  const runnerUps = rankings.slice(3);

  const isDither = resolvedEffect === "dither";
  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";

  const podiumIcons = [Crown, Trophy, Medal] as const;

  return (
    <section
      data-slot="duel-summary"
      {...effectProps(effect)}
      className={cn(
        "w-full rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow) sm:p-6",
        effectClass(resolvedEffect),
        className,
      )}
      {...props}
    >
      <motion.div
        initial={m.reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={m.reduced ? m.transition.fast : m.spring.soft}
        className="flex w-full flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="size-4 text-primary" />
              <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">{title}</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Ranked across {votes.length} {votes.length === 1 ? "decision" : "decisions"} by live ELO score.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canUndo ? (
              <Button type="button" variant="outline" size="sm" onClick={undo}>
                <Undo2 className="size-3.5" />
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
                initial={m.reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={m.reduced ? m.transition.fast : { ...m.spring.snappy, delay: m.delay(idx) }}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-(--card-radius) border bg-background/70",
                  isChampion ? "border-primary/60 ring-1 ring-primary/25" : "border-line",
                  isGlass && "bg-background/45 backdrop-blur-md",
                  isAfterglow &&
                    isChampion &&
                    "shadow-[0_0_28px_-6px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
                )}
              >
                {entry.item.image ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-line bg-muted">
                    <DitherImage
                      src={entry.item.image}
                      alt={entry.item.title}
                      active={isDither}
                      mode="dot"
                      tone="duotone"
                      cellSize={4}
                      className="h-full w-full rounded-none border-0"
                    />
                    <span
                      className={cn(
                        "absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-(--badge-radius) border px-2 py-0.5 font-mono text-[11px] font-bold",
                        isChampion
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-line bg-background/85 text-foreground backdrop-blur-sm",
                      )}
                    >
                      <RankIcon className="size-3" />#{idx + 1}
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{entry.item.title}</p>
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
  /** Show the floating Tinder action controls in default layout. Default `true`. */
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

  // Reset session cleanly if the user toggles layout or swaps the deck identity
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
                ? `Starred ${current.title}.`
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

  // Guarded keyboard shortcuts: ← (left), → (right), ↑ (tie/star), Space (skip), Z (undo)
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
        // Don't hijack Space if user focused an explicit button/link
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
                    <span className="inline-flex size-7 items-center justify-center rounded-(--button-radius) border border-line bg-surface-raised text-primary">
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
                        Leader: {leader.item.title} ({leader.elo})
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
