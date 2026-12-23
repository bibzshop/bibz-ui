import { citationIndex, glueCitations, type Source } from "@/registry/ai/lib/source-utils";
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

const answer = `An effect's cleanup runs before the next effect and on unmount [1](https://react.dev/reference/react/useEffect), so clearing the timer there cancels the pending call [2](https://developer.mozilla.org/en-US/docs/Web/API/setTimeout). You can try both in a [small playground](https://example.com/playground).`;

export default function CitationsDemo() {
  return (
    <div className="max-w-xl text-[0.9375rem] leading-relaxed">
      <CitationProvider value={{ citations: citationIndex(answer, sources) }}>
        <MessageResponse components={{ a: CitationLink }}>{glueCitations(answer)}</MessageResponse>
      </CitationProvider>
    </div>
  );
}

/** A page the agent read opens at once; a link the model wrote itself asks first and shows where it goes. */
export const variants = {
  "Not a source": () => (
    <div className="max-w-xl text-[0.9375rem] leading-relaxed">
      <MessageResponse components={{ a: CitationLink }}>
        {"The full log is on [the build page](https://ci.example.com/runs/4821?token=abc), or see https://example.com."}
      </MessageResponse>
    </div>
  ),
};

export const props = [
  {
    name: "citations",
    type: "Map<string, Citation>",
    description: "CitationProvider: citationIndex(answer, sources).",
  },
  { name: "faviconUrl", type: "(domain: string) => string" },
  { name: "labels", type: "Partial<CitationLabels>", description: "The confirmation dialog's texts." },
];
