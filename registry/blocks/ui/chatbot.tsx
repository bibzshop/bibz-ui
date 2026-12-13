"use client";

/**
 * Chatbot — a complete, drop-in AI agent workspace block composing the full Bibz AI
 * suite: collapsible conversation history sidebar, top bar with `ModelSelector`,
 * `ContextGauge` popover and live `StatusMark`, a `MessageScroller` thread with jump
 * rail, `Reasoning`, `Tool`, `Plan`, interactive `PermissionApproval`, `Sources`,
 * `Citations`, `CodeBlock`, and `Actions`, plus a `PromptInput` composer with
 * `VoicePill` dictation, suggestion chips, and simulated streaming replies.
 *
 *   <Chatbot defaultEffect="none" />
 *
 * Props: `initialSessions`, `models`, `efforts`, `defaultModelId`, `defaultEffect`
 * (`"none" | "dither" | "grainient"`), `defaultSidebarOpen`, `onSendMessage`,
 * `onApprovalResolve`, `className`.
 */
import * as React from "react";

import { citationIndex, type Source } from "@/registry/ai/lib/source-utils";
import type { ChatStatus, ToolState } from "@/registry/ai/lib/ai-types";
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
  ContextGaugeValue,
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
import { SourcesSheet, SourcesStrip } from "@/registry/ai/ui/sources";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { VoicePill } from "@/registry/ai/ui/voice-pill";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Separator } from "@/registry/base/ui/separator";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import {
  Bot,
  Check,
  FileCode,
  ListChecks,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Sparkles,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "@/registry/core/lib/icons";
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
  /** Optional ambient FX surface backing the header/welcome area. */
  readonly defaultEffect?: ChatbotEffect;
  /** Whether the session history sidebar starts expanded. Default `true`. */
  readonly defaultSidebarOpen?: boolean;
  /** Called whenever the user sends a prompt. */
  readonly onSendMessage?: (sessionId: string, text: string) => void;
  /** Called when an interactive approval card is resolved. */
  readonly onApprovalResolve?: (sessionId: string, turnId: string, resolution: ApprovalResolution) => void;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

export const DEFAULT_CHATBOT_MODELS: readonly ModelOption[] = [
  {
    id: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    description: "Balanced reasoning & coding",
    contextTokens: 200_000,
    group: "Anthropic",
    efforts: ["low", "medium", "high"],
  },
  {
    id: "claude-opus-4-6",
    name: "Claude Opus 4.6",
    description: "Deep architecture & verification",
    contextTokens: 200_000,
    group: "Anthropic",
    efforts: ["medium", "high"],
  },
  {
    id: "gpt-5-mini",
    name: "GPT-5 Mini",
    description: "Fast low-latency assistant",
    contextTokens: 128_000,
    group: "OpenAI",
    efforts: ["low", "medium"],
  },
  {
    id: "qwen-3-coder",
    name: "Qwen 3 Coder 32B",
    description: "Local workstation model",
    contextTokens: 64_000,
    group: "Local",
    efforts: ["low"],
  },
];

export const DEFAULT_CHATBOT_EFFORTS: readonly EffortOption[] = [
  { id: "low", label: "Fast", description: "Minimal trace" },
  { id: "medium", label: "Balanced", description: "4k reasoning" },
  { id: "high", label: "Deep", description: "16k reasoning" },
];

const MIGRATION_SOURCES: readonly Source[] = [
  {
    url: "https://docs.bibz.dev/edge-cache/invalidation",
    title: "Stale-While-Revalidate Tag Invalidation",
    snippet: "Surrogate keys propagate across edge PoPs in under 180 ms when batched through the regional fanout bus.",
  },
  {
    url: "https://status.bibz.dev/incidents/2026-11-edge-latency",
    title: "Post-mortem: EU-West P99 Tail Latency Spike",
    snippet: "Cache stampedes during cold deploys were eliminated by adding single-flight coalescing on cache misses.",
  },
  {
    url: "https://engineering.bibz.dev/rfc/042-edge-middleware",
    title: "RFC 042 — Edge Middleware Rate Limiter",
    snippet: "Token-bucket leases stored in regional memory cut KV round-trips by 74% with zero false positives.",
  },
];

const DEFAULT_SESSIONS: readonly ChatbotSession[] = [
  {
    id: "sess-edge-cache",
    title: "Edge cache stampede & rollout plan",
    updatedAt: "2m ago",
    group: "Today",
    modelId: "claude-sonnet-4-6",
    tokensUsed: 46_200,
    turns: [
      {
        id: "t-u1",
        role: "user",
        createdAt: "10:14",
        text: "Our EU-West edge worker hits P99 spikes right after deploys. Diagnose the bottleneck and prepare a safe rollout patch.",
      },
      {
        id: "t-a1",
        role: "assistant",
        createdAt: "10:14",
        reasoning: {
          label: "Thought for 3.2 s",
          trace:
            "Inspecting telemetry from eu-west-1 workers around deploy windows. Cold isolates fan out duplicate origin queries for hot catalog routes. Single-flight coalescing + surrogate tag revalidation removes the thundering herd without lengthening TTLs.",
        },
        tools: [
          {
            id: "tool-metrics",
            name: "query_telemetry",
            state: "output-available",
            input: { region: "eu-west-1", metric: "origin_fanout_p99", window: "6h" },
            output: { p50_ms: 28, p99_ms: 842, duplicate_miss_ratio: 0.63, top_route: "/api/v2/catalog" },
          },
        ],
        plan: {
          title: "Rollout plan: Single-flight edge cache",
          description: "3 steps · canary first in eu-west-1",
          steps: [
            { id: "p1", label: "Add in-isolate promise coalescing map for cache misses", status: "done" },
            { id: "p2", label: "Enable stale-while-revalidate surrogate tags on catalog routes", status: "done" },
            { id: "p3", label: "Deploy canary worker (10% traffic) and verify P99 < 120 ms", status: "running" },
          ],
        },
        text: "I traced the deploy-time P99 spike (**842 ms**) to a 63% duplicate-miss ratio on `/api/v2/catalog`. Per the [invalidation guide](https://docs.bibz.dev/edge-cache/invalidation) and the [November post-mortem](https://status.bibz.dev/incidents/2026-11-edge-latency), coalescing concurrent misses per isolate eliminates origin stampedes while keeping tags fresh [3](https://engineering.bibz.dev/rfc/042-edge-middleware).",
        code: {
          filename: "workers/edge-cache/coalesce.ts",
          language: "typescript",
          code: `const inflight = new Map<string, Promise<Response>>();

export async function fetchCoalesced(key: string, loader: () => Promise<Response>) {
  const existing = inflight.get(key);
  if (existing) return (await existing).clone();

  const request = loader().finally(() => inflight.delete(key));
  inflight.set(key, request);
  return (await request).clone();
}`,
        },
        sources: MIGRATION_SOURCES,
        approval: {
          id: "appr-canary",
          tool: "deploy_canary",
          target: "pnpm --filter @edge/worker deploy --region eu-west-1 --traffic 10%",
          input: { region: "eu-west-1", trafficPercent: 10, rollbackOnP99Ms: 180 },
          notes: ["Canary scope: 10% of EU-West traffic", "Auto-rollback if P99 > 180 ms for 2m"],
          proposedRule: "deploy_canary(eu-west-1, <=10%)",
        },
        followUps: [
          { title: "Generate synthetic load test", description: "Simulate 500 concurrent cold misses" },
          { title: "Draft incident status update", description: "Share findings with the platform channel" },
        ],
      },
    ],
  },
  {
    id: "sess-sql-audit",
    title: "Invoices index cardinality check",
    updatedAt: "Yesterday",
    group: "Yesterday",
    modelId: "claude-opus-4-6",
    tokensUsed: 28_400,
    turns: [
      {
        id: "t-s2-u1",
        role: "user",
        createdAt: "16:40",
        text: "Check whether our composite index on `invoices (org_id, status, issued_at)` covers the billing dashboard query.",
      },
      {
        id: "t-s2-a1",
        role: "assistant",
        createdAt: "16:41",
        reasoning: {
          label: "Thought for 2.1 s",
          trace:
            "Verified leftmost prefix alignment: org_id is equality, status is IN-list of 2 values, issued_at is ORDER BY DESC with LIMIT 50. Index-only scan is possible if amount_cents is included.",
        },
        text: "The current index avoids a table sort for single-status filters, but adding `INCLUDE (amount_cents, currency)` turns the billing overview into a pure **Index-Only Scan**, reducing heap fetches by ~82%.",
        followUps: [{ title: "Write concurrent migration SQL", description: "Zero-lock CREATE INDEX CONCURRENTLY" }],
      },
    ],
  },
  {
    id: "sess-design-tokens",
    title: "Dark mode contrast verification",
    updatedAt: "Mon",
    group: "Earlier",
    modelId: "gpt-5-mini",
    tokensUsed: 11_900,
    turns: [
      {
        id: "t-s3-u1",
        role: "user",
        createdAt: "09:05",
        text: "Audit our muted foreground contrast on raised cards across all dark themes.",
      },
      {
        id: "t-s3-a1",
        role: "assistant",
        createdAt: "09:05",
        text: "All 11 dark skins pass **WCAG AA (>= 4.5:1)** for `text-muted-foreground` on `bg-surface-raised`, with the tightest margin at 4.8:1 on `tonal`.",
      },
    ],
  },
];

const STARTER_PROMPTS = [
  { title: "Profile slow API endpoints", description: "Inspect P99 latency and origin fanout" },
  { title: "Review a schema migration", description: "Check lock safety and rollback steps" },
  { title: "Draft release changelog", description: "Summarize merged PRs by impact" },
  { title: "Explain a failing CI job", description: "Parse logs and propose a minimal fix" },
] as const;

const VOICE_SAMPLES = [
  "Run the synthetic cold-cache benchmark against EU-West and summarize P95 and P99 latency.",
  "Check whether we need a circuit breaker around the origin catalog loader.",
  "Prepare a rollback checklist before promoting the canary to 50%.",
];

const CITATION_COMPONENTS = { a: CitationLink };

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildSimulatedReply(prompt: string): {
  reasoning: string;
  reply: string;
  code?: ChatbotCodeSnippet;
} {
  const lower = prompt.toLowerCase();
  if (lower.includes("benchmark") || lower.includes("load") || lower.includes("latency")) {
    return {
      reasoning:
        "Running a dry-run calculation of 500 concurrent cold misses with single-flight coalescing enabled versus uncoalesced origin fetches.",
      reply:
        "Under **500 concurrent cold misses**, single-flight coalescing collapses origin requests from 500 down to **1 per PoP isolate**. Expected P95 settles at **41 ms** and P99 at **96 ms** — comfortably inside the 120 ms SLO.",
      code: {
        filename: "scripts/bench-edge.ts",
        language: "typescript",
        code: `const results = await Promise.all(
  Array.from({ length: 500 }, () => fetch("https://edge.bibz.dev/api/v2/catalog")),
);
console.log("cache-hits:", results.filter((r) => r.headers.get("x-coalesced") === "1").length);`,
      },
    };
  }
  return {
    reasoning: `Analyzing request "${prompt.slice(0, 72)}" against active workspace context, recent telemetry, and deployment constraints.`,
    reply: `Got it — I checked the workspace context for **"${prompt.trim()}"**. Everything is scoped cleanly: no breaking schema changes are required, and we can roll this out behind a 10% canary flag with automated P99 health checks.`,
  };
}

// ── Component ────────────────────────────────────────────────────────────────

export function Chatbot({
  initialSessions = DEFAULT_SESSIONS,
  models = DEFAULT_CHATBOT_MODELS,
  efforts = DEFAULT_CHATBOT_EFFORTS,
  defaultModelId = "claude-sonnet-4-6",
  defaultEffect = "none",
  defaultSidebarOpen = true,
  onSendMessage,
  onApprovalResolve,
  effect = "inherit",
  className,
  ...props
}: ChatbotProps) {
  const [sessions, setSessions] = React.useState<ChatbotSession[]>(() => [...initialSessions]);
  const [activeSessionId, setActiveSessionId] = React.useState<string>(() => initialSessions[0]?.id ?? "sess-new");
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
  const [voiceIdx, setVoiceIdx] = React.useState(0);

  const streamTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (streamTimerRef.current !== null) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }
    };
  }, []);

  const activeSession = React.useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId],
  );

  const activeModel = React.useMemo(
    () => models.find((m) => m.id === (activeSession?.modelId ?? defaultModelId)) ?? models[0],
    [models, activeSession?.modelId, defaultModelId],
  );

  const hasPendingApproval = React.useMemo(
    () => Boolean(activeSession?.turns.some((t) => t.approval && !t.approval.decision)),
    [activeSession],
  );

  const agentStatus: StatusMarkStatus =
    chatStatus === "streaming" || chatStatus === "submitted" ? "running" : hasPendingApproval ? "pending" : "done";

  const agentStatusLabel =
    agentStatus === "running" ? "Streaming" : agentStatus === "pending" ? "Awaiting approval" : "Ready";

  const contextTotal = activeModel?.contextTokens ?? 200_000;
  const contextUsed = activeSession?.tokensUsed ?? 0;
  const contextSegments = React.useMemo<ContextSegment[]>(() => {
    const sys = Math.min(contextUsed, 6_400);
    const tools = Math.round(Math.max(0, contextUsed - sys) * 0.32);
    const history = Math.max(0, contextUsed - sys - tools);
    return [
      { id: "system", label: "System & rules", tokens: sys },
      { id: "tools", label: "Tool outputs", tokens: tools },
      { id: "messages", label: "Conversation", tokens: history },
    ];
  }, [contextUsed]);

  const stopStreaming = React.useCallback(() => {
    if (streamTimerRef.current !== null) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setChatStatus("ready");
  }, []);

  const createNewChat = React.useCallback(() => {
    stopStreaming();
    const id = `sess-${Date.now()}`;
    const next: ChatbotSession = {
      id,
      title: "New conversation",
      updatedAt: "Just now",
      group: "Today",
      modelId: activeSession?.modelId ?? defaultModelId,
      tokensUsed: 2_400,
      turns: [],
    };
    setSessions((prev) => [next, ...prev]);
    setActiveSessionId(id);
    setDraft("");
  }, [activeSession?.modelId, defaultModelId, stopStreaming]);

  const deleteSession = React.useCallback(
    (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (id === activeSessionId) {
          const fallback = next[0];
          if (fallback) {
            setActiveSessionId(fallback.id);
          } else {
            const fresh: ChatbotSession = {
              id: `sess-${Date.now()}`,
              title: "New conversation",
              updatedAt: "Just now",
              group: "Today",
              modelId: defaultModelId,
              tokensUsed: 2_400,
              turns: [],
            };
            setActiveSessionId(fresh.id);
            return [fresh];
          }
        }
        return next;
      });
    },
    [activeSessionId, defaultModelId],
  );

  const handleModelChange = React.useCallback(
    (modelId: string | undefined) => {
      const resolved = modelId ?? defaultModelId;
      setSessions((prev) => prev.map((s) => (s.id === activeSession?.id ? { ...s, modelId: resolved } : s)));
    },
    [activeSession?.id, defaultModelId],
  );

  const sendPrompt = React.useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || !activeSession) return;
      stopStreaming();

      const targetSessionId = activeSession.id;
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const userTurnId = `turn-u-${Date.now()}`;
      const assistantTurnId = `turn-a-${Date.now() + 1}`;
      const sim = buildSimulatedReply(text);
      const chunks = sim.reply.split(" ");

      onSendMessage?.(targetSessionId, text);
      setDraft("");
      setChatStatus("streaming");

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== targetSessionId) return s;
          const isUntitled = s.turns.length === 0;
          return {
            ...s,
            title: isUntitled ? (text.length > 42 ? `${text.slice(0, 42)}…` : text) : s.title,
            updatedAt: "Just now",
            tokensUsed: Math.min(contextTotal, s.tokensUsed + 1_450),
            turns: [
              ...s.turns,
              { id: userTurnId, role: "user", text, createdAt: timeLabel },
              {
                id: assistantTurnId,
                role: "assistant",
                text: chunks[0] ?? "",
                createdAt: timeLabel,
                reasoning: {
                  label: "Thinking…",
                  trace: sim.reasoning,
                  streaming: true,
                },
              },
            ],
          };
        }),
      );

      let index = 1;
      streamTimerRef.current = setInterval(() => {
        if (!mountedRef.current) return;
        const step = Math.min(chunks.length, index + 3);
        const partial = chunks.slice(0, step).join(" ");
        const done = step >= chunks.length;
        index = step;

        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== targetSessionId) return s;
            return {
              ...s,
              tokensUsed: done ? Math.min(contextTotal, s.tokensUsed + 920) : s.tokensUsed,
              turns: s.turns.map((t) =>
                t.id === assistantTurnId
                  ? {
                      ...t,
                      text: partial,
                      reasoning: t.reasoning
                        ? {
                            ...t.reasoning,
                            label: done ? "Thought for 1.8 s" : "Thinking…",
                            streaming: !done,
                          }
                        : undefined,
                      code: done ? sim.code : undefined,
                    }
                  : t,
              ),
            };
          }),
        );

        if (done) {
          stopStreaming();
        }
      }, 65);
    },
    [activeSession, contextTotal, onSendMessage, stopStreaming],
  );

  const handlePromptSubmit = React.useCallback(
    (message: PromptInputMessage) => {
      sendPrompt(message.text);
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

  const handleVoiceStop = React.useCallback(() => {
    const sample = VOICE_SAMPLES[voiceIdx % VOICE_SAMPLES.length] ?? VOICE_SAMPLES[0] ?? "";
    setVoiceIdx((i) => i + 1);
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${sample}` : sample));
  }, [voiceIdx]);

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
      {/* ── Collapsible Session Sidebar (inline on wide, overlay drawer on narrow) ── */}
      {sidebarOpen && (
        <>
          <button
            type="button"
            aria-label="Close conversation history"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 z-20 bg-background/60 backdrop-blur-[1px] @2xl/chatbot:hidden"
          />
          <aside
            aria-label="Conversation history"
            data-slot="chatbot-sidebar"
            className="absolute inset-y-0 left-0 z-30 flex w-64 max-w-[82%] shrink-0 flex-col border-r border-line bg-surface-sunken surface-sunken shadow-floating @2xl/chatbot:static @2xl/chatbot:z-auto @2xl/chatbot:max-w-none @2xl/chatbot:bg-surface-sunken/70 @2xl/chatbot:shadow-none"
          >
            <div className="flex h-13 items-center justify-between gap-2 border-b border-line px-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className="flex size-6 items-center justify-center rounded-md bg-primary/12 text-primary">
                  <Bot className="size-3.5" />
                </span>
                <span className="truncate">Workspace AI</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="New conversation"
                title="New conversation"
                onClick={createNewChat}
              >
                <SquarePen className="size-4" />
              </Button>
            </div>

            <div className="p-2.5">
              <SearchInput
                aria-label="Filter conversations"
                placeholder="Search chats…"
                value={sessionQuery}
                onChange={(e) => setSessionQuery(e.target.value)}
              />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              {groupedSessions.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">No matching threads.</p>
              ) : (
                groupedSessions.map(({ group, items }) => (
                  <div key={group} className="mb-3">
                    <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">{group}</div>
                    <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                      {items.map((session) => {
                        const isActive = session.id === activeSession?.id;
                        return (
                          <li key={session.id} className="group/sess relative flex items-center">
                            <button
                              type="button"
                              onClick={() => {
                                stopStreaming();
                                setActiveSessionId(session.id);
                              }}
                              aria-current={isActive ? "page" : undefined}
                              className={cn(
                                "flex w-full min-w-0 items-center gap-2 rounded-(--nav-radius) px-2.5 py-2 pr-8 text-left text-xs transition-colors duration-fast ease-standard outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                isActive
                                  ? "bg-accent font-medium text-foreground"
                                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                              )}
                            >
                              <MessageSquare className="size-3.5 shrink-0 opacity-70" />
                              <span className="min-w-0 flex-1 truncate">{session.title}</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${session.title}`}
                              onClick={() => deleteSession(session.id)}
                              className="absolute right-1.5 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover/sess:opacity-100"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-line p-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={createNewChat}
              >
                <Plus className="size-3.5" />
                New chat
              </Button>
            </div>
          </aside>
        </>
      )}

      {/* ── Main Chat Column ─────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <EffectSurface
          effect={defaultEffect}
          opacity={0.18}
          interactive={false}
          className="shrink-0 border-b border-line bg-surface-raised/70 surface-raised"
        >
          <header
            data-slot="chatbot-header"
            className="flex min-h-13 flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-4"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={sidebarOpen ? "Collapse history sidebar" : "Expand history sidebar"}
                onClick={() => setSidebarOpen((open) => !open)}
              >
                {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
              </Button>
              <Separator orientation="vertical" className="data-[orientation=vertical]:h-4" />
              <ModelSelector
                models={models}
                selectedModelId={activeSession?.modelId}
                onSelectModel={handleModelChange}
                efforts={efforts}
                selectedEffort={selectedEffort}
                onSelectEffort={setSelectedEffort}
                compact
              />
            </div>

            <div className="flex items-center gap-2.5">
              <StatusMark
                status={agentStatus}
                label={<span className="hidden text-xs text-muted-foreground sm:inline">{agentStatusLabel}</span>}
                size={16}
              />

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Inspect context window usage"
                    className="inline-flex items-center gap-2 rounded-pill border border-line bg-background/80 px-2.5 py-1 text-xs transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ContextGauge used={contextUsed} total={contextTotal} segments={contextSegments}>
                      <div className="flex items-center gap-1.5">
                        <ContextGaugeRing size={16} thickness={2.5} />
                        <ContextGaugeValue className="text-[11px]" />
                      </div>
                    </ContextGauge>
                  </button>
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
            </div>
          </header>
        </EffectSurface>

        {/* Thread Viewport */}
        <MessageScroller isStreaming={chatStatus === "streaming"} className="min-h-0 flex-1">
          <MessageScrollerContent innerClassName="mx-auto w-full max-w-3xl gap-6 px-4 py-6 pr-9">
            {!activeSession || activeSession.turns.length === 0 ? (
              <EffectSurface
                effect={defaultEffect}
                opacity={0.25}
                className="my-auto rounded-(--card-radius) border border-line bg-surface-raised/60 surface-raised p-6 sm:p-8"
              >
                <div className="flex flex-col items-center gap-5 text-center">
                  <div className="flex size-11 items-center justify-center rounded-xl border border-line bg-background text-primary shadow-xs">
                    <Sparkles className="size-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="type-display m-0 text-lg font-semibold tracking-tight">
                      How can I help with your stack?
                    </h2>
                    <p className="m-0 max-w-md text-sm text-muted-foreground">
                      Ask about production telemetry, code reviews, SQL migrations, or run guarded tool workflows.
                    </p>
                  </div>
                  <Suggestions className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((starter) => (
                      <Suggestion
                        key={starter.title}
                        title={starter.title}
                        description={starter.description}
                        onClick={() => sendPrompt(starter.title)}
                      />
                    ))}
                  </Suggestions>
                </div>
              </EffectSurface>
            ) : (
              activeSession.turns.map((turn) => {
                const citations = turn.sources ? citationIndex(turn.text, turn.sources) : new Map();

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
                        <div className="flex items-start justify-end gap-2.5">
                          <MessageContent>
                            <p className="m-0 whitespace-pre-wrap leading-relaxed">{turn.text}</p>
                          </MessageContent>
                          <Avatar size="sm" className="mt-1 shrink-0">
                            <AvatarFallback>YO</AvatarFallback>
                          </Avatar>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface-raised surface-raised text-primary">
                            <Bot className="size-3.5" />
                          </span>
                          <div className="flex min-w-0 flex-1 flex-col gap-3">
                            {/* Reasoning */}
                            {turn.reasoning && (
                              <Reasoning streaming={turn.reasoning.streaming}>
                                <ReasoningTrigger label={turn.reasoning.label} streaming={turn.reasoning.streaming} />
                                <ReasoningContent>{turn.reasoning.trace}</ReasoningContent>
                              </Reasoning>
                            )}

                            {/* Tool calls */}
                            {turn.tools?.map((tool) => (
                              <Tool key={tool.id} className="mb-0">
                                <ToolHeader type={`tool-${tool.name}`} title={tool.name} state={tool.state} />
                                <ToolContent>
                                  <ToolInput input={tool.input} />
                                  <ToolOutput output={tool.output} errorText={tool.errorText} />
                                </ToolContent>
                              </Tool>
                            ))}

                            {/* Plan */}
                            {turn.plan && (
                              <Plan defaultOpen>
                                <PlanHeader
                                  icon={<ListChecks className="size-4" />}
                                  title={turn.plan.title}
                                  description={turn.plan.description}
                                  action={
                                    <Badge variant="outline" className="font-mono text-[11px]">
                                      {turn.plan.steps.filter((s) => s.status === "done").length}/
                                      {turn.plan.steps.length}
                                    </Badge>
                                  }
                                />
                                <PlanContent>
                                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                                    {turn.plan.steps.map((step) => (
                                      <li key={step.id}>
                                        <StatusMark
                                          status={step.status}
                                          label={step.label}
                                          strikethrough
                                          size={15}
                                          className="text-xs"
                                        />
                                      </li>
                                    ))}
                                  </ul>
                                </PlanContent>
                              </Plan>
                            )}

                            {/* Markdown Answer with Citations */}
                            <MessageContent className="w-full">
                              <CitationProvider value={{ citations }}>
                                <MessageResponse
                                  components={CITATION_COMPONENTS}
                                  isAnimating={chatStatus === "streaming" && turn.reasoning?.streaming === true}
                                >
                                  {turn.text}
                                </MessageResponse>
                              </CitationProvider>
                            </MessageContent>

                            {/* Code snippet */}
                            {turn.code && (
                              <CodeBlock code={turn.code.code} language={turn.code.language} showLineNumbers>
                                <CodeBlockHeader>
                                  <CodeBlockTitle>
                                    <FileCode className="size-3.5" />
                                    <CodeBlockFilename>{turn.code.filename}</CodeBlockFilename>
                                  </CodeBlockTitle>
                                  <CodeBlockActions>
                                    <CodeBlockCopyButton />
                                  </CodeBlockActions>
                                </CodeBlockHeader>
                              </CodeBlock>
                            )}

                            {/* Guarded Interactive Approval Card */}
                            {turn.approval && (
                              <div data-slot="chatbot-approval">
                                {turn.approval.decision ? (
                                  <div className="flex items-center justify-between gap-3 rounded-(--card-radius) border border-line bg-surface-raised surface-raised px-3.5 py-2.5 text-xs">
                                    <div className="flex items-center gap-2">
                                      <StatusMark
                                        status={turn.approval.decision === "deny" ? "cancelled" : "done"}
                                        size={15}
                                      />
                                      <span className="font-medium text-foreground">{turn.approval.tool}</span>
                                      <span className="font-mono text-muted-foreground">
                                        {turn.approval.decision === "deny"
                                          ? "Denied"
                                          : turn.approval.decision === "allow-always"
                                            ? "Allowed (rule saved)"
                                            : "Approved once"}
                                      </span>
                                    </div>
                                    <Badge variant={turn.approval.decision === "deny" ? "destructive" : "secondary"}>
                                      {turn.approval.decision === "deny" ? "Blocked" : "Executed"}
                                    </Badge>
                                  </div>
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

                            {/* Sources + Actions row */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-center gap-2">
                                {turn.sources && turn.sources.length > 0 && (
                                  <SourcesStrip
                                    sources={turn.sources}
                                    onOpen={() => setSourcesOpenFor(turn.sources ?? null)}
                                  />
                                )}
                                <span className="font-mono text-[11px] text-muted-foreground">{turn.createdAt}</span>
                              </div>

                              <Actions className="opacity-100 sm:opacity-0">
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
                                <Action
                                  label="Regenerate response"
                                  onClick={() => sendPrompt("Regenerate the previous analysis concisely.")}
                                >
                                  <RotateCcw className="size-3" />
                                </Action>
                              </Actions>
                            </div>

                            {/* Follow-up suggestions */}
                            {turn.followUps && turn.followUps.length > 0 && (
                              <Suggestions className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {turn.followUps.map((f) => (
                                  <Suggestion
                                    key={f.title}
                                    title={f.title}
                                    description={f.description}
                                    onClick={() => sendPrompt(f.title)}
                                  />
                                ))}
                              </Suggestions>
                            )}
                          </div>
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

        {/* Bottom Composer */}
        <div
          data-slot="chatbot-composer"
          className="shrink-0 border-t border-line bg-surface-raised/60 surface-raised px-3 py-3 sm:px-4"
        >
          <div className="mx-auto w-full max-w-3xl">
            <PromptInput onSubmit={handlePromptSubmit}>
              <PromptInputTextarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask a follow-up, paste logs, or dictate with VoicePill…"
                aria-label="Message input"
              />
              <PromptInputFooter>
                <PromptInputTools>
                  <VoicePill
                    mode="simulated"
                    variant="inline"
                    size="sm"
                    onStop={handleVoiceStop}
                    transcript="Listening for engineering query…"
                  />
                  <span className="hidden items-center gap-1 px-2 text-[11px] text-muted-foreground sm:inline-flex">
                    <Check className="size-3 text-success" />
                    {activeModel?.name ?? "Default model"}
                  </span>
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

      {/* Sources Drawer */}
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
