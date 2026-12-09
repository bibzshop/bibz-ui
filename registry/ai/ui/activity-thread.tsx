"use client";

/**
 * Activity thread — what the agent did on its way to an answer, as a light thread
 * of dot-on-a-line steps instead of a stack of bordered tool cards:
 *
 *   ✦ Reading skyscanner.com…             6s   ← live line: shimmer + elapsed time
 *   │ ● Thought: comparing low-cost carriers
 *   │ ● Searched "flights Paris Lisbon"  ◩◩◩ +7
 *   │ ◌ Reading skyscanner.com                  ← the current step pulses
 *
 * and once the answer starts, folded to "4 steps · 10 sources · 14s ▸".
 *
 * Open while live, closed a second after it stops; the user can toggle either way.
 * A step expands to its input/output (a reasoning step to its trace). A failed step
 * opens on its reason, and a step waiting for approval holds the thread open (its
 * `extra` slot is where the approval card goes). A step's `steps` nest under it
 * (a delegated agent's run).
 * Each step wears an accent for its kind (`tone`, inferred from `kind`, `status` and
 * `verb` when absent): reasoning, search, tool, code, error, done, approval.
 * Props: `steps`, `live`, `durationMs`, `faviconUrl`, `onOpenSources`, `labels`, `effect`
 * (the header pill's material; inherits the global effect).
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { reasoningHeadline } from "@/registry/ai/lib/reasoning-headline";
import { dedupeSources, type Source } from "@/registry/ai/lib/source-utils";
import { DotGrid } from "@/registry/ai/ui/loader";
import { MessageResponse } from "@/registry/ai/ui/message";
import { Shimmer } from "@/registry/ai/ui/shimmer";
import { type FaviconUrl, SourceFaces } from "@/registry/ai/ui/sources";
import { ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { ChevronRight, ExternalLink, Lightbulb, Sparkles, Wrench } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/**
 * Where a step stands. `approval` — it waits on the user's decision; `stopped` —
 * it never got a result and the turn is over (aborted, timed out).
 */
export type StepStatus = "running" | "done" | "failed" | "approval" | "stopped";

/** The accent a step wears: what kind of work it is, or how it ended. */
export type StepTone = "reasoning" | "search" | "tool" | "code" | "error" | "done" | "approval";

