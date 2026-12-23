/**
 * The two axes that need to be seen to be chosen: how the parts behave (`NervesPick`: a tab bar whose
 * mark travels the way that personality moves) and what a tone is drawn with (`RenderPick`: a small
 * chart filled with the real marks). Shared by the Studio, the Lab and the home page.
 */
import { memo, type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { NERVES, type NervesChoice, RENDERS, type RenderId, texture } from "@/registry/core/lib/engine";
import {
  DEFAULT_THEME,
  resolveThemeNerves,
  resolveThemeRender,
  type Theme,
  type ThemeRender,
} from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { nervesOf, renderChoice, renderOf, skinName } from "./axis-ops";
import { ThemeFrame } from "./live";
import { Pick } from "./pick";

/** The theme's own shapes and colours, without the materials and the art that would hide a small picture. */
export const plainTheme = (theme: Theme): Theme => ({
  ...DEFAULT_THEME,
  skin: theme.skin,
  mode: theme.mode,
  motion: theme.motion,
  palette: theme.palette,
  hue: theme.hue,
  chroma: theme.chroma,
  tweaks: theme.tweaks,
});

/* ── behaviour ───────────────────────────────────────────────────────────── */

const STOPS = [0, 1, 2] as const;
/** Long enough for the slowest mark to land and to be seen at rest. */
const BEAT_MS = 820;

/** What each one does in two words, for the eye that does not hover. */
const NOTES: Record<Exclude<NervesChoice, "auto">, string> = {
  slide: "quick, exact",
  liquid: "stretches",
  elastic: "springs",
  snap: "hard steps",
  ink: "drawn, steady",
  soft: "squashes",
  still: "only fades",
};

/**
 * A tab bar as small as it can be. While `playing`, its mark goes from one choice to the next. It goes
 * round once by itself when it appears: at rest, all of them look the same.
 */
function Travel({ playing, turn }: { playing: boolean; turn: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const ids = STOPS.map((_, i) =>
      window.setTimeout(() => setAt((i + 1) % STOPS.length), 350 + turn * 60 + i * BEAT_MS),
    );
    return () => ids.forEach(window.clearTimeout);
  }, [turn]);
  useEffect(() => {
    if (!playing) return;
    setAt((i) => (i + 1) % STOPS.length);
    const id = window.setInterval(() => setAt((i) => (i + 1) % STOPS.length), BEAT_MS);
    return () => window.clearInterval(id);
  }, [playing]);
  return (
    <div className="relative flex h-7 w-[min(7.5rem,82%)] gap-(--tray-gap) rounded-(--tray-radius) border border-(--tray-line) bg-(--tray-fill) p-(--tray-pad) shadow-(--tray-shadow) [--tray-pad:2px]">
      <SelectionMark
        active="[data-active]"
        follow={false}
        className="rounded-(--mark-radius) border border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] shadow-(--mark-shadow)"
      />
      {STOPS.map((i) => (
        <span
          key={i}
          data-active={i === at ? "" : undefined}
          className="group/stop relative z-10 grid flex-1 place-items-center text-muted-foreground data-active:text-(--mark-text)"
        >
          <span className="h-[3px] w-1/2 rounded-full bg-current opacity-70 group-data-active/stop:opacity-100" />
        </span>
      ))}
    </div>
  );
}

const NervesTile = memo(function NervesTile({
  id,
  shown,
  look,
  selected,
  dense,
  turn,
  onPick,
  onHint,
}: {
  id: NervesChoice;
  turn: number;
  /** The personality drawn: what `auto` comes down to. */
  shown: Exclude<NervesChoice, "auto">;
  look: Theme;
  selected: boolean;
  dense: boolean;
  onPick: (id: NervesChoice) => void;
  onHint: (id: NervesChoice | null) => void;
}) {
  const [over, setOver] = useState(false);
  const theme = useMemo<Theme>(() => ({ ...look, nerves: shown }), [look, shown]);
  const show = (on: boolean) => {
    setOver(on);
    onHint(on ? id : null);
  };
  return (
    <div
      onPointerEnter={() => show(true)}
      onPointerLeave={() => show(false)}
      onFocus={() => show(true)}
      onBlur={() => show(false)}
    >
      <Pick
        label={id === "auto" ? "Style" : (nervesOf(id)?.name ?? id)}
        note={dense || id === "auto" ? undefined : NOTES[id]}
        selected={selected}
        onSelect={() => onPick(id)}
        data-nerves-pick={id}
      >
        <ThemeFrame theme={theme} className={cn("grid place-items-center", dense ? "h-11" : "h-14")}>
          <Travel playing={over} turn={turn} />
        </ThemeFrame>
      </Pick>
    </div>
  );
});

