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

const answer = `Here is a debounced search hook:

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

- It waits **300 ms** after the last keystroke.
- The cleanup cancels the pending update.`;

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
