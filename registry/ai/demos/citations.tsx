import { citationIndex, type Source } from "@/registry/ai/lib/source-utils";
import { CitationLink, CitationProvider } from "@/registry/ai/ui/citations";
import { MessageResponse } from "@/registry/ai/ui/message";

const sources: Source[] = [
  {
    url: "https://react.dev/reference/react/useEffect",
    title: "useEffect – React",
    snippet: "useEffect is a React Hook that lets you synchronize a component with an external system.",
  },
  { url: "https://developer.mozilla.org/en-US/docs/Web/API/setTimeout", title: "setTimeout() – MDN" },
];

const answer = `An effect's cleanup runs before the next effect and on unmount [1](https://react.dev/reference/react/useEffect), so clearing the timer there cancels the pending call [2](https://developer.mozilla.org/en-US/docs/Web/API/setTimeout). There is also a [handy playground](https://example.com/playground) — not one of the pages read, so it asks first.`;

export default function CitationsDemo() {
  return (
    <div className="max-w-xl text-sm leading-relaxed">
      <CitationProvider value={{ citations: citationIndex(answer, sources) }}>
        <MessageResponse components={{ a: CitationLink }}>{answer}</MessageResponse>
      </CitationProvider>
    </div>
  );
}

export const props = [
  {
    name: "citations",
    type: "Map<string, Citation>",
    description: "CitationProvider: citationIndex(answer, sources).",
  },
  { name: "faviconUrl", type: "(domain: string) => string" },
  { name: "labels", type: "Partial<CitationLabels>", description: "The confirmation dialog's texts." },
];
