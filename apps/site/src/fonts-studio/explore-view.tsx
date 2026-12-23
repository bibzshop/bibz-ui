/**
 * Explore: every face on the same words, one line each, by genre. A face opens on its scale, what
 * the site can use it for, and the line that installs it. Up to four go to the comparison.
 */
import { type CSSProperties, useDeferredValue, useMemo, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import {
  FONT_GENRES,
  FONTS,
  type FontGenre,
  type FontId,
  type FontOption,
  type FontRole,
} from "@/registry/core/lib/fonts";
import { Check, ChevronRight, Plus, Search } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CopyLine } from "../copy-line";
import { TypographyControlBar } from "./controls";
import {
  fontInstallCommand,
  GENRE_SHORT,
  isVariableFont,
  ROLE_META,
  type TypographyControls,
  useLazyFont,
} from "./data";

const STEPS = [42, 28, 20, 15, 12] as const;
const ROLES: Readonly<Record<FontRole, string>> = { display: "Titles", body: "Text", code: "Code" };

function Face({
  font,
  controls,
  picked,
  full,
  onPick,
}: {
  font: FontOption;
  controls: TypographyControls;
  /** In the comparison. */
  picked: boolean;
  /** The comparison takes no more. */
  full: boolean;
  onPick: (id: FontId) => void;
}) {
  const { theme, setTheme } = useTheme();
  const ref = useRef<HTMLElement>(null);
  const id = font.id as FontId;
  const ready = useLazyFont(id, ref);
  const text = controls.sample.trim() || font.name;
  const type: CSSProperties = {
    fontFamily: font.family,
    fontWeight: controls.weight,
    letterSpacing: `${controls.tracking}em`,
  };
  const wear = (role: FontRole) =>
    setTheme((t) => ({ ...t, fonts: { ...t.fonts, [role]: t.fonts[role] === id ? "style" : id } }));
  return (
    <article ref={ref} className="border-b border-line">
      <Collapsible>
        <div className="relative flex items-center gap-4">
          <CollapsibleTrigger className="group/face flex min-w-0 flex-1 cursor-pointer items-center gap-x-6 gap-y-1 rounded-sm py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:flex-col max-sm:items-stretch">
            <span className="flex w-44 shrink-0 items-center gap-2 text-sm font-medium max-sm:w-full">
              <ChevronRight className="size-4 shrink-0 text-subtle-foreground transition-transform duration-fast group-hover/face:text-foreground group-data-[state=open]/face:rotate-90 motion-reduced:transition-none" />
              <span className="truncate">{font.name}</span>
            </span>
            <span
              className={cn(
                "block min-w-0 flex-1 truncate transition-opacity duration-base motion-reduced:transition-none",
                !ready && "opacity-0",
              )}
              style={{ ...type, fontSize: controls.size, lineHeight: controls.leading }}
            >
              {text}
            </span>
          </CollapsibleTrigger>
          <Button
            size="sm"
            variant={picked ? "secondary" : "ghost"}
            disabled={!picked && full}
            aria-pressed={picked}
            aria-label={`Compare ${font.name}`}
            title={!picked && full ? "Four faces at most" : undefined}
            onClick={() => onPick(id)}
            className={cn("max-sm:absolute max-sm:top-1.5 max-sm:right-0", !picked && "text-muted-foreground")}
          >
            {picked ? <Check /> : <Plus />}
            Compare
          </Button>
        </div>
        <CollapsibleContent>
          <div className="grid gap-x-10 gap-y-6 pt-2 pb-8 sm:pl-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-2">
              {STEPS.map((px) => (
                <p key={px} className="flex items-baseline gap-4">
                  <span className="w-8 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{px}</span>
                  <span
                    className="min-w-0 flex-1 truncate"
                    style={{ ...type, fontSize: px, lineHeight: Math.max(1.1, controls.leading - 0.1) }}
                  >
                    {text}
                  </span>
                </p>
              ))}
            </div>
            <div className="min-w-0 space-y-4 text-sm">
              <p className="text-muted-foreground">
                {GENRE_SHORT[font.genre]}, {isVariableFont(font) ? "every weight in one file" : "one file a weight"}.
              </p>
              <div className="space-y-2">
                <p className="text-muted-foreground">Use it on this site for</p>
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_META.map(({ role }) => (
                    <ToggleChip key={role} pressed={theme.fonts[role] === id} onClick={() => wear(role)}>
                      {ROLES[role]}
                    </ToggleChip>
                  ))}
                </div>
              </div>
              <CopyLine text={fontInstallCommand([id])} />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </article>
  );
}

export function ExploreView({
  controls,
  onControlsChange,
  compareIds,
  onToggleCompare,
  onOpenCompare,
}: {
  controls: TypographyControls;
  onControlsChange: (next: TypographyControls) => void;
  compareIds: readonly FontId[];
  onToggleCompare: (id: FontId) => void;
  onOpenCompare: () => void;
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<FontGenre | "all">("all");
  const drawn = useDeferredValue(controls);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FONT_GENRES.filter((g) => genre === "all" || g.id === genre)
      .map((g) => ({
        genre: g,
        fonts: FONTS.filter(
          (f) => f.genre === g.id && `${f.name} ${f.id} ${f.genre} ${f.pkg}`.toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.fonts.length > 0);
  }, [query, genre]);

  return (
    <div>
      <div className="z-20 -mx-2 space-y-3 bg-background px-2 py-3 md:sticky md:top-12">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search fonts"
              aria-label="Search fonts"
            />
          </div>
          <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
            <SegmentedControl
              label="Genre"
              value={genre}
              onValueChange={setGenre}
              options={[
                { value: "all", label: "All" },
                ...FONT_GENRES.map((g) => ({ value: g.id, label: GENRE_SHORT[g.id] })),
              ]}
            />
          </div>
          {compareIds.length > 1 && (
            <Button className="ml-auto" variant="outline" onClick={onOpenCompare}>
              Compare {compareIds.length}
            </Button>
          )}
        </div>
        <TypographyControlBar controls={controls} onChange={onControlsChange} />
      </div>

      {sections.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center text-sm text-muted-foreground">
          <p>
            No face by the name of “{query.trim()}”{genre !== "all" && ` in ${GENRE_SHORT[genre]}`}.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setQuery("");
              setGenre("all");
            }}
          >
            Show every face
          </Button>
        </div>
      ) : (
        sections.map(({ genre: g, fonts }) => (
          <section key={g.id} aria-label={g.name} className="mt-6">
            <h2 className="flex gap-2 border-b border-line pb-2 font-mono text-xs text-muted-foreground">
              {g.name} <span className="tabular-nums">{fonts.length}</span>
            </h2>
            {fonts.map((font) => (
              <Face
                key={font.id}
                font={font}
                controls={drawn}
                picked={compareIds.includes(font.id as FontId)}
                full={compareIds.length >= 4}
                onPick={onToggleCompare}
              />
            ))}
          </section>
        ))
      )}
    </div>
  );
}
