import { useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { Maximize } from "@/registry/core/lib/icons";
import { BLOCK_KINDS, blockKind, COMPONENTS, type Entry } from "../catalog";
import { Fullscreen } from "../fullscreen";
import { Meta } from "../meta";
import { Page, PageHeader } from "../page";
import { Tile } from "../tile";

const BLOCKS = COMPONENTS.filter((e) => e.family === "blocks");
const KINDS = BLOCK_KINDS.map((k) => ({ ...k, items: BLOCKS.filter((e) => blockKind(e) === k.id) })).filter(
  (k) => k.items.length > 0,
);

export function BlocksPage() {
  const [params, setParams] = useSearchParams();
  const only = KINDS.find((k) => k.id === params.get("kind"));
  const [full, setFull] = useState<Entry | null>(null);
  return (
    <Page>
      <Meta title="Blocks" description={`${BLOCKS.length} whole screens, ready to fill with your data.`} />
      <PageHeader title="Blocks" lead="Whole screens, ready to fill with your data." />
      <div className="sticky top-12 z-20 -mx-4 -mt-4 overflow-x-auto bg-background px-4 py-3 [scrollbar-width:none] sm:-mx-2 sm:px-2">
        <ToggleGroup
          type="single"
          size="sm"
          spacing={1}
          value={only?.id ?? "all"}
          onValueChange={(kind) =>
            setParams(kind && kind !== "all" ? { kind } : {}, { replace: true, preventScrollReset: true })
          }
          aria-label="Kind of screen"
          className="w-max"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          {KINDS.map((k) => (
            <ToggleGroupItem key={k.id} value={k.id}>
              {k.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-16">
        {(only ? [only] : KINDS).map((k) => (
          <section key={k.id} aria-labelledby={`kind-${k.id}`}>
            <h2 id={`kind-${k.id}`} className="mb-5 text-lg font-semibold tracking-tight type-display">
              {k.label}
            </h2>
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 lg:grid-cols-2">
              {k.items.map((e) => (
                <Tile
                  key={e.name}
                  item={e}
                  stage={1180}
                  preview="aspect-[16/10]"
                  action={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${e.title ?? e.name}, full screen`}
                      title="Full screen"
                      onClick={() => setFull(e)}
                    >
                      <Maximize />
                    </Button>
                  }
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      {full && <Fullscreen name={full.name} title={full.title ?? full.name} onClose={() => setFull(null)} />}
    </Page>
  );
}