/** Token classes per tone: the icon chip, the dot on the line. Tokens only, so every palette follows. */
export const stepToneClasses: Record<StepTone, { readonly chip: string; readonly dot: string }> = {
  reasoning: { chip: "bg-chart-1/12 text-chart-1", dot: "bg-chart-1" },
  search: { chip: "bg-info/12 text-info", dot: "bg-info" },
  tool: { chip: "bg-chart-2/12 text-chart-2", dot: "bg-chart-2" },
  code: { chip: "bg-chart-3/14 text-chart-3", dot: "bg-chart-3" },
  error: { chip: "bg-destructive/12 text-destructive", dot: "bg-destructive" },
  done: { chip: "bg-success/12 text-success", dot: "bg-success" },
  approval: { chip: "bg-warning/18 text-warning-ink", dot: "bg-warning" },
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
  /** Its accent; inferred from `status`, `kind` and `verb` when absent. */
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

/** `14s`, `2m 05s`. */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

/** Milliseconds since `active` last became true, ticking each second; frozen after. */
function useElapsed(active: boolean): number {
  const start = React.useRef<number | null>(active ? Date.now() : null);
  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    if (!active) return undefined;
    start.current ??= Date.now();
    const tick = () => setElapsed(Date.now() - (start.current ?? Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [active]);
  return elapsed;
}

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
  /** The header pill's material; inherits the global effect. */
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
  const elapsed = useElapsed(live);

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

  const header = (
    <>
      {live ? (
        <DotGrid className="relative size-3 text-primary" />
      ) : (
        <Sparkles
          aria-hidden
          className={cn(
            "relative size-3.5 shrink-0 animate-pop-in",
            failures > 0 ? "text-destructive" : "text-primary",
          )}
        />
      )}
      {live ? (
        <>
          <Shimmer as="span" duration={1.6} className="relative truncate">
            {liveHeadline(steps, labels)}
          </Shimmer>
          <span className="relative shrink-0 text-muted-foreground tabular-nums">{formatDuration(elapsed)}</span>
        </>
      ) : (
        <span className="relative truncate">
          {summary}
          {failures > 0 ? (
            <span className="text-destructive">
              {" · "}
              {failuresText}
            </span>
          ) : null}
        </span>
      )}
      {steps.length > 0 ? (
        <ChevronRight
          aria-hidden
          className="relative size-3.5 shrink-0 transition-transform duration-fast group-data-[state=open]/thread:rotate-90"
        />
      ) : null}
    </>
  );

  const headerClass = cn(
    "relative flex w-fit max-w-full items-center gap-2 rounded-pill border border-transparent px-3 py-1 text-muted-foreground text-xs transition-colors pointer-coarse:min-h-11",
    effectClass(fx),
  );

  return (
    <ThreadContext.Provider value={env}>
      <Collapsible
        open={open && steps.length > 0}
        onOpenChange={setOpen}
        className={cn("group/thread not-prose w-full", className)}
        data-live={live || undefined}
      >
        {steps.length > 0 ? (
          <CollapsibleTrigger
            {...effectProps(effect)}
            className={cn(
              headerClass,
              live ? "bg-primary/10 ring-1 ring-primary/20" : "bg-muted/50",
              "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
            aria-label={live ? undefined : `${labels.activity}: ${[summary, failuresText].filter(Boolean).join(" · ")}`}
          >
            {header}
          </CollapsibleTrigger>
        ) : (
          <div
            {...effectProps(effect)}
            className={cn(headerClass, live ? "bg-primary/10 ring-1 ring-primary/20" : "bg-muted/50")}
            role="status"
          >
            {header}
          </div>
        )}
        <CollapsibleContent className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=open]:animate-in">
          <StepList steps={steps} className="mt-2 ml-[5px]" />
        </CollapsibleContent>
      </Collapsible>
    </ThreadContext.Provider>
  );
}

/** The dot on the line — its colour says where the step stands. */
export function StepDot({
  status,
  tone,
  className,
}: {
  readonly status: StepStatus;
  /** Tints a running or finished dot with the step's accent. */
  readonly tone?: StepTone | undefined;
  readonly className?: string | undefined;
}) {
  const accent = tone ? stepToneClasses[tone].dot : "bg-primary";
  return (
    <span
      aria-hidden
      className={cn("absolute top-[5px] left-0 flex size-[7px] items-center justify-center", className)}
    >
      {status === "running" ? (
        <span
          className={cn(
            "absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none",
            accent,
          )}
        />
      ) : null}
      <span
        className={cn(
          "relative inline-flex size-full rounded-full",
          status === "running"
            ? accent
            : status === "approval"
              ? "bg-warning"
              : status === "failed"
                ? "bg-destructive"
                : status === "stopped"
                  ? "border border-muted-foreground/50 bg-background"
                  : tone
                    ? cn(accent, "opacity-55")
                    : "bg-muted-foreground/40",
        )}
      />
    </span>
  );
}

/** Steps on a line. Recursive: a delegated agent's sub-run is a StepList too. */
function StepList({ steps, className }: { readonly steps: readonly ActivityStep[]; readonly className?: string }) {
  const m = useMotionPreset();
  return (
    <motion.ol className={cn("relative", className)}>
      <AnimatePresence initial={false}>
        {steps.map((step, i) => (
          <motion.li
            key={step.key}
            // Steps arrive one at a time during a turn — an entrance, no stagger.
            variants={m.variants.enter}
            initial="hidden"
            animate="visible"
            className="relative pb-2 pl-5 last:pb-0"
          >
            {i < steps.length - 1 ? (
              <span aria-hidden className="absolute top-3 -bottom-0.5 left-[3px] w-px bg-border" />
            ) : null}
            <StepRow step={step} />
            {step.steps && step.steps.length > 0 ? <StepList steps={step.steps} className="mt-2" /> : null}
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ol>
  );
}

function StepRow({ step }: { readonly step: ActivityStep }) {
  const env = React.useContext(ThreadContext);
  const { labels } = env;
  const m = useMotionPreset();
  const line = stepLine(step, labels);
  const tone = stepTone(step);
  const failed = step.status === "failed";
  const [open, setOpen] = React.useState(failed);
  const [details, setDetails] = React.useState(false);
  React.useEffect(() => {
    if (failed) setOpen(true);
  }, [failed]);

  const Icon = line.icon;
  const hasBody =
    step.kind === "reasoning"
      ? (step.text ?? "").length > 0
      : step.input !== undefined || step.output !== undefined || step.error !== undefined;

  const io = (
    <>
      {step.input !== undefined ? <ToolInput input={step.input} /> : null}
      <ToolOutput output={step.output} errorText={step.error} />
    </>
  );

  return (
    <div className="min-w-0">
      <StepDot status={step.status} tone={tone} className="top-[6.5px] pointer-coarse:top-[18.5px]" />
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          disabled={!hasBody}
          aria-expanded={hasBody ? open : undefined}
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-sm text-left text-xs leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11",
            hasBody && "hover:text-foreground",
          )}
        >
          <span
            aria-hidden
            data-tone={tone}
            className={cn("flex size-5 shrink-0 items-center justify-center rounded-md", stepToneClasses[tone].chip)}
          >
            <Icon className="size-3" />
          </span>
          <span className="line-clamp-2 min-w-0 break-words">
            <span className="text-muted-foreground">{line.verb}</span>
            {line.label ? <span className="text-foreground"> {line.label}</span> : null}
            {line.detail ? <span className="text-muted-foreground"> · {line.detail}</span> : null}
          </span>
          <span className="sr-only">({labels.status[step.status]})</span>
        </button>
        {step.sources && step.sources.length > 0 ? (
          <button
            type="button"
            onClick={env.onOpenSources}
            aria-label={labels.showSources}
            className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
          >
            <SourceFaces sources={step.sources} faviconUrl={env.faviconUrl} />
          </button>
        ) : null}
      </div>

      {step.extra ? <div className="mt-2">{step.extra}</div> : null}

      <AnimatePresence initial={false}>
        {open && hasBody ? (
          <motion.div
            key="body"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={m.transition.base}
            className="overflow-hidden"
          >
            <div className="space-y-3 pt-2 pb-1">
              {step.kind === "reasoning" ? (
                <MessageResponse className="text-muted-foreground text-xs leading-relaxed">
                  {step.text ?? ""}
                </MessageResponse>
              ) : (
                <>
                  {step.href ? (
                    <a
                      href={step.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted-foreground text-xs underline-offset-2 hover:text-foreground hover:underline"
                    >
                      <ExternalLink aria-hidden className="size-3" />
                      {labels.openPage}
                    </a>
                  ) : null}
                  {failed ? (
                    // A failure reads as a sentence; the raw call stays one tap away.
                    <>
                      <p className="text-destructive text-xs leading-relaxed">{step.error ?? labels.toolFailed}</p>
                      <button
                        type="button"
                        onClick={() => setDetails((d) => !d)}
                        aria-expanded={details}
                        className="inline-flex items-center gap-1 rounded-sm text-muted-foreground text-xs hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
                      >
                        <ChevronRight
                          aria-hidden
                          className={cn("size-3 transition-transform duration-fast", details && "rotate-90")}
                        />
                        {labels.details}
                      </button>
                      {details ? io : null}
                    </>
                  ) : (
                    io
                  )}
                </>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