function Said({ children }: { children: ReactNode }) {
  return <p className="min-h-8 text-xs text-pretty text-muted-foreground">{children}</p>;
}

interface AxisProps<T> {
  theme: Theme;
  onPick: (choice: T) => void;
  /** Four to a line and lower, for a small panel. */
  dense?: boolean;
  className?: string;
}

const NERVES_IDS: readonly NervesChoice[] = ["auto", ...NERVES.map((n) => n.id)];

export function NervesPick({ theme, onPick, dense = false, className }: AxisProps<NervesChoice>) {
  const [hint, setHint] = useState<NervesChoice | null>(null);
  const { skin, mode, motion, palette, hue, chroma, tweaks } = theme;
  const look = useMemo(
    () => plainTheme({ ...DEFAULT_THEME, skin, mode, motion, palette, hue, chroma, tweaks }),
    [skin, mode, motion, palette, hue, chroma, tweaks],
  );
  const own = resolveThemeNerves({ ...theme, nerves: "auto" });
  const said = hint ?? theme.nerves;
  const told = nervesOf(said === "auto" ? own : said);
  return (
    <div className={cn("space-y-2.5", className)}>
      <div
        role="group"
        aria-label="Behaviour"
        className={cn("grid gap-x-2.5 gap-y-3", dense ? "grid-cols-4" : "grid-cols-2")}
      >
        {NERVES_IDS.map((id, i) => (
          <NervesTile
            key={id}
            turn={i}
            id={id}
            shown={id === "auto" ? own : id}
            look={look}
            selected={theme.nerves === id}
            dense={dense}
            onPick={onPick}
            onHint={setHint}
          />
        ))}
      </div>
      <Said>
        {said === "auto" && `${skinName(skin)} moves as ${told?.name}. `}
        {told?.description}
      </Said>
    </div>
  );
}

/* ── render ──────────────────────────────────────────────────────────────── */

const HILL = "C.12 .5 .2 .62 .32 .5S.52 .16 .66 .26S.86 .2 1 .08";
const TALL = 56;

/** A small chart, filled the way the library fills one: the marks are `texture()`'s own. */
export function RenderSwatch({
  render,
  dark = false,
  className,
}: {
  render: RenderId;
  dark?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const tile = useMemo(
    () =>
      render === "plain"
        ? null
        : texture(render, { along: "y", length: TALL, density: (t) => (dark ? 0.62 : 0.9) * (1.05 - t) }),
    [render, dark],
  );
  return (
    <svg aria-hidden className={cn("block h-14 w-full bg-surface-sunken text-primary", className)}>
      <defs>
        {tile ? (
          <pattern id={`${id}p`} width={tile.width} height={tile.height} patternUnits="userSpaceOnUse">
            <path d={tile.d} fill="currentColor" />
          </pattern>
        ) : (
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.55" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.06" />
          </linearGradient>
        )}
        <clipPath id={`${id}c`} clipPathUnits="objectBoundingBox">
          <path d={`M0 .62${HILL}V1H0Z`} />
        </clipPath>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}p)`} clipPath={`url(#${id}c)`} />
      <svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
        <path
          d={`M0 .62${HILL}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </svg>
  );
}

const RENDER_IDS: readonly ThemeRender[] = ["auto", ...RENDERS.map((r) => r.id)];

export function RenderPick({
  theme,
  dark,
  onPick,
  dense = false,
  className,
}: AxisProps<ThemeRender> & { dark: boolean }) {
  const [hint, setHint] = useState<ThemeRender | null>(null);
  const choice = renderChoice(theme);
  const own = resolveThemeRender({ ...theme, effect: "auto", render: "auto" });
  const said = hint ?? choice;
  const told = renderOf(said === "auto" ? own : said);
  return (
    <div className={cn("space-y-2.5", className)}>
      <div role="group" aria-label="Render" className="grid grid-cols-4 gap-x-2 gap-y-3">
        {RENDER_IDS.map((id) => (
          <div
            key={id}
            onPointerEnter={() => setHint(id)}
            onPointerLeave={() => setHint(null)}
            onFocus={() => setHint(id)}
            onBlur={() => setHint(null)}
          >
            <Pick
              label={id === "auto" ? "Style" : (renderOf(id)?.name ?? id)}
              selected={choice === id}
              onSelect={() => onPick(id)}
              data-render-pick={id}
            >
              <RenderSwatch render={id === "auto" ? own : id} dark={dark} className={dense ? "h-11" : undefined} />
            </Pick>
          </div>
        ))}
      </div>
      <Said>
        {said === "auto" && `${skinName(theme.skin)} is drawn in ${told?.name.toLowerCase()}. `}
        {told?.description}
      </Said>
    </div>
  );
}
