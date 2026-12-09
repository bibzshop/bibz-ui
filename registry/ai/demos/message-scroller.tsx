import { useEffect, useRef, useState } from "react";

import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerJumpButton,
  MessageScrollerRail,
  MessageScrollerTurn,
  type MessageScrollerTurnRole,
} from "@/registry/ai/ui/message-scroller";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { SendIcon, SparklesIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

interface DemoTurn {
  id: string;
  role: MessageScrollerTurnRole;
  text: string;
}

const OLDER_TURNS: DemoTurn[] = [
  {
    id: "turn-0",
    role: "user",
    text: "Which services touched the checkout schema in the last sprint?",
  },
  {
    id: "turn-1",
    role: "assistant",
    text: "Two services modified `checkout_orders`: `billing-worker` added `tax_region` on Monday and `orders-api` backfilled `currency_code` on Wednesday.",
  },
];

const INITIAL_TURNS: DemoTurn[] = [
  {
    id: "turn-2",
    role: "user",
    text: "Audit the p99 spike on checkout-api after the 14:20 deploy.",
  },
  {
    id: "turn-3",
    role: "assistant",
    text: "I compared traces before and after 14:20 UTC. `POST /v2/checkout/confirm` jumped from 84 ms to 612 ms p99 because the idempotency lookup lost its composite index scan.",
  },
  {
    id: "turn-4",
    role: "user",
    text: "Draft the migration to restore the index without locking writes.",
  },
  {
    id: "turn-5",
    role: "assistant",
    text: "Use `CREATE INDEX CONCURRENTLY idx_orders_idem_tenant ON checkout_orders (tenant_id, idempotency_key)` followed by `ANALYZE checkout_orders`. Zero write locks, estimated build time ~18s on prod volume.",
  },
];

const STREAM_REPLY =
  "Ran the dry-run against staging replica: query plan switched back to Index Only Scan, p99 dropped from 612 ms to 41 ms, and buffer reads fell by 94%. Ready to open the PR when you are.";

function TurnBubble({ turn }: { turn: DemoTurn }) {
  const isUser = turn.role === "user";
  return (
    <div className={cn("flex flex-col gap-1.5", isUser ? "items-end" : "items-start")}>
      <span className="text-[11px] font-medium text-muted-foreground">{isUser ? "You" : "Agent"}</span>
      <div
        className={cn(
          "max-w-[85%] break-words rounded-(--card-radius) px-3.5 py-2.5 text-sm leading-relaxed @max-sm/scroller:max-w-[92%]",
          isUser ? "bg-primary text-primary-foreground" : "border border-line bg-surface-raised text-foreground",
        )}
      >
        {turn.text}
      </div>
    </div>
  );
}

export default function MessageScrollerDemo() {
  const [turns, setTurns] = useState<DemoTurn[]>(INITIAL_TURNS);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [tracking, setTracking] = useState(true);
  const counterRef = useRef(6);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const handleLoadOlder = () => {
    if (!hasMore || isLoadingOlder) return;
    setIsLoadingOlder(true);
    window.setTimeout(() => {
      setTurns((prev) => [...OLDER_TURNS, ...prev]);
      setHasMore(false);
      setIsLoadingOlder(false);
    }, 350);
  };

  const handleSendAndStream = () => {
    if (isStreaming) return;
    const userId = `turn-${counterRef.current++}`;
    const assistantId = `turn-${counterRef.current++}`;

    setTurns((prev) => [
      ...prev,
      { id: userId, role: "user", text: "Verify the index plan on staging and summarize the latency impact." },
    ]);

    setIsStreaming(true);
    const words = STREAM_REPLY.split(" ");
    let index = 0;

    setTurns((prev) => [...prev, { id: assistantId, role: "assistant", text: "" }]);

    timerRef.current = window.setInterval(() => {
      index += 3;
      const chunk = words.slice(0, index).join(" ");
      setTurns((prev) => prev.map((t) => (t.id === assistantId ? { ...t, text: chunk } : t)));
      if (index >= words.length) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsStreaming(false);
      }
    }, 85);
  };

  return (
    <div className="flex h-[28rem] w-[42rem] max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-base shadow-base">
      <div className="flex flex-wrap items-center justify-between gap-2 border-line border-b bg-surface-raised px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SparklesIcon className="size-3.5 text-muted-foreground" />
          <span className="whitespace-nowrap font-medium text-foreground text-xs">Agent Thread</span>
          <Badge variant="secondary" className="font-mono text-[10px] tabular-nums">
            {turns.length} turns
          </Badge>
          <Badge variant={tracking ? "outline" : "secondary"} className="text-[10px]">
            {tracking ? "Following" : "Scroll paused"}
          </Badge>
        </div>

        <Button type="button" size="xs" variant="default" disabled={isStreaming} onClick={handleSendAndStream}>
          <SendIcon className="size-3" />
          <span>{isStreaming ? "Streaming…" : "Send & stream"}</span>
        </Button>
      </div>

      <MessageScroller
        isStreaming={isStreaming}
        hasMore={hasMore}
        isLoadingOlder={isLoadingOlder}
        onLoadOlder={handleLoadOlder}
        onTrackingChange={setTracking}
      >
        <MessageScrollerContent>
          {turns.map((turn) => (
            <MessageScrollerTurn key={turn.id} id={turn.id} role={turn.role} label={turn.text}>
              <TurnBubble turn={turn} />
            </MessageScrollerTurn>
          ))}
        </MessageScrollerContent>
        <MessageScrollerRail />
        <MessageScrollerJumpButton />
      </MessageScroller>
    </div>
  );
}

