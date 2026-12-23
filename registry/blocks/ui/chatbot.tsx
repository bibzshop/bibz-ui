"use client";

/**
 * Chatbot — a finished chat with an agent: past conversations on the side (a drawer on a phone), the
 * thread with what the agent did kept quiet (`reasoning`, `tool`, `plan` open on a click), a card
 * when it needs a permission, its `sources`, and a composer that holds the `model-selector`.
 *
 *   <Chatbot respond={async function* (prompt, { signal }) { yield* api.stream(prompt, signal); }} />
 *
 * `respond` answers a prompt: text pieces as they come, or a promise of the whole text. Its `signal`
 * is aborted by the stop button, and a rejection shows as an error with "Try again". Without it the
 * block plays a canned reply. Other props: `initialSessions`, `models`, `efforts`, `defaultModelId`,
 * `defaultSidebarOpen`, `defaultEffect` (behind the welcome screen), `onSendMessage`,
 * `onApprovalResolve`.
 */
import * as React from "react";
import type { ChatStatus, ToolState } from "@/registry/ai/lib/ai-types";
import { citationIndex, type Source } from "@/registry/ai/lib/source-utils";
import { Action, Actions, CopyAction } from "@/registry/ai/ui/actions";
import type { ApprovalResolution } from "@/registry/ai/ui/approval-card/approval-card";
import { PermissionApproval } from "@/registry/ai/ui/approval-card/approval-variants";
import { CitationLink, CitationProvider } from "@/registry/ai/ui/citations";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/registry/ai/ui/code-block";
import {
  ContextGauge,
  ContextGaugeBar,
  ContextGaugeHeader,
  ContextGaugeLegend,
  ContextGaugeRing,
  type ContextSegment,
  TokenMeter,
} from "@/registry/ai/ui/context-gauge";
import { Message, MessageContent, MessageResponse } from "@/registry/ai/ui/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerJumpButton,
  MessageScrollerRail,
  MessageScrollerTurn,
} from "@/registry/ai/ui/message-scroller";
import { type EffortOption, type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";
import { Plan, PlanContent, PlanHeader } from "@/registry/ai/ui/plan";
import {
  PromptInput,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/registry/ai/ui/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/registry/ai/ui/reasoning";
import { Shimmer } from "@/registry/ai/ui/shimmer";
import { SourcesSheet, SourcesStrip } from "@/registry/ai/ui/sources";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { Alert, AlertDescription } from "@/registry/base/ui/alert";
import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Separator } from "@/registry/base/ui/separator";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import { ListChecks, PanelLeft, RotateCcw, SquarePen, ThumbsDown, ThumbsUp, Trash2 } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { EffectSurface } from "@/registry/fx/ui/effect-surface";

// ── Types ────────────────────────────────────────────────────────────────────

export interface ChatbotToolCall {
  readonly id: string;
  readonly name: string;
  readonly state: ToolState;
  readonly input: unknown;
  readonly output?: unknown;
  readonly errorText?: string;
}

export interface ChatbotPlanStep {
  readonly id: string;
  readonly label: string;
  readonly status: StatusMarkStatus;
}

export interface ChatbotPlan {
  readonly title: string;
  readonly description?: string;
  readonly steps: readonly ChatbotPlanStep[];
}

export interface ChatbotApproval {
  readonly id: string;
  readonly tool: string;
  readonly target: string;
  readonly input?: unknown;
  readonly notes?: readonly string[];
  readonly proposedRule?: string;
  readonly decision?: "allow" | "allow-always" | "deny";
}

export interface ChatbotCodeSnippet {
  readonly filename: string;
  readonly language: string;
  readonly code: string;
}

export interface ChatbotTurn {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly createdAt: string;
  readonly reasoning?: {
    readonly label: string;
    readonly trace: string;
    readonly streaming?: boolean;
  };
  readonly tools?: readonly ChatbotToolCall[];
  readonly plan?: ChatbotPlan;
  readonly approval?: ChatbotApproval;
  readonly code?: ChatbotCodeSnippet;
  readonly sources?: readonly Source[];
  readonly followUps?: readonly { readonly title: string; readonly description?: string }[];
  readonly rating?: "up" | "down";
  /** The reply failed: the reason, shown with "Try again". */
  readonly error?: string;
}

export interface ChatbotSession {
  readonly id: string;
  readonly title: string;
  readonly updatedAt: string;
  readonly group: "Today" | "Yesterday" | "Earlier";
  readonly modelId: string;
  readonly tokensUsed: number;
  readonly turns: readonly ChatbotTurn[];
}

export type ChatbotEffect = "none" | "dither" | "grainient";

export interface ChatbotProps extends React.ComponentProps<"div"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Initial conversation sessions. Defaults to rich multi-turn fixtures. */
  readonly initialSessions?: readonly ChatbotSession[];
  /** Selectable models shown in the top bar. */
  readonly models?: readonly ModelOption[];
  /** Optional reasoning effort levels shown in the model selector. */
  readonly efforts?: readonly EffortOption[];
  /** Initial selected model id when starting a fresh session. */
  readonly defaultModelId?: string;
  /** An effect behind the welcome screen. Default `"none"`. */
  readonly defaultEffect?: ChatbotEffect;
  /** Whether the session history sidebar starts expanded. Default `true`. */
  readonly defaultSidebarOpen?: boolean;
  /** Answers a prompt: pieces of text as they come, or the whole text. Without it, a canned reply. */
  readonly respond?: (
    prompt: string,
    context: { readonly session: ChatbotSession; readonly signal: AbortSignal },
  ) => AsyncIterable<string> | Promise<string>;
  /** Called whenever the user sends a prompt. */
  readonly onSendMessage?: (sessionId: string, text: string) => void;
  /** Called when an interactive approval card is resolved. */
  readonly onApprovalResolve?: (sessionId: string, turnId: string, resolution: ApprovalResolution) => void;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

export const DEFAULT_CHATBOT_MODELS: readonly ModelOption[] = [
  {
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    description: "For most work",
    contextTokens: 200_000,
    group: "Anthropic",
    efforts: ["low", "medium", "high"],
  },
  {
    id: "claude-opus-5-6",
    name: "Claude Opus 5.6",
    description: "For hard problems",
    contextTokens: 200_000,
    group: "Anthropic",
    efforts: ["medium", "high"],
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    description: "For quick answers",
    contextTokens: 200_000,
    group: "Anthropic",
    efforts: ["low", "medium"],
  },
  {
    id: "qwen-3-coder",
    name: "Qwen 3 Coder",
    description: "Runs on this machine",
    contextTokens: 64_000,
    group: "Local",
    efforts: ["low"],
  },
];

export const DEFAULT_CHATBOT_EFFORTS: readonly EffortOption[] = [
  { id: "low", label: "Fast", description: "Answers at once" },
  { id: "medium", label: "Balanced", description: "Thinks a little" },
  { id: "high", label: "Deep", description: "Takes its time" },
];

const SOURCES: readonly Source[] = [
  {
    url: "https://docs.halden.example/cache/revalidation",
    title: "How the cache is refreshed",
    snippet: "An expired entry is served once more while a single request fetches the new one.",
  },
  {
    url: "https://status.halden.example/2026-11-slow-catalog",
    title: "November: the catalog was slow for 19 minutes",
    snippet: "After a release every server asked the database for the same page at the same time.",
  },
];

const DEFAULT_SESSIONS: readonly ChatbotSession[] = [
  {
    id: "sess-cache",
    title: "Catalog slow after a release",
    updatedAt: "2m ago",
    group: "Today",
    modelId: "claude-sonnet-5-6",
    tokensUsed: 46_200,
    turns: [
      {
        id: "t-u1",
        role: "user",
        createdAt: "10:14",
        text: "The catalog gets slow right after each release. Find out why and prepare a fix.",
      },
      {
        id: "t-a1",
        role: "assistant",
        createdAt: "10:14",
        reasoning: {
          label: "Thought for 3 s",
          trace:
            "The slow minutes start with each release and end when the cache is full again. The same page is fetched many times at once, so the fix is to let one request do the work and share its answer.",
        },
        tools: [
          {
            id: "tool-metrics",
            name: "Read the response times",
            state: "output-available",
            input: { page: "/catalog", window: "6h" },
            output: { usual_ms: 28, after_release_ms: 842, same_page_twice: "63%" },
          },
        ],
        text: "After a release the cache is empty, and **63% of the requests ask for the same page at the same moment**. The [November incident](https://status.halden.example/2026-11-slow-catalog) had the same cause.\n\nThe fix lets the first request do the work and shares its answer with the others, as the [cache guide](https://docs.halden.example/cache/revalidation) suggests.",
        code: {
          filename: "cache/share.ts",
          language: "typescript",
          code: `const running = new Map();

export function share(key, load) {
  const known = running.get(key);
  if (known) return known;

  const request = load();
  running.set(key, request);
  return request;
}`,
        },
        plan: {
          title: "Release it safely",
          steps: [
            { id: "p1", label: "Share requests for the same page", status: "done" },
            { id: "p2", label: "Send it 10% of the traffic", status: "running" },
            { id: "p3", label: "Watch it for an hour, then open it to all", status: "pending" },
          ],
        },
        sources: SOURCES,
        approval: {
          id: "appr-canary",
          tool: "Deploy to production",
          target: "pnpm deploy catalog --traffic 10%",
          input: { service: "catalog", traffic: "10%" },
          notes: ["Goes back on its own if pages take longer than 180 ms"],
          proposedRule: "deploy catalog, 10% at most",
        },
        followUps: [{ title: "Test it under load" }, { title: "Write the status update" }],
      },
    ],
  },
  {
    id: "sess-index",
    title: "Invoice list index",
    updatedAt: "Yesterday",
    group: "Yesterday",
    modelId: "claude-opus-5-6",
    tokensUsed: 28_400,
    turns: [
      {
        id: "t-s2-u1",
        role: "user",
        createdAt: "16:40",
        text: "Does our index on `invoices` cover the billing page?",
      },
      {
        id: "t-s2-a1",
        role: "assistant",
        createdAt: "16:41",
        reasoning: {
          label: "Thought for 2 s",
          trace: "The page filters by workspace and status, then sorts by date. The index has the same three columns.",
        },
        text: "Almost. It finds the rows, but the amount is read from the table each time. Adding `amount` to the index removes that step.",
        followUps: [{ title: "Write the migration" }],
      },
    ],
  },
  {
    id: "sess-contrast",
    title: "Contrast in dark mode",
    updatedAt: "Mon",
    group: "Earlier",
    modelId: "claude-haiku-5-5",
    tokensUsed: 11_900,
    turns: [
      {
        id: "t-s3-u1",
        role: "user",
        createdAt: "09:05",
        text: "Is our gray text readable on dark cards?",
      },
      {
        id: "t-s3-a1",
        role: "assistant",
        createdAt: "09:05",
        text: "Yes. The lowest contrast is **4.8 to 1**, just above the 4.5 the guidelines ask for.",
      },
    ],
  },
];

const STARTER_PROMPTS = [
  "Find what makes a page slow",
  "Review a database migration",
  "Summarize what shipped this week",
  "Explain a failed build",
] as const;

const CITATION_COMPONENTS = { a: CitationLink };

// ── Helpers ──────────────────────────────────────────────────────────────────

/** The canned reply, word by word, so the block can be tried without a server. */
async function* cannedReply(prompt: string, signal: AbortSignal): AsyncGenerator<string> {
  const reply = `I looked into **${prompt.trim()}**. Nothing blocks it: no data changes shape, and it can go out to 10% of the traffic first. Connect \`respond\` to get real answers here.`;
  for (const word of reply.split(/(?<= )/)) {
    await new Promise((resolve) => setTimeout(resolve, 45));
    if (signal.aborted) return;
    yield word;
  }
}

const freshSession = (modelId: string): ChatbotSession => ({
  id: `sess-${Date.now()}`,
  title: "New chat",
  updatedAt: "Just now",
  group: "Today",
  modelId,
  tokensUsed: 0,
  turns: [],
});

// ── Component ────────────────────────────────────────────────────────────────

export function Chatbot({
  initialSessions = DEFAULT_SESSIONS,
  models = DEFAULT_CHATBOT_MODELS,
  efforts = DEFAULT_CHATBOT_EFFORTS,
  defaultModelId = "claude-sonnet-5-6",
  defaultEffect = "none",
  defaultSidebarOpen = true,
  respond,
  onSendMessage,
  onApprovalResolve,
  effect = "inherit",
  className,
  ...props
}: ChatbotProps) {
  // There is always one to write in: with no past conversation, a new one.
  const [sessions, setSessions] = React.useState<ChatbotSession[]>(() =>
    initialSessions.length ? [...initialSessions] : [freshSession(defaultModelId)],
  );
  const [activeSessionId, setActiveSessionId] = React.useState(sessions[0]?.id);
  const [sidebarOpen, setSidebarOpen] = React.useState(() => {
    if (!defaultSidebarOpen) return false;
    if (typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px)").matches) return false;
    return true;
  });
  const [sessionQuery, setSessionQuery] = React.useState("");
  const [selectedEffort, setSelectedEffort] = React.useState<string>("medium");
  const [draft, setDraft] = React.useState("");
  const [chatStatus, setChatStatus] = React.useState<ChatStatus>("ready");
  const [sourcesOpenFor, setSourcesOpenFor] = React.useState<readonly Source[] | null>(null);

  const replyRef = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => replyRef.current?.abort(), []);

  const activeSession = React.useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId],
  );

  const activeModel = React.useMemo(
    () => models.find((m) => m.id === (activeSession?.modelId ?? defaultModelId)) ?? models[0],
    [models, activeSession?.modelId, defaultModelId],
  );

  const contextTotal = activeModel?.contextTokens ?? 200_000;
  const contextUsed = activeSession?.tokensUsed ?? 0;
  const contextSegments = React.useMemo<ContextSegment[]>(() => {
    const sys = Math.min(contextUsed, 6_400);
    const tools = Math.round(Math.max(0, contextUsed - sys) * 0.32);
    const history = Math.max(0, contextUsed - sys - tools);
    return [
      { id: "system", label: "Instructions", tokens: sys },
      { id: "tools", label: "Tools", tokens: tools },
      { id: "messages", label: "Conversation", tokens: history },
    ];
  }, [contextUsed]);

  const stopStreaming = React.useCallback(() => {
    replyRef.current?.abort();
    replyRef.current = null;
    setChatStatus("ready");
  }, []);

  const createNewChat = React.useCallback(() => {
    stopStreaming();
    const next = freshSession(activeSession?.modelId ?? defaultModelId);
    setSessions((prev) => [next, ...prev.filter((session) => session.turns.length > 0)]);
    setActiveSessionId(next.id);
    setDraft("");
    if (window.matchMedia?.("(max-width: 767px)").matches) setSidebarOpen(false);
  }, [activeSession?.modelId, defaultModelId, stopStreaming]);

  const deleteSession = React.useCallback(
    (id: string) => {
      const left = sessions.filter((session) => session.id !== id);
      const next = left.length ? left : [freshSession(defaultModelId)];
      if (id === activeSession?.id) {
        // Its answer may still be coming.
        stopStreaming();
        setActiveSessionId(next[0]?.id);
      }
      // From the latest list: an answer may have grown another one since this render.
      setSessions((prev) => (left.length ? prev.filter((session) => session.id !== id) : next));
    },
    [sessions, activeSession?.id, defaultModelId, stopStreaming],
  );

  const handleModelChange = React.useCallback(
    (modelId: string | undefined) => {
      const resolved = modelId ?? defaultModelId;
      setSessions((prev) => prev.map((s) => (s.id === activeSession?.id ? { ...s, modelId: resolved } : s)));
    },
    [activeSession?.id, defaultModelId],
  );

  const sendPrompt = React.useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || !activeSession) return;
      stopStreaming();
      const controller = new AbortController();
      replyRef.current = controller;

      const sessionId = activeSession.id;
      const stamp = Date.now();
      const replyId = `turn-a-${stamp}`;
      const createdAt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(stamp);
      const patchReply = (patch: (turn: ChatbotTurn) => ChatbotTurn) =>
        setSessions((prev) =>
          prev.map((session) =>
            session.id === sessionId
              ? { ...session, turns: session.turns.map((turn) => (turn.id === replyId ? patch(turn) : turn)) }
              : session,
          ),
        );

      onSendMessage?.(sessionId, text);
      setDraft("");
      setChatStatus("submitted");
      setSessions((prev) =>
        prev.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                title: session.turns.length === 0 ? text.slice(0, 60) : session.title,
                updatedAt: "Just now",
                tokensUsed: Math.min(contextTotal, session.tokensUsed + 1_450),
                turns: [
                  ...session.turns,
                  { id: `turn-u-${stamp}`, role: "user", text, createdAt },
                  { id: replyId, role: "assistant", text: "", createdAt },
                ],
              }
            : session,
        ),
      );

      try {
        const answer = respond
          ? respond(text, { session: activeSession, signal: controller.signal })
          : cannedReply(text, controller.signal);
        if (Symbol.asyncIterator in answer) {
          for await (const piece of answer) {
            if (controller.signal.aborted) return;
            setChatStatus("streaming");
            patchReply((turn) => ({ ...turn, text: turn.text + piece }));
          }
        } else {
          const whole = await answer;
          if (controller.signal.aborted) return;
          patchReply((turn) => ({ ...turn, text: whole }));
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const reason = error instanceof Error && error.message ? error.message : "The answer did not arrive.";
        patchReply((turn) => ({ ...turn, error: reason }));
      }
      if (replyRef.current === controller) {
        replyRef.current = null;
        setChatStatus("ready");
      }
    },
    [activeSession, contextTotal, onSendMessage, respond, stopStreaming],
  );

  const handlePromptSubmit = React.useCallback(
    (message: PromptInputMessage) => {
      void sendPrompt(message.text);
    },
    [sendPrompt],
  );

  const handleApproval = React.useCallback(
    (turnId: string, resolution: ApprovalResolution) => {
      if (!activeSession) return;
      const decision =
        resolution.optionId === "deny" ? "deny" : resolution.optionId === "allow-always" ? "allow-always" : "allow";

      onApprovalResolve?.(activeSession.id, turnId, resolution);
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSession.id) return s;
          return {
            ...s,
            turns: s.turns.map((t) =>
              t.id === turnId && t.approval
                ? {
                    ...t,
                    approval: { ...t.approval, decision },
                    plan: t.plan
                      ? {
                          ...t.plan,
                          steps: t.plan.steps.map((step) =>
                            step.status === "running"
                              ? { ...step, status: decision === "deny" ? "cancelled" : "done" }
                              : step,
                          ),
                        }
                      : undefined,
                  }
                : t,
            ),
          };
        }),
      );
    },
    [activeSession, onApprovalResolve],
  );

  const handleRateTurn = React.useCallback(
    (turnId: string, rating: "up" | "down") => {
      if (!activeSession) return;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                turns: s.turns.map((t) =>
                  t.id === turnId ? { ...t, rating: t.rating === rating ? undefined : rating } : t,
                ),
              }
            : s,
        ),
      );
    },
    [activeSession],
  );

  const filteredSessions = React.useMemo(() => {
    const q = sessionQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [sessions, sessionQuery]);

  const groupedSessions = React.useMemo(() => {
    const order: ChatbotSession["group"][] = ["Today", "Yesterday", "Earlier"];
    return order
      .map((group) => ({ group, items: filteredSessions.filter((s) => s.group === group) }))
      .filter((g) => g.items.length > 0);
  }, [filteredSessions]);

  return (
    <div
      data-slot="chatbot-block"
      {...effectProps(effect)}
      className={cn(
        "@container/chatbot relative flex h-full min-h-[38rem] w-full overflow-hidden rounded-(--card-radius) border border-line bg-background text-foreground",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {sidebarOpen && (
        <>
          <button
            type="button"
            aria-label="Close conversation history"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 z-20 animate-in bg-scrim surface-scrim duration-fast fade-in motion-reduce:animate-none @2xl/chatbot:hidden"
          />
          <aside
            aria-label="Conversation history"
            data-slot="chatbot-sidebar"
            className="absolute inset-y-0 left-0 z-30 flex w-64 max-w-[82%] shrink-0 flex-col border-r border-line bg-surface-sunken surface-sunken shadow-floating @2xl/chatbot:static @2xl/chatbot:z-auto @2xl/chatbot:max-w-none @2xl/chatbot:shadow-none"
          >
            <div className="flex h-13 items-center justify-between gap-2 ps-4 pe-2">
              <span className="text-sm font-semibold">Chats</span>
              <IconButton label="New chat" onClick={createNewChat}>
                <SquarePen />
              </IconButton>
            </div>

            <div className="px-2 pb-3">
              <SearchInput
                aria-label="Search the chats"
                placeholder="Search"
                value={sessionQuery}
                onChange={(e) => setSessionQuery(e.target.value)}
              />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              {groupedSessions.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">No chat matches.</p>
              ) : (
                groupedSessions.map(({ group, items }) => (
                  <div key={group} className="mb-3">
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">{group}</div>
                    <ul className="flex flex-col gap-0.5">
                      {items.map((session) => {
                        const isActive = session.id === activeSession?.id;
                        return (
                          <li key={session.id} className="group/sess relative flex items-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isActive) {
                                  stopStreaming();
                                  setActiveSessionId(session.id);
                                }
                                if (window.matchMedia?.("(max-width: 767px)").matches) setSidebarOpen(false);
                              }}
                              aria-current={isActive ? "page" : undefined}
                              className={cn(
                                "flex w-full min-w-0 cursor-pointer items-center rounded-(--nav-radius) py-1.5 ps-2 pe-8 text-start text-sm transition-colors duration-fast ease-standard outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                isActive
                                  ? "bg-selected font-medium text-selected-foreground"
                                  : "text-foreground hover:bg-accent",
                              )}
                            >
                              <span className="min-w-0 flex-1 truncate">{session.title}</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${session.title}`}
                              onClick={() => deleteSession(session.id)}
                              className="absolute end-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity duration-fast outline-none group-hover/sess:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:opacity-100"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          data-slot="chatbot-header"
          className="flex h-13 shrink-0 items-center gap-2 border-b border-line px-2 @2xl/chatbot:px-3"
        >
          <IconButton
            label={sidebarOpen ? "Hide the chats" : "Show the chats"}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <PanelLeft />
          </IconButton>
          <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{activeSession?.title}</h1>
          {contextUsed > 0 ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Memory used by this chat">
                  <ContextGauge used={contextUsed} total={contextTotal} segments={contextSegments}>
                    <ContextGaugeRing size={18} thickness={2.5} />
                  </ContextGauge>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] space-y-3 p-4">
                <ContextGauge used={contextUsed} total={contextTotal} segments={contextSegments}>
                  <ContextGaugeHeader />
                  <ContextGaugeBar className="mt-2" />
                  <ContextGaugeLegend className="mt-3" />
                </ContextGauge>
                <Separator />
                <TokenMeter
                  input={Math.round(contextUsed * 0.72)}
                  output={Math.round(contextUsed * 0.28)}
                  cached={Math.round(contextUsed * 0.4)}
                  cost={(contextUsed / 1_000_000) * 3.8}
                />
              </PopoverContent>
            </Popover>
          ) : null}
        </header>

        <MessageScroller isStreaming={chatStatus === "streaming"} className="min-h-0 flex-1">
          <MessageScrollerContent innerClassName="mx-auto w-full max-w-3xl gap-8 px-4 py-8 @2xl/chatbot:pe-9">
            {!activeSession || activeSession.turns.length === 0 ? (
              <EffectSurface
                effect={defaultEffect}
                opacity={0.25}
                className="my-auto rounded-(--card-radius) px-2 py-12"
              >
                <div className="flex flex-col items-center gap-8 text-center">
                  <h2 className="type-display text-2xl font-semibold tracking-tight text-balance @2xl/chatbot:text-3xl">
                    What are we working on?
                  </h2>
                  <Suggestions className="flex max-w-xl flex-wrap justify-center gap-2">
                    {STARTER_PROMPTS.map((starter) => (
                      <Suggestion key={starter} title={starter} onClick={() => void sendPrompt(starter)} />
                    ))}
                  </Suggestions>
                </div>
              </EffectSurface>
            ) : (
              activeSession.turns.map((turn, index) => {
                const citations = turn.sources ? citationIndex(turn.text, turn.sources) : new Map();

                const last = index === activeSession.turns.length - 1;
                const writing = last && chatStatus !== "ready";
                const waiting = Boolean(turn.approval && !turn.approval.decision);
                const prompt = activeSession.turns[index - 1]?.text;

                return (
                  <MessageScrollerTurn
                    key={turn.id}
                    id={turn.id}
                    role={turn.role}
                    label={turn.text.slice(0, 68)}
                    className="group/message"
                  >
                    <Message from={turn.role}>
                      {turn.role === "user" ? (
                        <MessageContent>
                          <p className="leading-relaxed whitespace-pre-wrap">{turn.text}</p>
                        </MessageContent>
                      ) : (
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                          {turn.reasoning && (
                            <Reasoning streaming={turn.reasoning.streaming}>
                              <ReasoningTrigger label={turn.reasoning.label} streaming={turn.reasoning.streaming} />
                              <ReasoningContent>{turn.reasoning.trace}</ReasoningContent>
                            </Reasoning>
                          )}

                          {turn.tools?.map((tool) => (
                            <Tool key={tool.id} className="mb-0">
                              <ToolHeader type={`tool-${tool.name}`} title={tool.name} state={tool.state} />
                              <ToolContent>
                                <ToolInput input={tool.input} />
                                <ToolOutput output={tool.output} errorText={tool.errorText} />
                              </ToolContent>
                            </Tool>
                          ))}

                          {writing && !turn.text ? <Shimmer className="text-sm">Thinking</Shimmer> : null}
                          {turn.text ? (
                            <MessageContent className="w-full">
                              <CitationProvider value={{ citations }}>
                                <MessageResponse components={CITATION_COMPONENTS} isAnimating={writing}>
                                  {turn.text}
                                </MessageResponse>
                              </CitationProvider>
                            </MessageContent>
                          ) : null}
                          {turn.error ? (
                            <Alert variant="destructive">
                              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                                {turn.error}
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="text-foreground"
                                  onClick={() => prompt && void sendPrompt(prompt)}
                                >
                                  Try again
                                </Button>
                              </AlertDescription>
                            </Alert>
                          ) : null}

                          {turn.code && (
                            <CodeBlock code={turn.code.code} language={turn.code.language}>
                              <CodeBlockHeader>
                                <CodeBlockTitle>
                                  <CodeBlockFilename>{turn.code.filename}</CodeBlockFilename>
                                </CodeBlockTitle>
                                <CodeBlockActions>
                                  <CodeBlockCopyButton />
                                </CodeBlockActions>
                              </CodeBlockHeader>
                            </CodeBlock>
                          )}

                          {turn.plan ? (
                            <Plan defaultOpen>
                              <PlanHeader
                                icon={<ListChecks className="size-4" />}
                                title={turn.plan.title}
                                description={turn.plan.description}
                              />
                              <PlanContent>
                                <ul className="flex flex-col gap-2">
                                  {turn.plan.steps.map((step) => (
                                    <li key={step.id}>
                                      <StatusMark status={step.status} label={step.label} size={15} />
                                    </li>
                                  ))}
                                </ul>
                              </PlanContent>
                            </Plan>
                          ) : null}

                          {turn.approval && (
                            <div data-slot="chatbot-approval">
                              {turn.approval.decision ? (
                                <StatusMark
                                  status={turn.approval.decision === "deny" ? "cancelled" : "done"}
                                  label={`${turn.approval.tool}: ${
                                    turn.approval.decision === "deny"
                                      ? "refused"
                                      : turn.approval.decision === "allow-always"
                                        ? "allowed from now on"
                                        : "allowed once"
                                  }`}
                                  size={15}
                                />
                              ) : (
                                <PermissionApproval
                                  tool={turn.approval.tool}
                                  target={turn.approval.target}
                                  input={turn.approval.input}
                                  notes={turn.approval.notes}
                                  proposedRule={turn.approval.proposedRule}
                                  armDelayMs={450}
                                  onResolve={(res) => handleApproval(turn.id, res)}
                                />
                              )}
                            </div>
                          )}

                          {writing ? null : (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {turn.sources && turn.sources.length > 0 && (
                                  <SourcesStrip
                                    sources={turn.sources}
                                    onOpen={() => setSourcesOpenFor(turn.sources ?? null)}
                                  />
                                )}
                              </div>

                              <Actions className="opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover/message:opacity-100 pointer-fine:focus-within:opacity-100">
                                <CopyAction text={turn.text} />
                                <Action
                                  label="Helpful"
                                  onClick={() => handleRateTurn(turn.id, "up")}
                                  className={cn(turn.rating === "up" && "text-primary")}
                                >
                                  <ThumbsUp className="size-3" />
                                </Action>
                                <Action
                                  label="Not helpful"
                                  onClick={() => handleRateTurn(turn.id, "down")}
                                  className={cn(turn.rating === "down" && "text-destructive")}
                                >
                                  <ThumbsDown className="size-3" />
                                </Action>
                                <Action label="Answer again" onClick={() => prompt && void sendPrompt(prompt)}>
                                  <RotateCcw className="size-3" />
                                </Action>
                              </Actions>
                            </div>
                          )}

                          {last && !writing && !waiting && turn.followUps?.length ? (
                            <Suggestions className="flex flex-wrap gap-2">
                              {turn.followUps.map((followUp) => (
                                <Suggestion
                                  key={followUp.title}
                                  title={followUp.title}
                                  description={followUp.description}
                                  onClick={() => void sendPrompt(followUp.title)}
                                />
                              ))}
                            </Suggestions>
                          ) : null}
                        </div>
                      )}
                    </Message>
                  </MessageScrollerTurn>
                );
              })
            )}
          </MessageScrollerContent>
          <MessageScrollerRail />
          <MessageScrollerJumpButton />
        </MessageScroller>

        <div data-slot="chatbot-composer" className="shrink-0 px-3 pb-3 @2xl/chatbot:px-4 @2xl/chatbot:pb-4">
          <div className="mx-auto w-full max-w-3xl">
            <PromptInput onSubmit={handlePromptSubmit}>
              <PromptInputTextarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask anything"
                aria-label="Message"
              />
              <PromptInputFooter>
                <PromptInputTools>
                  <ModelSelector
                    models={models}
                    selectedModelId={activeSession?.modelId}
                    onSelectModel={handleModelChange}
                    efforts={efforts}
                    selectedEffort={selectedEffort}
                    onSelectEffort={setSelectedEffort}
                    compact
                  />
                </PromptInputTools>
                <PromptInputSubmit
                  status={chatStatus}
                  onStop={stopStreaming}
                  disabled={chatStatus === "ready" && draft.trim().length === 0}
                />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      </div>

      <SourcesSheet
        sources={sourcesOpenFor ?? []}
        open={sourcesOpenFor !== null}
        onOpenChange={(open) => {
          if (!open) setSourcesOpenFor(null);
        }}
      />
    </div>
  );
}
