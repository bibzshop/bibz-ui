"use client";

/**
 * Agent turn — everything the agent did between two user messages: its segments
 * in order (activity threads and prose), the sources it read, what you can do with
 * the answer, and on the last turn the follow-ups it proposes. Not boxed: an avatar
 * in the gutter marks it, so a long answer reads as prose.
 * Links to pages the turn read become numbered citations.
 * Sources arrive as a row of cards under the activity (the sheet holds them all);
 * the answer's words fade in as they stream; follow-ups arrive one after the other.
 * Props: `turn` (`AgentTurnData`), `agentName`, `avatar`, `isLast`, `suggestions`,
 * `onPickSuggestion`, `onSpeak`, `onRegenerate`, `onFeedback`, `actions` (after the
 * built-in actions: `TurnBranches`…), `faviconUrl`, `labels`, `effect` (the material of the
 * thread pills and follow-ups; inherits the global effect).
 * The gutter folds into the header when the turn's own box is narrow (a container query).
 */
import * as React from "react";
import type { Components } from "streamdown";

import { citationIndex, glueCitations, type Source, tidyCitations } from "@/registry/ai/lib/source-utils";
import { type ActivityStep, ActivityThread } from "@/registry/ai/ui/activity-thread";
import { CitationLink, CitationProvider } from "@/registry/ai/ui/citations";
import { Loader } from "@/registry/ai/ui/loader";
import { MessageResponse } from "@/registry/ai/ui/message";
import { type FaviconUrl, SourceCards, SourcesSheet } from "@/registry/ai/ui/sources";
import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";
import { TurnActions, type TurnFeedback, type TurnMeta } from "@/registry/ai/ui/turn-actions";
import { Button } from "@/registry/base/ui/button";
import { RefreshCw, Sparkles, TriangleAlert } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

/** One piece of a turn: a thread of steps, or prose. */
export type TurnSegment =
  | { readonly kind: "activity"; readonly key: string; readonly steps: readonly ActivityStep[] }
  | {
      readonly kind: "text";
      readonly key: string;
      readonly text: string;
      /** The text still growing — the segment the caret sits on. */
      readonly streaming?: boolean | undefined;
      /** The turn failed: `text` is the reason, shown as a notice. */
      readonly failed?: boolean | undefined;
    };

export interface AgentTurnData {
  readonly key: string;
  readonly segments: readonly TurnSegment[];
  /** The turn is still working. */
  readonly running: boolean;
  /** Every page the turn read, deduplicated. */
  readonly sources?: readonly Source[] | undefined;
  /** What the turn cost. */
  readonly meta?: TurnMeta | undefined;
  /** The turn's prose, joined — what copy copies and listen speaks. */
  readonly answer: string;
}

export interface AgentTurnLabels {
  readonly answering: string;
  readonly failed: string;
  readonly followUps: string;
  /** On a failed answer, when it can be asked again. */
  readonly retry: string;
}

const defaultLabels: AgentTurnLabels = {
  answering: "answering",
  failed: "The answer did not complete",
  followUps: "Follow-ups",
  retry: "Try again",
};

/** Streamdown renders `strong`/`em` as spans by default; the answer wants the real tags. */
const RESPONSE_COMPONENTS = {
  strong: "strong",
  em: "em",
  a: CitationLink,
} satisfies Components;

export interface AgentTurnProps {
  readonly turn: AgentTurnData;
  /** Who is answering. Named at the head of the turn; absent, no header. */
  readonly agentName?: string | undefined;
  /** In the gutter; a sparkle by default. */
  readonly avatar?: React.ReactNode | undefined;
  readonly onSpeak?: ((text: string, signal: AbortSignal) => Promise<void>) | undefined;
  /** The conversation's last turn: actions pinned, suggestions shown. */
  readonly isLast?: boolean | undefined;
  readonly suggestions?: readonly string[] | undefined;
  readonly onPickSuggestion?: ((text: string) => void) | undefined;
  /** Ask again (the regenerate action). */
  readonly onRegenerate?: (() => void) | undefined;
  /** The thumbs; `null` when the rating is taken back. */
  readonly onFeedback?: ((value: TurnFeedback | null) => void) | undefined;
  /** After the built-in actions: `TurnBranches`, your own buttons. */
  readonly actions?: React.ReactNode;
  readonly faviconUrl?: FaviconUrl;
  readonly labels?: Partial<AgentTurnLabels> | undefined;
  /** Material of the thread pills and follow-ups; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
}

/** The agent's face: a tinted disc, in the gutter or in the header. */
function AgentAvatar({ avatar, className }: { readonly avatar?: React.ReactNode; readonly className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary [&_svg]:size-3.5",
        className,
      )}
    >
      {avatar ?? <Sparkles />}
    </span>
  );
}

