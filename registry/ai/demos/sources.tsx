import { useEffect, useState } from "react";

import type { Source } from "@/registry/ai/lib/source-utils";
import { Button } from "@/registry/base/ui/button";
import { SourceCards, SourcesSheet, SourcesStrip } from "@/registry/ai/ui/sources";
import { RotateCcw } from "@/registry/core/lib/icons";

const sources: Source[] = [
  {
    url: "https://www.tap.pt/en/flights/paris-lisbon",
    title: "Paris to Lisbon flights",
    snippet: "Direct flights from €39.",
  },
  {
    url: "https://www.skyscanner.net/routes/pari/lis",
    title: "Cheap flights Paris – Lisbon",
    snippet: "Prices for Friday.",
  },
  { url: "https://www.easyjet.com/en/routes/paris-lisbon", title: "easyJet Paris – Lisbon" },
  { url: "https://en.wikipedia.org/wiki/Humberto_Delgado_Airport", title: "Humberto Delgado Airport" },
  { url: "https://www.lisbon-airport.com/arrivals", title: "Arrivals board" },
];

/** Sources arrive one at a time, as a search turn reads them. */
export default function SourcesDemo() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count >= sources.length) return undefined;
    const id = setTimeout(() => setCount((n) => n + 1), count === 0 ? 400 : 650);
    return () => clearTimeout(id);
  }, [count]);
  const arrived = sources.slice(0, count);
  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-5">
      <SourceCards sources={arrived} onOpen={() => setOpen(true)} />
      <SourcesStrip sources={arrived} onOpen={() => setOpen(true)} />
      <Button variant="ghost" size="sm" disabled={count < sources.length} onClick={() => setCount(0)}>
        <RotateCcw /> Replay
      </Button>
      <SourcesSheet sources={sources} open={open} onOpenChange={setOpen} />
    </div>
  );
}

export const variants = {
  "Cards, all shown": () => <SourceCards className="max-w-2xl" sources={sources.slice(0, 3)} />,
  Strip: () => <SourcesStrip sources={sources} onOpen={() => {}} />,
};

export const props = [
  { name: "sources", type: "Source[]", description: "{ url, title?, snippet? }" },
  {
    name: "faviconUrl",
    type: "(domain: string) => string",
    description: "Your favicon proxy; a lettered tile otherwise.",
  },
  { name: "onOpen", type: "() => void", description: 'SourcesStrip / SourceCards ("+N" card): open your sheet.' },
  { name: "max", type: "number", default: "4", description: 'SourceCards: cards shown, the "+N" card included.' },
];
