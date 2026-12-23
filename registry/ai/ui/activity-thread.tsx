"use client";

/**
 * Activity thread — what the agent did on its way to an answer, as one light timeline
 * (the rows of `run.tsx`) instead of a stack of bordered tool cards:
 *
 *   ⁙ Reading skyscanner.com…            6s ⌄  ← live line: shimmer + elapsed time
 *   ⌕ Searched "flights Paris Lisbon"   ◩◩◩ +7 ›
 *   ⊕ Reading skyscanner.com                ◌   ← the current step turns
 *
 * and once the answer starts, folded to "4 steps · 10 sources · 14s ›".
 *
 * Open while live, closed a second after it stops; the user can toggle either way.
 * A step expands to its input/output (a reasoning step to its trace). A failed step
 * opens on its reason, and a step waiting for approval holds the thread open (its
 * `extra` slot is where the approval card goes). A step's `steps` nest under it
 * (a delegated agent's run).
 * Icons are neutral: only a failure or a pending decision is coloured. A step's `tone`
 * tints its icon when you ask for it.
 * Props: `steps`, `live`, `durationMs`, `faviconUrl`, `onOpenSources`, `labels`, `effect`
 * (the header line's material; inherits the global effect).
 */
import * as React from "react";

import { reasoningHeadline } from "@/registry/ai/lib/reasoning-headline";
import { dedupeSources, type Source } from "@/registry/ai/lib/source-utils";
import { DotGrid } from "@/registry/ai/ui/loader";
import { MessageResponse } from "@/registry/ai/ui/message";
import { formatDuration, RunContent, RunElapsed, RunRow, RunStep, runRail } from "@/registry/ai/ui/run";
import { Shimmer } from "@/registry/ai/ui/shimmer";
import { type FaviconUrl, SourceFaces } from "@/registry/ai/ui/sources";
import { ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { Collapsible, CollapsibleContent } from "@/registry/base/ui/collapsible";
import { ChevronRight, ExternalLink, Lightbulb, Sparkles, Wrench } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/**
 * Where a step stands. `approval` — it waits on the user's decision; `stopped` —
 * it never got a result and the turn is over (aborted, timed out).
 */
export type StepStatus = "running" | "done" | "failed" | "approval" | "stopped";

/** The accent a step wears: what kind of work it is, or how it ended. */
export type StepTone = "reasoning" | "search" | "tool" | "code" | "error" | "done" | "approval";

/** Token classes per tone: a chip, a dot, the bare icon. Tokens only, so every palette follows. */
export const stepToneClasses: Record<StepTone, { readonly chip: string; readonly dot: string; readonly ink: string }> =
  {
    reasoning: {
      chip: "bg-chart-1/12 text-chart-1",
      dot: "bg-chart-1",
      ink: "text-[color-mix(in_oklab,var(--chart-1)_60%,var(--foreground))]",
    },
    search: { chip: "bg-info/12 text-info", dot: "bg-info", ink: "text-info" },
    tool: {
      chip: "bg-chart-2/12 text-chart-2",
      dot: "bg-chart-2",
      ink: "text-[color-mix(in_oklab,var(--chart-2)_60%,var(--foreground))]",
    },
    code: {
      chip: "bg-chart-3/14 text-chart-3",
      dot: "bg-chart-3",
      ink: "text-[color-mix(in_oklab,var(--chart-3)_60%,var(--foreground))]",
    },
    error: { chip: "bg-destructive/12 text-destructive", dot: "bg-destructive", ink: "text-destructive" },
    done: { chip: "bg-success/12 text-success", dot: "bg-success", ink: "text-success" },
    approval: { chip: "bg-warning/18 text-warning", dot: "bg-warning", ink: "text-warning" },
  };

const SEARCH_VERB = /search|look|find|query|brows|read|fetch|open|visit|crawl|scrap/i;
const CODE_VERB = /edit|writ|creat|patch|code|file|diff|modif|refactor|rename|delet/i;

/** A step's tone: its own, else from its state, its kind, then its verb. */
export function stepTone(step: Pick<ActivityStep, "tone" | "status" | "kind" | "verb">): StepTone {
  if (step.tone) return step.tone;
  if (step.status === "failed") return "error";
  if (step.status === "approval") return "approval";
  if (step.kind === "reasoning") return "reasoning";
  if (step.verb && SEARCH_VERB.test(step.verb)) return "search";
  if (step.verb && CODE_VERB.test(step.verb)) return "code";
  return "tool";
}

export interface ActivityStep {
  readonly key: string;
  readonly status: StepStatus;
  /** A `reasoning` step shows its `text` as markdown; its line is the trace's headline. */
  readonly kind?: "reasoning" | "tool" | undefined;
  /** Tints its icon; neutral when absent. */
  readonly tone?: StepTone | undefined;
  readonly icon?: React.ComponentType<{ className?: string }> | undefined;
  /** What it did: "Searched", "Read". A reasoning step defaults to "Thinking" / "Thought". */
  readonly verb?: string | undefined;
  /** On what: the query, the page. */
  readonly label?: string | undefined;
  /** Muted after the label: "12 results". */
  readonly detail?: string | undefined;
  /** The reasoning trace. */
  readonly text?: string | undefined;
  readonly input?: unknown;
  readonly output?: unknown;
  /** Why it failed, as a sentence. */
  readonly error?: string | undefined;
  /** A page the step opened ("Open the page"). */
  readonly href?: string | undefined;
  /** The pages this step read: favicons on its row. */
  readonly sources?: readonly Source[] | undefined;
  /** A sub-run's steps (a delegated agent), nested under this one. */
  readonly steps?: readonly ActivityStep[] | undefined;
  /** Rendered under the row: an approval card, a preview. */
  readonly extra?: React.ReactNode;
}

export interface ActivityThreadLabels {
  readonly thinking: string;
  readonly thought: string;
  readonly awaitingApproval: string;
  readonly steps: (n: number) => string;
  readonly sources: (n: number) => string;
  readonly failures: (n: number) => string;
  readonly activity: string;
  readonly showSources: string;
  readonly openPage: string;
  readonly toolFailed: string;
  readonly details: string;
  readonly status: Record<StepStatus, string>;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const defaultActivityLabels: ActivityThreadLabels = {
  thinking: "Thinking",
  thought: "Thought",
  awaitingApproval: "Waiting for your approval…",
  steps: (n) => plural(n, "step", "steps"),
  sources: (n) => plural(n, "source", "sources"),
  failures: (n) => plural(n, "failure", "failures"),
  activity: "Activity",
  showSources: "Show the sources",
  openPage: "Open the page",
  toolFailed: "The tool failed.",
  details: "Details",
  status: { running: "running", done: "done", failed: "failed", approval: "waiting for approval", stopped: "stopped" },
};

interface ThreadEnv {
  readonly faviconUrl?: FaviconUrl;
  readonly onOpenSources?: (() => void) | undefined;
  readonly labels: ActivityThreadLabels;
}

const ThreadContext = React.createContext<ThreadEnv>({ labels: defaultActivityLabels });

/** How long after the thread stops being live it folds itself away. */
const AUTO_CLOSE_MS = 1000;

export { formatDuration };

interface StepLine {
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly verb: string;
  readonly label: string;
  readonly detail?: string | undefined;
}

function stepLine(step: ActivityStep, labels: ActivityThreadLabels): StepLine {
  if (step.kind === "reasoning") {
    const headline = step.label ?? reasoningHeadline(step.text ?? "");
    const verb = step.verb ?? (step.status === "running" ? labels.thinking : labels.thought);
    return { icon: step.icon ?? Lightbulb, verb: headline ? `${verb}:` : verb, label: headline };
  }
  return { icon: step.icon ?? Wrench, verb: step.verb ?? "", label: step.label ?? "", detail: step.detail };
}

/** The live line: what the thread is on right now. */
function liveHeadline(steps: readonly ActivityStep[], labels: ActivityThreadLabels): string {
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (!step) continue;
    if (step.status === "approval") return labels.awaitingApproval;
    if (step.status === "running") {
      const l = stepLine(step, labels);
      const line = `${l.verb} ${l.label}`.trim();
      return line.endsWith("…") ? line : `${line}…`;
    }
  }
  return `${labels.thinking}…`;
}

/** Whether a step (or anything nested in it) needs the user right now. */
export const stepAwaitsUser = (step: ActivityStep): boolean =>
  step.status === "approval" || (step.steps?.some(stepAwaitsUser) ?? false);

/** Every source of a run of steps, nested ones included, deduplicated. */
export const stepSources = (steps: readonly ActivityStep[]): Source[] =>
  dedupeSources(steps.flatMap((s) => [...(s.sources ?? []), ...stepSources(s.steps ?? [])]));

export interface ActivityThreadProps {
  readonly steps: readonly ActivityStep[];
  /** The turn works on this thread right now (nothing written after it yet). */
  readonly live: boolean;
  /** The run's duration — shown once done; absent, no time. */
  readonly durationMs?: number | undefined;
  readonly faviconUrl?: FaviconUrl;
  /** The favicons of a step were clicked (open your sources sheet). */
  readonly onOpenSources?: (() => void) | undefined;
  readonly labels?: Partial<ActivityThreadLabels> | undefined;
  /** The header line's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
  readonly className?: string | undefined;
}

export function ActivityThread({
  steps,
  live,
  durationMs,
  faviconUrl,
  onOpenSources,
  labels: labelsProp,
  effect,
  className,
}: ActivityThreadProps) {
  const fx = useActiveEffect(effect);
  const labels = React.useMemo(() => ({ ...defaultActivityLabels, ...labelsProp }), [labelsProp]);
  const env = React.useMemo(() => ({ faviconUrl, onOpenSources, labels }), [faviconUrl, onOpenSources, labels]);
  const failures = steps.filter((s) => s.status === "failed").length;
  // A step that needs the user, or one that failed, holds the thread open: an
  // approval must be seen to be answered, and an error the user has to click to
  // find is an error they will not find.
  const holdOpen = failures > 0 || steps.some(stepAwaitsUser);
  const [open, setOpen] = React.useState(live || holdOpen);

  // Auto-open while live, auto-close once after it stops (unless held). Only
  // transitions move it, so a manual toggle sticks.
  const wasLive = React.useRef(live);
  const holdRef = React.useRef(holdOpen);
  holdRef.current = holdOpen;
  React.useEffect(() => {
    if (live) {
      wasLive.current = true;
      setOpen(true);
      return undefined;
    }
    if (!wasLive.current) return undefined;
    wasLive.current = false;
    const id = setTimeout(() => {
      if (!holdRef.current) setOpen(false);
    }, AUTO_CLOSE_MS);
    return () => clearTimeout(id);
  }, [live]);
  React.useEffect(() => {
    if (holdOpen) setOpen(true);
  }, [holdOpen]);

  const sources = React.useMemo(() => stepSources(steps), [steps]);
  const summary = [
    labels.steps(steps.length),
    ...(sources.length > 0 ? [labels.sources(sources.length)] : []),
    ...(durationMs !== undefined ? [formatDuration(durationMs)] : []),
  ].join(" · ");
  const failuresText = failures > 0 ? labels.failures(failures) : "";

  const unfolded = open && steps.length > 0;

  const line = {
    icon: live ? (
      <DotGrid className="size-3 text-foreground" />
    ) : (
      <Sparkles className={failures > 0 ? "text-destructive" : undefined} />
    ),
    // One light at a time. Folded, the headline says what runs, and carries it; it can be a whole sentence: as the
    // label, it gives way to the clock. Open, the running step says it itself.
    label:
      live && !unfolded ? (
        <Shimmer as="span" className="max-w-full truncate align-bottom">
          {liveHeadline(steps, labels)}
        </Shimmer>
      ) : undefined,
    verb: live ? (
      unfolded ? (
        labels.steps(steps.length)
      ) : undefined
    ) : (
      <>
        {summary}
        {failures > 0 ? <span className="text-destructive"> · {failuresText}</span> : null}
      </>
    ),
    meta: live ? <RunElapsed /> : undefined,
    className: cn("w-fit max-w-full [&>span]:shrink", effectClass(fx)),
  };

  return (
    <ThreadContext.Provider value={env}>
      <Collapsible
        data-slot="activity-thread"
        open={unfolded}
        onOpenChange={setOpen}
        className={cn("not-prose w-full min-w-0", className)}
        data-live={live || undefined}
      >
        {steps.length > 0 ? (
          <RunRow {...line} {...effectProps(effect)} />
        ) : (
          <div role="status">
            <RunRow {...line} static />
          </div>
        )}
        <CollapsibleContent>
          <StepList steps={steps} live={live} className="pt-0.5" />
        </CollapsibleContent>
      </Collapsible>
    </ThreadContext.Provider>
  );
}

/** Steps on a rail. Recursive: a delegated agent's sub-run is a StepList too. */
function StepList({
  steps,
  live,
  className,
}: {
  readonly steps: readonly ActivityStep[];
  readonly live: boolean;
  readonly className?: string;
}) {
  // The steps there at first are simply shown; one that joins a live run enters.
  const first = React.useRef(steps.length);
  return (
    <ol className={cn("flex min-w-0 list-none flex-col gap-0.5 p-0", runRail, className)}>
      {steps.map((step, i) => (
        <li key={step.key} className={cn("min-w-0", live && i >= first.current && "animate-enter")}>
          <StepRow step={step} live={live} />
        </li>
      ))}
    </ol>
  );
}

const StepRow = React.memo(function StepRow({ step, live }: { readonly step: ActivityStep; readonly live: boolean }) {
  const env = React.useContext(ThreadContext);
  const { labels } = env;
  const line = stepLine(step, labels);
  const failed = step.status === "failed";
  // With no label there is no light: the step keeps its mark.
  const running = live && step.status === "running" && line.label !== "";
  const [open, setOpen] = React.useState(failed);
  const [details, setDetails] = React.useState(false);
  React.useEffect(() => {
    if (failed) setOpen(true);
  }, [failed]);

  const Icon = line.icon;
  const hasBody =
    step.kind === "reasoning"
      ? (step.text ?? "").length > 0
      : step.input !== undefined || step.output !== undefined || step.error !== undefined || step.href !== undefined;
  const sources =
    step.sources && step.sources.length > 0 ? (
      <button
        type="button"
        onClick={env.onOpenSources}
        disabled={!env.onOpenSources}
        title={labels.showSources}
        className="relative shrink-0 rounded-full outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:after:-inset-2.5"
      >
        <span className="sr-only">{labels.showSources}</span>
        <span aria-hidden>
          <SourceFaces sources={step.sources} faviconUrl={env.faviconUrl} />
        </span>
      </button>
    ) : undefined;

  const io = (
    <>
      {step.input !== undefined ? <ToolInput input={step.input} /> : null}
      <ToolOutput output={step.output} errorText={step.error} />
    </>
  );

  return (
    <RunStep open={open && hasBody} onOpenChange={setOpen}>
      <RunRow
        static={!hasBody}
        data-status={step.status}
        icon={<Icon className={cn("size-3.5", step.tone && stepToneClasses[step.tone].ink)} />}
        verb={line.verb}
        label={
          running && line.label ? (
            <Shimmer as="span" className="max-w-full truncate align-bottom">
              {line.label}
            </Shimmer>
          ) : (
            line.label
          )
        }
        detail={line.detail}
        actions={sources}
        // Done is the rule, so it goes without a mark, and the light says what runs; a screen reader still hears both.
        status={step.status === "done" || running ? undefined : step.status}
        statusLabel={labels.status[step.status]}
        meta={
          step.status === "done" || running ? <span className="sr-only">{labels.status[step.status]}</span> : undefined
        }
      />
      {step.extra ? <div className="py-1.5 pl-[34px]">{step.extra}</div> : null}
      {hasBody ? (
        <RunContent className="space-y-3">
          {step.kind === "reasoning" ? (
            <MessageResponse className="text-[13px] text-muted-foreground leading-relaxed">
              {step.text ?? ""}
            </MessageResponse>
          ) : (
            <>
              {step.href ? (
                <a
                  href={step.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground text-xs underline-offset-2 hover:text-foreground hover:underline pointer-coarse:min-h-10"
                >
                  <ExternalLink aria-hidden className="size-3" />
                  {labels.openPage}
                </a>
              ) : null}
              {failed ? (
                // A failure reads as a sentence; the raw call stays one tap away.
                <div className="space-y-2">
                  <p className="text-destructive">{step.error ?? labels.toolFailed}</p>
                  {step.input !== undefined || step.output !== undefined ? (
                    <button
                      type="button"
                      onClick={() => setDetails((d) => !d)}
                      aria-expanded={details}
                      className="inline-flex min-h-6 items-center gap-1 rounded-sm text-muted-foreground text-xs outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-10"
                    >
                      <ChevronRight
                        aria-hidden
                        className={cn("size-3 transition-transform duration-fast", details && "rotate-90")}
                      />
                      {labels.details}
                    </button>
                  ) : null}
                  {details ? io : null}
                </div>
              ) : (
                io
              )}
            </>
          )}
        </RunContent>
      ) : null}
      {step.steps && step.steps.length > 0 ? <StepList steps={step.steps} live={live} className="pl-7" /> : null}
    </RunStep>
  );
});
