"use client";

/**
 * Turn actions — what you can do with an answer: copy, listen (when you pass
 * `onSpeak`), regenerate (`onRegenerate`), rate it (`onFeedback`: thumbs up or
 * down, a second press takes it back), and an info popover with what the turn
 * cost (tokens, duration). `children` go at the end: `TurnBranches` ("‹ 2/3 ›")
 * when the answer was regenerated. Icons swap with a small pop (copy → check).
 * Always visible under the last turn (`pinned`); under older ones they appear on
 * hover of a `group/turn` ancestor — and stay visible on touch screens and while
 * focused, where there is no hover.
 * A rating lights in its tone (success up, destructive down); the info popover takes `effect`
 * (inherits the global effect).
 * Props: `answer`, `meta`, `onSpeak(text, signal)`, `pinned`, `labels`, `effect`.
 */
import * as React from "react";

import { formatDuration } from "@/registry/ai/ui/activity-thread";
import { MessageAction, MessageActions } from "@/registry/ai/ui/message";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  RefreshCw,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/** What a turn cost. */
export interface TurnMeta {
  readonly usage?: { readonly tokensIn: number; readonly tokensOut: number } | undefined;
  readonly durationMs?: number | undefined;
}

export interface TurnActionsLabels {
  readonly copy: string;
  readonly copied: string;
  readonly copyAnswer: string;
  readonly listen: string;
  readonly stop: string;
  readonly listenAnswer: string;
  readonly stopListening: string;
  readonly details: string;
  readonly tokensIn: string;
  readonly tokensOut: string;
  readonly duration: string;
  readonly regenerate: string;
  readonly good: string;
  readonly bad: string;
}

const defaultLabels: TurnActionsLabels = {
  copy: "Copy",
  copied: "Copied",
  copyAnswer: "Copy the answer",
  listen: "Listen",
  stop: "Stop",
  listenAnswer: "Listen to the answer",
  stopListening: "Stop reading",
  details: "Answer details",
  tokensIn: "Tokens sent",
  tokensOut: "Tokens generated",
  duration: "Duration",
  regenerate: "Regenerate",
  good: "Good answer",
  bad: "Bad answer",
};

/** How the user rated an answer. */
export type TurnFeedback = "up" | "down";

const fmt = new Intl.NumberFormat("en-US");

const actionClass =
  "size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-11 pointer-coarse:-my-2";

export interface TurnActionsProps {
  readonly answer: string;
  readonly meta?: TurnMeta | undefined;
  /** Speak `text`, resolve when playback ends; `signal` aborts it. Absent: no listen action. */
  readonly onSpeak?: ((text: string, signal: AbortSignal) => Promise<void>) | undefined;
  /** The last turn: actions always shown rather than on hover. */
  readonly pinned?: boolean | undefined;
  /** Ask again. Absent: no regenerate action. */
  readonly onRegenerate?: (() => void) | undefined;
  /** The rating changed (`null`: taken back). Absent: no thumbs. */
  readonly onFeedback?: ((value: TurnFeedback | null) => void) | undefined;
  /** The rating, when you hold it; uncontrolled otherwise. */
  readonly feedback?: TurnFeedback | null | undefined;
  readonly labels?: Partial<TurnActionsLabels> | undefined;
  /** The info popover's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
  readonly className?: string | undefined;
  /** After the actions: `TurnBranches`, your own `MessageAction`s. */
  readonly children?: React.ReactNode;
}

/** An icon that pops in when it changes (copy → check). */
function Swap({ id, children }: { readonly id: string; readonly children: React.ReactNode }) {
  return (
    <span key={id} className="inline-flex animate-pop-in">
      {children}
    </span>
  );
}

