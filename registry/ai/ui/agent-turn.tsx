"use client";

/**
 * Agent turn — everything the agent did between two user messages: its segments
 * in order (activity threads and prose), the sources it read, what you can do with
 * the answer, and on the last turn the follow-ups it proposes. Not boxed: an avatar
 * in the gutter plus a rail marks it, so a long answer reads as prose.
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

import { citationIndex, type Source, tidyCitations } from "@/registry/ai/lib/source-utils";
import { type ActivityStep, ActivityThread } from "@/registry/ai/ui/activity-thread";
import { CitationLink, CitationProvider } from "@/registry/ai/ui/citations";
import { Loader } from "@/registry/ai/ui/loader";
import { MessageResponse } from "@/registry/ai/ui/message";
import { type FaviconUrl, SourceCards, SourcesSheet } from "@/registry/ai/ui/sources";
import { TurnActions, type TurnFeedback, type TurnMeta } from "@/registry/ai/ui/turn-actions";
import { ArrowRight, Sparkles, TriangleAlert } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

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
}

const defaultLabels: AgentTurnLabels = {
  answering: "answering",
  failed: "The answer did not complete",
  followUps: "Follow-ups",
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
        {/* The avatar in the gutter, with the rail the turn hangs from. In a narrow box the
          gutter would cost too much width: the avatar moves into the header. */}
        <div className="relative hidden w-6 shrink-0 justify-center @lg/turn:flex">
          <AgentAvatar avatar={avatar} className="absolute top-0" />
          <span aria-hidden className="absolute top-8 bottom-1 w-px rounded-full bg-line" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 pb-1 text-[0.9375rem] leading-relaxed">
          {agentName ? (
            <TurnHeader name={agentName} avatar={avatar} running={turn.running} answering={l.answering} />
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
                  />
                  {i === lastActivity && sources.length > 0 ? (
                    <SourceCards sources={sources} faviconUrl={faviconUrl} onOpen={openSources} />
                  ) : null}
                </React.Fragment>
              ) : seg.failed ? (
                <FailureNotice key={seg.key} title={l.failed} text={seg.text} />
              ) : (
                <MessageResponse
                  key={seg.key}
                  components={RESPONSE_COMPONENTS}
                  isAnimating={seg.streaming === true}
                  {...(seg.streaming ? { caret: "block" as const, animated } : {})}
                >
                  {tidyCitations(seg.text)}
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
              className="-ml-1.5 animate-enter"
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
function FailureNotice({ title, text }: { readonly title: string; readonly text: string }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-(--shape-lg) bg-destructive/10 px-3 py-2.5 text-sm">
      <TriangleAlert aria-hidden className="mt-1 size-4 shrink-0 text-destructive" />
      <div className="min-w-0 space-y-0.5">
        <p className="font-medium text-destructive">{title}</p>
        <p className="text-muted-foreground">{text}</p>
      </div>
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
    <header className="flex h-6 items-center gap-2 text-sm leading-none">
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
  const fx = useActiveEffect(effect);
  return (
    <section aria-label={title} className="not-prose mt-1">
      <h3 className="mb-2 font-medium text-muted-foreground text-xs leading-none">{title}</h3>
      <ul className="flex flex-col gap-1.5 @lg/turn:flex-row @lg/turn:flex-wrap">
        {items.slice(0, 3).map((s, i) => (
          <li
            key={s}
            className="min-w-0 animate-enter @lg/turn:max-w-full"
            style={{ "--stagger": i + 1 } as React.CSSProperties}
          >
            <button
              type="button"
              disabled={!onPick}
              onClick={() => onPick?.(s)}
              {...effectProps(effect)}
              className={cn(
                "group/sugg flex min-h-8 w-full items-center gap-2 rounded-(--shape-lg) border border-line bg-surface-raised surface-raised px-3 py-1.5 text-left text-sm leading-snug transition-[background-color,border-color] duration-fast enabled:hover:border-line-strong enabled:hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground @lg/turn:w-auto pointer-coarse:min-h-11",
                effectClass(fx),
              )}
            >
              <span className="min-w-0 flex-1 break-words">{s}</span>
              <ArrowRight
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-fast group-hover/sugg:translate-x-0.5 group-hover/sugg:text-foreground"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
