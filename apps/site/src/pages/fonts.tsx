/**
 * Typography & Font Pairing Studio: explore all Fontsource faces with live
 * controls, compare 2–4 faces side-by-side or overlaid, and compose multi-font
 * pairings across realistic UI and editorial blocks.
 */
import { lazy, Suspense, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { FONTS, type FontId } from "@/registry/core/lib/fonts";
import { RotateCcw } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { SKINS, type StyleDefaults } from "@/registry/core/lib/theme-options";
import {
  CURATED_PAIRINGS,
  DEFAULT_COMPARE_IDS,
  DEFAULT_TYPOGRAPHY,
  getFontOrNull,
  ROLE_META,
  type TypographyControls,
} from "../fonts-studio/data";
import type { ActivePairing } from "../fonts-studio/pairings-view";
import { Meta } from "../meta";
import { Page, PageHeader } from "../page";

const ExploreView = lazy(async () => ({ default: (await import("../fonts-studio/explore-view")).ExploreView }));
const CompareView = lazy(async () => ({ default: (await import("../fonts-studio/compare-view")).CompareView }));
const PairingsView = lazy(async () => ({ default: (await import("../fonts-studio/pairings-view")).PairingsView }));

type StudioMode = "explore" | "compare" | "pairings";

export function FontsPage() {
  const { theme, setTheme } = useTheme();
  const [mode, setMode] = useState<StudioMode>("explore");
  const [controls, setControls] = useState<TypographyControls>(DEFAULT_TYPOGRAPHY);
  const [compareIds, setCompareIds] = useState<readonly FontId[]>(DEFAULT_COMPARE_IDS);
  const [pairing, setPairing] = useState<ActivePairing>(() => {
    const first = CURATED_PAIRINGS[0];
    return first
      ? { display: first.display, body: first.body, code: first.code }
      : { display: "plus-jakarta-sans", body: "inter", code: "jetbrains-mono" };
  });

  // What the site or its style proposes is no change of the reader's.
  const style = SKINS.find((k) => k.id === theme.skin)?.defaults as StyleDefaults | undefined;
  const hasCustomThemeFonts = ROLE_META.some(
    ({ role }) => !["style", "geist", "geist-mono", style?.fonts?.[role]].includes(theme.fonts[role]),
  );

  const toggleCompare = (id: FontId) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const resetThemeFonts = () => {
    setTheme((t) => ({ ...t, fonts: { display: "style", body: "style", code: "style" } }));
  };

  const worn = ROLE_META.map(
    ({ role, label }) => `${label} ${getFontOrNull(theme.fonts[role])?.name ?? "from the style"}`,
  );
  return (
    <Page>
      <Meta title="Fonts" description={`${FONTS.length} self-hosted faces to explore, compare and pair.`} />
      <PageHeader
        title="Fonts"
        lead={
          mode === "compare"
            ? "Up to four faces on the same words. Type your own."
            : mode === "pairings"
              ? "Three faces at work together: titles, text and code."
              : `${FONTS.length} faces, all self-hosted. Set the words, pick the ones to compare.`
        }
      >
        <SegmentedControl
          label="Fonts"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: "explore", label: "Explore" },
            { value: "compare", label: `Compare ${compareIds.length}` },
            { value: "pairings", label: "Pair" },
          ]}
        />
      </PageHeader>

      {hasCustomThemeFonts && (
        <p className="-mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          The site wears: {worn.join(", ")}.
          <Button type="button" size="xs" variant="outline" onClick={resetThemeFonts}>
            <RotateCcw />
            Reset
          </Button>
        </p>
      )}

      <Suspense fallback={<div className="h-[36rem]" />}>
        {mode === "explore" && (
          <ExploreView
            controls={controls}
            onControlsChange={setControls}
            compareIds={compareIds}
            onToggleCompare={toggleCompare}
            onOpenCompare={() => {
              if (compareIds.length < 2) {
                const fallback: FontId[] = [...compareIds];
                for (const id of DEFAULT_COMPARE_IDS) {
                  if (fallback.length >= 2) break;
                  if (!fallback.includes(id)) fallback.push(id);
                }
                setCompareIds(fallback);
              }
              setMode("compare");
            }}
          />
        )}
        {mode === "compare" && (
          <CompareView
            compareIds={compareIds}
            onCompareIdsChange={setCompareIds}
            controls={controls}
            onControlsChange={setControls}
          />
        )}
        {mode === "pairings" && (
          <PairingsView
            pairing={pairing}
            onPairingChange={setPairing}
            onSendToCompare={(ids) => {
              setCompareIds(ids.slice(0, 4));
              setMode("compare");
            }}
          />
        )}
      </Suspense>
    </Page>
  );
}