export function TurnActions({
  answer,
  meta,
  onSpeak,
  pinned = false,
  onRegenerate,
  onFeedback,
  feedback,
  labels,
  effect,
  className,
  children,
}: TurnActionsProps) {
  const l = { ...defaultLabels, ...labels };
  const fx = useActiveEffect(effect);
  const [innerRating, setInnerRating] = React.useState<TurnFeedback | null>(null);
  const rating = feedback === undefined ? innerRating : feedback;
  const rate = (value: TurnFeedback) => {
    const next = rating === value ? null : value;
    setInnerRating(next);
    onFeedback?.(next);
  };
  const [copied, setCopied] = React.useState(false);
  const [speaking, setSpeaking] = React.useState(false);
  const speech = React.useRef<AbortController | null>(null);

  // Leaving the conversation stops the voice — it must not outlive its answer.
  React.useEffect(() => () => speech.current?.abort(), []);

  const copy = () => {
    void navigator.clipboard?.writeText(answer).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {},
    );
  };

  const speak = async () => {
    if (!onSpeak) return;
    if (speech.current) {
      speech.current.abort();
      return;
    }
    const ctl = new AbortController();
    speech.current = ctl;
    setSpeaking(true);
    try {
      await onSpeak(answer, ctl.signal);
    } catch {
      // The caller reports its own playback errors.
    } finally {
      if (speech.current === ctl) speech.current = null;
      setSpeaking(false);
    }
  };

  const usage = meta?.usage;
  const hasInfo = usage !== undefined || meta?.durationMs !== undefined;

  return (
    <MessageActions
      className={cn(
        "gap-0.5 transition-opacity duration-fast",
        !pinned && "opacity-0 focus-within:opacity-100 group-hover/turn:opacity-100 [@media(hover:none)]:opacity-100",
        // Playing keeps the stop button reachable whatever the hover says.
        speaking && "opacity-100",
        className,
      )}
    >
      <MessageAction label={l.copyAnswer} tooltip={copied ? l.copied : l.copy} onClick={copy} className={actionClass}>
        <Swap id={copied ? "check" : "copy"}>
          {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
        </Swap>
      </MessageAction>
      {onRegenerate ? (
        <MessageAction
          label={l.regenerate}
          tooltip={l.regenerate}
          onClick={onRegenerate}
          className={cn(actionClass, "group/regen")}
        >
          <RefreshCw className="size-3.5 transition-transform duration-slow ease-standard group-hover/regen:rotate-180" />
        </MessageAction>
      ) : null}
      {onFeedback ? (
        <>
          <MessageAction
            label={l.good}
            tooltip={l.good}
            aria-pressed={rating === "up"}
            onClick={() => rate("up")}
            className={cn(
              actionClass,
              rating === "up" && "bg-success/10 text-success hover:bg-success/15 hover:text-success",
            )}
          >
            <Swap id={`up-${rating === "up"}`}>
              <ThumbsUp className={cn("size-3.5", rating === "up" && "fill-current")} />
            </Swap>
          </MessageAction>
          <MessageAction
            label={l.bad}
            tooltip={l.bad}
            aria-pressed={rating === "down"}
            onClick={() => rate("down")}
            className={cn(
              actionClass,
              rating === "down" && "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive",
            )}
          >
            <Swap id={`down-${rating === "down"}`}>
              <ThumbsDown className={cn("size-3.5", rating === "down" && "fill-current")} />
            </Swap>
          </MessageAction>
        </>
      ) : null}
      {onSpeak ? (
        <MessageAction
          label={speaking ? l.stopListening : l.listenAnswer}
          tooltip={speaking ? l.stop : l.listen}
          onClick={() => void speak()}
          aria-pressed={speaking}
          className={cn(actionClass, speaking && "bg-primary/10 text-primary")}
        >
          {speaking ? <Square className="size-3 fill-current" /> : <Volume2 className="size-3.5" />}
        </MessageAction>
      ) : null}
      {speaking ? (
        <span aria-hidden className="flex h-3 items-end gap-px px-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-0.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
              style={{ height: `${6 + i * 3}px`, animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      ) : null}
      {hasInfo ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={l.details}
              className={cn(
                actionClass,
                "inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Info className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            collisionPadding={16}
            {...effectProps(effect)}
            className={cn("w-[min(14rem,calc(100vw-2rem))] p-3 text-xs", effectClass(fx))}
          >
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
              {usage ? (
                <>
                  <dt className="text-muted-foreground">{l.tokensIn}</dt>
                  <dd className="text-right tabular-nums">{fmt.format(usage.tokensIn)}</dd>
                  <dt className="text-muted-foreground">{l.tokensOut}</dt>
                  <dd className="text-right tabular-nums">{fmt.format(usage.tokensOut)}</dd>
                </>
              ) : null}
              {meta?.durationMs !== undefined ? (
                <>
                  <dt className="text-muted-foreground">{l.duration}</dt>
                  <dd className="text-right tabular-nums">{formatDuration(meta.durationMs)}</dd>
                </>
              ) : null}
            </dl>
          </PopoverContent>
        </Popover>
      ) : null}
      {children}
    </MessageActions>
  );
}

export interface TurnBranchesProps {
  /** 0-based. */
  readonly current: number;
  readonly total: number;
  readonly onChange: (index: number) => void;
  readonly labels?: { readonly previous?: string; readonly next?: string } | undefined;
  readonly className?: string | undefined;
}

/** "‹ 2/3 ›": the versions of a regenerated answer. Renders nothing for one version. */
export function TurnBranches({ current, total, onChange, labels, className }: TurnBranchesProps) {
  if (total < 2) return null;
  return (
    <span data-slot="turn-branches" className={cn("inline-flex items-center text-muted-foreground text-xs", className)}>
      <MessageAction
        label={labels?.previous ?? "Previous version"}
        disabled={current <= 0}
        onClick={() => onChange(current - 1)}
        className={actionClass}
      >
        <ChevronLeft className="size-3.5" />
      </MessageAction>
      <span className="min-w-8 text-center tabular-nums" aria-live="polite">
        {current + 1}/{total}
      </span>
      <MessageAction
        label={labels?.next ?? "Next version"}
        disabled={current >= total - 1}
        onClick={() => onChange(current + 1)}
        className={actionClass}
      >
        <ChevronRight className="size-3.5" />
      </MessageAction>
    </span>
  );
}
