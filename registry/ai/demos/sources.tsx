import { useState } from "react";

import type { Source } from "@/registry/ai/lib/source-utils";
import { SourcesSheet, SourcesStrip } from "@/registry/ai/ui/sources";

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

export default function SourcesDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SourcesStrip sources={sources} onOpen={() => setOpen(true)} />
      <SourcesSheet sources={sources} open={open} onOpenChange={setOpen} />
    </>
  );
}

export const props = [
  { name: "sources", type: "Source[]", description: "{ url, title?, snippet? }" },
  {
    name: "faviconUrl",
    type: "(domain: string) => string",
    description: "Your favicon proxy; a lettered tile otherwise.",
  },
  { name: "onOpen", type: "() => void", description: "SourcesStrip: open your sheet." },
];
