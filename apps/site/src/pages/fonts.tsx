/**
 * Typography & Font Pairing Studio: explore all Fontsource faces with live
 * controls, compare 2–4 faces side-by-side or overlaid, and compose multi-font
 * pairings across realistic UI and editorial blocks.
 */
import { useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { FONTS, type FontId } from "@/registry/core/lib/fonts";
import { ArrowLeftRight, Compass, RotateCcw, Sparkles } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { CompareView } from "../fonts-studio/compare-view";
import {
  CURATED_PAIRINGS,
  DEFAULT_COMPARE_IDS,
  DEFAULT_TYPOGRAPHY,
  getFontOrNull,
  ROLE_META,
  type TypographyControls,
} from "../fonts-studio/data";
import { ExploreView } from "../fonts-studio/explore-view";
import { type ActivePairing, PairingsView } from "../fonts-studio/pairings-view";
import { Page, PageHeader, Panel } from "../page";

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

  const hasCustomThemeFonts =
    theme.fonts.display !== "style" || theme.fonts.body !== "style" || theme.fonts.code !== "style";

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

  return (
    <Page>
      <PageHeader
        title="Fonts"
        lead={
          <>
            {FONTS.length} self-hosted Fontsource faces across five genres. Explore and inspect type scales, compare
            faces side-by-side or overlaid, and compose Display, Body, and Code pairings across live UI blocks.
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Active site fonts:</span>
          {ROLE_META.map(({ role, label }) => {
            const picked = getFontOrNull(theme.fonts[role]);
            return (
              <Badge key={role} variant={picked ? "soft" : "outline"} size="md">
                <span className="text-muted-foreground">{label}:</span>
                <span className="font-medium text-foreground">{picked ? picked.name : "Style default"}</span>
              </Badge>
            );
          })}
          {hasCustomThemeFonts && (
            <Button type="button" size="xs" variant="ghost" onClick={resetThemeFonts}>
              <RotateCcw className="size-3" />
              Reset to style
            </Button>
          )}
        </div>
      </PageHeader>

      <Panel className="pt-4 sm:pt-6">
        <Tabs value={mode} onValueChange={(v) => setMode(v as StudioMode)}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <TabsList variant="pills" size="lg">
              <TabsTrigger value="explore">
                <Compass />
                Explore
                <span className="ml-0.5 font-mono text-[11px] opacity-75">{FONTS.length}</span>
              </TabsTrigger>
              <TabsTrigger value="compare">
                <ArrowLeftRight />
                Compare
                <span className="ml-0.5 font-mono text-[11px] opacity-75">{compareIds.length}</span>
              </TabsTrigger>
              <TabsTrigger value="pairings">
                <Sparkles />
                Pairings &amp; Blocks
              </TabsTrigger>
            </TabsList>

            <p className="text-xs text-muted-foreground">
              {mode === "explore" &&
                `Browse all ${FONTS.length} faces, adjust live controls, or pick up to 4 to compare.`}
              {mode === "compare" && "Edit specimen text in any card to compare rhythm, width, glyphs, and UI."}
              {mode === "pairings" && "Preview curated or custom Display + Body + Mono trios across real blocks."}
            </p>
          </div>

          <TabsContent value="explore">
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
          </TabsContent>

          <TabsContent value="compare">
            <CompareView
              compareIds={compareIds}
              onCompareIdsChange={setCompareIds}
              controls={controls}
              onControlsChange={setControls}
            />
          </TabsContent>

          <TabsContent value="pairings">
            <PairingsView
              pairing={pairing}
              onPairingChange={setPairing}
              onSendToCompare={(ids) => {
                setCompareIds(ids.slice(0, 4));
                setMode("compare");
              }}
            />
          </TabsContent>
        </Tabs>
      </Panel>
    </Page>
  );
}