export function AgentTurn({
  turn,
  avatar,
  onSpeak,
  isLast = false,
  suggestions,
  onPickSuggestion,
  agentName,
  onRegenerate,
  onFeedback,
  actions,
  faviconUrl,
  labels,
  effect,
}: AgentTurnProps) {
  const l = { ...defaultLabels, ...labels };
  const m = useMotionPreset();
  const [sourcesOpen, setSourcesOpen] = React.useState(false);
  const openSources = React.useCallback(() => setSourcesOpen(true), []);
  const sources = turn.sources ?? [];

  const citations = React.useMemo(
    () => ({ citations: citationIndex(turn.answer, turn.sources ?? []), faviconUrl }),
    [turn.answer, turn.sources, faviconUrl],
  );

  const { segments } = turn;
  // Before the first frame lands, an empty live thread says "Thinking…" — keyed
  // as the thread that frame opens, so it grows in place rather than remounting.
  const shown: readonly TurnSegment[] =
    segments.length === 0 && turn.running ? [{ kind: "activity", key: `${turn.key}a0`, steps: [] }] : segments;
  const lastActivity = segments.findLastIndex((s) => s.kind === "activity");
  const threads = segments.filter((s) => s.kind === "activity").length;
  // The turn's duration is the thread's only when the turn has one thread — split
  // across two it would claim the whole turn for each.
  const durationMs = !turn.running && threads === 1 ? turn.meta?.durationMs : undefined;

  // Word fade-in on the growing answer only — history renders still.
  const animated = m.reduced
    ? false
    : { animation: "fadeIn", duration: Math.round(m.duration.slow * 1000), sep: "word" as const };

  return (
    <div className="@container/turn min-w-0" data-agent-turn>
      <div className="group/turn flex min-w-0 flex-col gap-2 @lg/turn:flex-row @lg/turn:gap-3">
        {/* The avatar in the gutter. In a narrow box the gutter would cost too much width: it moves into the header. */}
        <AgentAvatar avatar={avatar} className="hidden @lg/turn:flex" />

        <div className="flex min-w-0 flex-1 flex-col gap-3 pb-1 text-[0.9375rem] leading-relaxed">
          {agentName ? (
            <TurnHeader
              name={agentName}
              avatar={avatar}
              running={turn.running && shown.at(-1)?.kind === "text"}
              answering={l.answering}
            />
          ) : null}
          <CitationProvider value={citations}>
            {shown.map((seg, i) =>
              seg.kind === "activity" ? (
                <React.Fragment key={seg.key}>
                  <ActivityThread
                    steps={seg.steps}
                    live={turn.running && i === shown.length - 1}
                    durationMs={durationMs}
                    onOpenSources={openSources}
                    faviconUrl={faviconUrl}
                    effect={effect}
                    // Its icons stand on the text's left edge.
                    className="-ml-[9px] w-[calc(100%+9px)]"
                  />
                  {i === lastActivity && sources.length > 0 ? (
                    <SourceCards sources={sources} faviconUrl={faviconUrl} onOpen={openSources} />
                  ) : null}
                </React.Fragment>
              ) : seg.failed ? (
                <FailureNotice
                  key={seg.key}
                  title={l.failed}
                  text={seg.text}
                  retry={l.retry}
                  onRetry={turn.running ? undefined : onRegenerate}
                />
              ) : (
                <MessageResponse
                  key={seg.key}
                  components={RESPONSE_COMPONENTS}
                  isAnimating={seg.streaming === true}
                  {...(seg.streaming ? { caret: "block" as const, animated } : {})}
                >
                  {glueCitations(tidyCitations(seg.text))}
                </MessageResponse>
              ),
            )}
          </CitationProvider>

          {!turn.running && turn.answer.length > 0 ? (
            <TurnActions
              answer={turn.answer}
              meta={turn.meta}
              onSpeak={onSpeak}
              onRegenerate={onRegenerate}
              onFeedback={onFeedback}
              pinned={isLast}
              className="-mt-1 -ml-[7px] animate-enter pointer-coarse:-ml-[13px]"
            >
              {actions}
            </TurnActions>
          ) : null}

          {isLast && !turn.running && suggestions && suggestions.length > 0 ? (
            <FollowUps items={suggestions} onPick={onPickSuggestion} title={l.followUps} effect={effect} />
          ) : null}
        </div>

        {sources.length > 0 ? (
          <SourcesSheet sources={sources} faviconUrl={faviconUrl} open={sourcesOpen} onOpenChange={setSourcesOpen} />
        ) : null}
      </div>
    </div>
  );
}

/** A turn that failed: a notice with the reason, not prose the agent wrote. */
function FailureNotice({
  title,
  text,
  retry,
  onRetry,
}: {
  readonly title: string;
  readonly text: string;
  readonly retry: string;
  readonly onRetry?: (() => void) | undefined;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-(--shape-lg) border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-sm leading-snug"
    >
      <TriangleAlert aria-hidden className="mt-px size-4 shrink-0 self-start text-destructive" />
      <div className="min-w-40 flex-1 space-y-0.5">
        <p className="font-medium text-destructive">{title}</p>
        <p className="text-foreground/80">{text}</p>
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw />
          {retry}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Who is speaking, and — while the turn works — that it does: three dots that
 * pulse in turn (no motion under reduced motion, the word stays).
 */
function TurnHeader({
  name,
  avatar,
  running,
  answering,
}: {
  readonly name: string;
  readonly avatar?: React.ReactNode | undefined;
  readonly running: boolean;
  readonly answering: string;
}) {
  return (
    <header className="flex h-6 shrink-0 items-center gap-2 text-sm leading-none">
      <AgentAvatar avatar={avatar} className="@lg/turn:hidden" />
      <span className="font-medium text-foreground">{name}</span>
      {running ? (
        <span role="status" className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <Loader />
          {answering}
        </span>
      ) : null}
    </header>
  );
}

/** The follow-ups the agent proposed, one tap to ask. */
function FollowUps({
  items,
  onPick,
  title,
  effect,
}: {
  readonly items: readonly string[];
  readonly onPick?: ((text: string) => void) | undefined;
  readonly title: string;
  readonly effect?: EffectProp | undefined;
}) {
  return (
    <section aria-label={title} className="not-prose mt-1">
      <h3 className="mb-2 text-muted-foreground text-xs leading-none">{title}</h3>
      <Suggestions className="@lg/turn:flex-row @lg/turn:flex-wrap">
        {items.slice(0, 3).map((s) => (
          <Suggestion key={s} title={s} effect={effect} disabled={!onPick} onClick={() => onPick?.(s)} />
        ))}
      </Suggestions>
    </section>
  );
}