export const variants = {
  "Streaming Jump Pill": () => (
    <div className="flex h-72 w-[36rem] max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-base">
      <MessageScroller isStreaming>
        <MessageScrollerContent>
          {INITIAL_TURNS.map((turn) => (
            <MessageScrollerTurn key={turn.id} id={`v-${turn.id}`} role={turn.role} label={turn.text}>
              <TurnBubble turn={turn} />
            </MessageScrollerTurn>
          ))}
        </MessageScrollerContent>
        <MessageScrollerJumpButton forceShow />
      </MessageScroller>
    </div>
  ),
  "Without Rail": () => (
    <div className="flex h-64 w-[36rem] max-w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-base">
      <MessageScroller showRail={false}>
        <MessageScrollerContent innerClassName="pr-4">
          {INITIAL_TURNS.slice(0, 2).map((turn) => (
            <MessageScrollerTurn key={turn.id} id={`nr-${turn.id}`} role={turn.role}>
              <TurnBubble turn={turn} />
            </MessageScrollerTurn>
          ))}
        </MessageScrollerContent>
      </MessageScroller>
    </div>
  ),
};

export const props = [
  {
    name: "isStreaming",
    type: "boolean",
    default: "false",
    description: "Marks active response streaming for live indicators on the jump pill.",
  },
  {
    name: "anchorNewUserTurn",
    type: "boolean",
    default: "true",
    description: "Anchors a newly appended user turn near the top with dynamic breathing room below.",
  },
  {
    name: "anchorTopOffset",
    type: "number",
    default: "20",
    description: "Top offset in pixels when anchoring or jumping to a turn.",
  },
  {
    name: "followThreshold",
    type: "number",
    default: "48",
    description: "Pixel distance from the bottom considered at-bottom for smart stream tracking.",
  },
  {
    name: "hasMore / isLoadingOlder / onLoadOlder",
    type: "boolean / boolean / () => void | Promise<void>",
    description: "Controls jitter-free prepending of older conversation history.",
  },
  {
    name: "autoLoadOlder",
    type: "boolean",
    default: "false",
    description: "Automatically invokes onLoadOlder when the top sentinel enters view.",
  },
  {
    name: "showRail",
    type: "boolean",
    default: "true",
    description: "Renders the right-edge hairline jump rail with hover snippet previews.",
  },
  {
    name: "onTrackingChange",
    type: "(tracking: boolean) => void",
    description: "Called whenever smart stream tracking engages or pauses.",
  },
];
