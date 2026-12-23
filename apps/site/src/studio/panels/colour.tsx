/** One accent, the schemes built around it, and the contrast they really give. */
import { useMemo, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { parseColor } from "@/registry/base/ui/color-picker";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import type { TweakColors } from "@/registry/core/lib/engine";
import { TriangleAlert, X } from "@/registry/core/lib/icons";
import { DEFAULT_THEME, type ThemeMode as Mode, type Theme } from "@/registry/core/lib/theme";
import { PALETTES } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { AA, fixContrast, type Issue, PAIRS, type Readings, type ThemeMode } from "../contrast";
import { ThemeFrame } from "../live";
import { primaryOf, SCALE_STEPS, schemeOf, schemesFor, styleColors, withPrimary, withScheme } from "../schemes";
import { useStudioContext } from "../state";
import { ColorDot, Fold, Folds, Pick, ResetAction, Section } from "../ui";

const SWATCHES = PALETTES.filter((p) => p.id !== "custom").map((p) => ({
  id: p.id,
  name: p.name,
  hex: parseColor(p.swatch[0]) ?? "#000000",
}));

/** The theme without what would hide its colours in a small tile. */
const bare = (theme: Theme): Theme => ({
  ...DEFAULT_THEME,
  skin: theme.skin,
  palette: theme.palette,
  hue: theme.hue,
  chroma: theme.chroma,
});

function SchemeTile({ theme }: { theme: Theme }) {
  return (
    <div className="grid h-14 grid-cols-2">
      {(["light", "dark"] as const).map((mode) => (
        <ThemeFrame key={mode} theme={theme} mode={mode} className="p-2">
          <div className="flex h-full flex-col justify-between rounded-[4px] border border-line bg-card p-1.5">
            <span className="h-1 w-4/5 rounded-full bg-foreground" />
            <span className="h-1 w-1/2 rounded-full bg-muted-foreground" />
            <span className="h-2 w-1/2 rounded-[2px] bg-primary" />
          </div>
        </ThemeFrame>
      ))}
    </div>
  );
}

/** One row per mode: the pair drawn in its own colours, its ratio, and the fix beside a miss. */
function ContrastTable({ readings, issues }: { readings: Readings; issues: readonly Issue[] }) {
  const { edit } = useStudioContext();
  return (
    <div className="space-y-2">
      {(["light", "dark"] as const).map((mode) => (
        <ul key={mode} aria-label={`Contrast in ${mode} mode`} className="grid grid-cols-3 gap-2">
          {PAIRS.map(({ id, name, long }) => {
            const { fg, bg, ratio } = readings[mode][id];
            const issue = issues.find((i) => i.mode === mode && i.pair === id);
            return (
              <li
                key={id}
                title={`${long}, in ${mode} mode. 4.5:1 is the least for text (WCAG AA).`}
                className="overflow-hidden rounded-(--field-radius) border border-line"
              >
                <div
                  className="px-2 py-1.5 text-xs font-medium"
                  style={{ color: fg, backgroundColor: bg }}
                  // The colours are shown as they are: that is the point of the table.
                  data-contrast-sample=""
                >
                  {name}
                </div>
                <div className="flex h-7 items-center justify-between gap-1 border-t border-line pr-1 pl-2 text-xs tabular-nums">
                  <span className={cn("text-muted-foreground", issue && "font-medium text-destructive")}>
                    {ratio.toFixed(1)}
                    <span className="sr-only">{issue ? " to 1, too low" : " to 1, passes"}</span>
                  </span>
                  {issue && (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="h-5 px-1.5"
                      aria-label={`Fix ${name.toLowerCase()} in ${mode} mode`}
                      onClick={() => edit((t) => fixContrast(t, readings, [issue]))}
                    >
                      Fix
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

/** Whatever tab is open, a miss is said here with its one-click fix. */
export function ContrastAlert({ readings, issues }: { readings: Readings; issues: readonly Issue[] }) {
  const { edit } = useStudioContext();
  const first = issues[0];
  if (!first) return null;
  const pair = PAIRS.find((p) => p.id === first.pair);
  return (
    <div role="status" className="flex items-center gap-2 border-t border-line px-4 py-2 text-xs">
      <TriangleAlert className="size-4 shrink-0 text-warning" />
      <p className="min-w-0 flex-1 text-pretty">
        {issues.length > 1
          ? `${issues.length} texts are hard to read`
          : `${pair?.long} is hard to read in ${first.mode}`}
        <span className="text-muted-foreground tabular-nums">
          {" "}
          ({Math.min(...issues.map((i) => i.ratio)).toFixed(1)}, needs {AA})
        </span>
      </p>
      <Button type="button" size="xs" onClick={() => edit((t) => fixContrast(t, readings, issues))}>
        Fix
      </Button>
    </div>
  );
}

function ExactColours() {
  const { theme, edit } = useStudioContext();
  const [mode, setMode] = useState<ThemeMode>("light");
  const field = mode === "dark" ? "dark" : "colors";
  const exact = theme.tweaks[field] ?? {};
  const put = (t: Theme, key: keyof TweakColors, value: string | undefined): Theme => {
    const { [key]: _old, ...rest } = t.tweaks[field] ?? {};
    const next = value ? { ...rest, [key]: value } : rest;
    return { ...t, tweaks: { ...t.tweaks, [field]: Object.keys(next).length ? next : undefined } };
  };
  return (
    <>
      <SegmentedControl<ThemeMode>
        label="Mode these colours are for"
        stretch
        size="sm"
        value={mode}
        onValueChange={setMode}
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
      />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
        {SCALE_STEPS.map(({ key, name }) => (
          <li key={key} className="flex items-center gap-2 text-xs">
            <ColorDot label={`${name}, ${mode}`} value={exact[key]} update={(t, hex) => put(t, key, hex)} />
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {exact[key] && (
              <button
                type="button"
                aria-label={`Clear ${name.toLowerCase()}`}
                onClick={() => edit((t) => put(t, key, undefined))}
                className="grid size-6 place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export function ColourPanel({ readings, issues }: { readings: Readings | null; issues: readonly Issue[] }) {
  const { theme, edit } = useStudioContext();
  const primary = primaryOf(theme);
  const schemes = useMemo(() => schemesFor(primary), [primary]);
  const current = schemeOf(theme.tweaks.colors, theme.tweaks.dark);
  const exact = Boolean(theme.tweaks.colors || theme.tweaks.dark);
  const asDesigned = !exact && theme.palette === styleColors(theme).palette;
  const base = bare(theme);
  return (
    <>
      <Section title="Accent">
        <div className="flex items-start gap-3">
          <ColorDot
            label="Accent"
            value={primary}
            update={withPrimary}
            className="size-[3.75rem] rounded-(--card-radius)"
          />
          <div className="flex min-w-0 flex-1 flex-wrap gap-x-1 gap-y-1">
            {SWATCHES.map((s) => {
              const on = primary === s.hex;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={s.name}
                  title={s.name}
                  aria-pressed={on}
                  onClick={() => edit((t) => withPrimary(t, s.hex, s.id))}
                  className="group/dot grid size-7 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      "size-5 rounded-full border border-foreground/15 transition-transform duration-fast group-hover/dot:scale-115 motion-reduced:transition-none",
                      on && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                    )}
                    style={{ backgroundColor: s.hex }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      <Section
        title="Scheme"
        action={!asDesigned && <ResetAction onClick={() => edit(styleColors)}>Style's own</ResetAction>}
      >
        <div className="grid grid-cols-3 gap-x-2.5 gap-y-3">
          <Pick
            label="Style's own"
            title="The style as designed, its own palette included."
            selected={asDesigned}
            onSelect={() => edit(styleColors)}
          >
            <SchemeTile theme={styleColors(base)} />
          </Pick>
          {schemes.map((s) => (
            <Pick
              key={s.id}
              label={s.name}
              title={s.description}
              selected={current?.id === s.id}
              onSelect={() => edit((t) => withScheme(t, s.id, primary))}
            >
              <SchemeTile theme={{ ...base, tweaks: { colors: s.light, dark: s.dark } }} />
            </Pick>
          ))}
        </div>
      </Section>

      {readings && (
        <Section title="Contrast">
          <ContrastTable readings={readings} issues={issues} />
        </Section>
      )}

      <Folds>
        <Fold title="Exact colours" summary={exact && !current ? "yours" : undefined}>
          <ExactColours />
        </Fold>
        <Fold title="Opens in" summary={theme.mode}>
          <SegmentedControl<Mode>
            label="Mode the theme opens in"
            stretch
            size="sm"
            value={theme.mode}
            onValueChange={(mode) => edit((t) => ({ ...t, mode }))}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </Fold>
      </Folds>
    </>
  );
}
