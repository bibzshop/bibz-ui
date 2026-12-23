import {
  Message,
  MessageAction,
  MessageActions,
  MessageBranch,
  MessageBranchContent,
  MessageBranchNext,
  MessageBranchPage,
  MessageBranchPrevious,
  MessageBranchSelector,
  MessageContent,
  MessageResponse,
  MessageToolbar,
} from "@/registry/ai/ui/message";
import { Copy, RefreshCw } from "@/registry/core/lib/icons";

const answer = `Keep the raw value for the field, and search with a copy that follows it **300 ms** later:

\`\`\`ts
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}
\`\`\`

- Each keystroke clears the timer of the one before it, so only the last one gets through.
- Pass \`useDebounced(query)\` to your fetch, never to the \`<input>\`: the field must stay instant.`;

const report = `### What slowed the page down

The home page went from **1.2 s** to **3.8 s** on Tuesday, for two reasons:

1. The hero image is served at 4,200 px wide, uncompressed.
2. \`/api/recommendations\` is awaited before the first byte:
   - 900 ms at the median
   - 2.4 s for one visitor in twenty

> Both landed with release 418. The image alone accounts for 60% of the difference.

| Fix | Gain | Effort |
| --- | ---: | --- |
| Serve the hero as AVIF, 1,600 px | 1.6 s | 1 hour |
| Stream the recommendations | 0.9 s | half a day |

I would ship the image today and plan the second one.`;

export default function MessageDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Message from="user">
        <MessageContent>How do I debounce a search input in React?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          <MessageResponse>{answer}</MessageResponse>
        </MessageContent>
        <MessageActions>
          <MessageAction tooltip="Copy">
            <Copy className="size-3.5" />
          </MessageAction>
          <MessageAction tooltip="Regenerate">
            <RefreshCw className="size-3.5" />
          </MessageAction>
        </MessageActions>
      </Message>
    </div>
  );
}

export const variants = {
  "A long answer": () => (
    <Message from="assistant" className="max-w-2xl">
      <MessageContent>
        <MessageResponse>{report}</MessageResponse>
      </MessageContent>
    </Message>
  ),
  Branches: () => (
    <Message from="assistant" className="max-w-xl">
      <MessageBranch>
        <MessageBranchContent>
          <MessageContent key="a">
            <MessageResponse>Use **Postgres** — you already run it, and the data is relational.</MessageResponse>
          </MessageContent>
          <MessageContent key="b">
            <MessageResponse>Use **SQLite** — one file, no server, fine for a single-user tool.</MessageResponse>
          </MessageContent>
        </MessageBranchContent>
        <MessageToolbar>
          <MessageBranchSelector>
            <MessageBranchPrevious />
            <MessageBranchPage />
            <MessageBranchNext />
          </MessageBranchSelector>
        </MessageToolbar>
      </MessageBranch>
    </Message>
  ),
  Streaming: () => (
    <Message from="assistant" className="max-w-xl">
      <MessageContent>
        <MessageResponse isAnimating caret="block">
          {"The three slowest queries all scan `events` without an index on `created_"}
        </MessageResponse>
      </MessageContent>
    </Message>
  ),
};

export const props = [
  { name: "from", type: '"user" | "assistant" | "system"', description: "Message: the user sits right in a bubble." },
  { name: "children", type: "string", description: "MessageResponse: the markdown, streamed or whole." },
  { name: "isAnimating", type: "boolean", description: "MessageResponse: the text is still growing." },
  {
    name: "plugins",
    type: "PluginConfig",
    description: "MessageResponse: add math, mermaid or CJK to the code plugin.",
  },
];
