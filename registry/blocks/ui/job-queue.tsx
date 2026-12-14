"use client";

/**
 * JobQueue — background worker pool and queue monitor block.
 *
 * Features: attention-priority grouping (`Needs review`, `Failed`, `Running`,
 * `Queued`, `Completed`) with summary tabs and counts, live `StatusMark`
 * lifecycle glyphs, queue name, attempt count, elapsed duration, contextual
 * retry / approve / cancel actions, and an expandable detail drawer inspecting
 * the job payload and error trace through `JsonInspector`.
 *
 * Props: `jobs`, `defaultJobs`, `onJobsChange`, `onRetry`, `onApprove`,
 * `onCancel`, `defaultExpandedId`, `title`, `description`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import {
  Activity,
  AlertTriangle,
  Ban,
  Check,
  ChevronDown,
  Clock,
  RotateCcw,
  Search,
  Server,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { JsonInspector } from "@/registry/data/ui/json-inspector";

export type JobStatus = "needs_review" | "failed" | "running" | "queued" | "completed" | "cancelled";

export interface JobErrorTrace {
  code: string;
  message: string;
  retryable?: boolean;
  stack?: string[];
  context?: Record<string, unknown>;
}

export interface QueueJob {
  id: string;
  name: string;
  queue: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  durationMs?: number;
  /** Determinate progress 0..1 while running. */
  progress?: number;
  createdAt: string;
  worker?: string;
  reviewReason?: string;
  payload: Record<string, unknown>;
  error?: JobErrorTrace;
}

export interface JobQueueProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Controlled job list. */
  jobs?: QueueJob[];
  /** Uncontrolled initial job list. */
  defaultJobs?: QueueJob[];
  /** Called whenever job states are mutated by retry / approve / cancel actions. */
  onJobsChange?: (jobs: QueueJob[]) => void;
  onRetry?: (job: QueueJob) => void;
  onApprove?: (job: QueueJob) => void;
  onCancel?: (job: QueueJob) => void;
  /** Optional job ID expanded on mount. */
  defaultExpandedId?: string | null;
  title?: string;
  description?: string;
}

type AttentionGroup = "needs_review" | "failed" | "running" | "queued" | "completed";

const ATTENTION_GROUPS: readonly {
  id: AttentionGroup;
  label: string;
  toneClass: string;
}[] = [
  { id: "needs_review", label: "Needs review", toneClass: "text-warning-ink dark:text-warning" },
  { id: "failed", label: "Failed", toneClass: "text-destructive" },
  { id: "running", label: "Running", toneClass: "text-info" },
  { id: "queued", label: "Queued", toneClass: "text-muted-foreground" },
  { id: "completed", label: "Completed", toneClass: "text-success" },
];

export const DEFAULT_QUEUE_JOBS: QueueJob[] = [
  {
    id: "job_94f1c",
    name: "refund.batch.execute",
    queue: "billing",
    status: "needs_review",
    attempts: 1,
    maxAttempts: 3,
    durationMs: 0,
    createdAt: "3m ago",
    reviewReason: "Refund total ($14,820.00) exceeds automatic threshold ($5,000.00). Requires operator approval.",
    payload: {
      batchId: "rf_2026_03_29",
      currency: "USD",
      amountCents: 1482000,
      affectedOrders: 18,
      initiatedBy: "system:chargeback-guard",
    },
  },
  {
    id: "job_94e8a",
    name: "webhook.deliver.invoice_paid",
    queue: "webhooks",
    status: "failed",
    attempts: 3,
    maxAttempts: 3,
    durationMs: 4210,
    createdAt: "7m ago",
    worker: "wrk-eu-04",
    payload: {
      eventId: "evt_01JX9W82P",
      endpoint: "https://api.partner-erp.example/hooks/billing",
      invoiceId: "inv_88421",
      customerId: "cus_091a",
    },
    error: {
      code: "UPSTREAM_TIMEOUT",
      message: "Socket timed out after 4000ms awaiting HTTP 2xx from partner endpoint",
      retryable: true,
      context: { httpStatus: 504, region: "eu-west-1", attempt: 3 },
      stack: [
        "TimeoutError: Request exceeded 4000ms deadline",
        "  at deliverWebhook (workers/webhooks/deliver.ts:84:15)",
        "  at processJob (runtime/pool/executor.ts:142:22)",
      ],
    },
  },
  {
    id: "job_94f30",
    name: "embeddings.reindex.catalog",
    queue: "ai-indexing",
    status: "running",
    attempts: 1,
    maxAttempts: 3,
    durationMs: 12840,
    progress: 0.68,
    createdAt: "1m ago",
    worker: "wrk-gpu-02",
    payload: {
      workspaceId: "ws_bibz_prod",
      collection: "products_v4",
      documents: 12400,
      model: "text-embedding-3-large",
    },
  },
  {
    id: "job_94f32",
    name: "export.ledger.parquet",
    queue: "reports",
    status: "running",
    attempts: 1,
    maxAttempts: 2,
    durationMs: 3120,
    progress: 0.34,
    createdAt: "42s ago",
    worker: "wrk-eu-01",
    payload: {
      period: "2026-Q1",
      compression: "zstd",
      destination: "s3://bibz-exports/2026-q1/ledger.parquet",
    },
  },
  {
    id: "job_94f39",
    name: "email.digest.weekly",
    queue: "notifications",
    status: "queued",
    attempts: 0,
    maxAttempts: 3,
    createdAt: "19s ago",
    payload: {
      template: "weekly-ops-summary",
      recipients: 342,
      scheduledFor: "2026-04-06T08:00:00Z",
    },
  },
  {
    id: "job_94d90",
    name: "sync.stripe.subscriptions",
    queue: "billing",
    status: "completed",
    attempts: 1,
    maxAttempts: 3,
    durationMs: 890,
    createdAt: "14m ago",
    worker: "wrk-eu-02",
    payload: {
      syncedCount: 618,
      cursor: "sub_1Pq82k",
      dryRun: false,
    },
  },
];

function toStatusMark(status: JobStatus): StatusMarkStatus {
  if (status === "running") return "running";
  if (status === "failed") return "failed";
  if (status === "completed") return "done";
  if (status === "cancelled") return "cancelled";
  return "pending";
}

function formatDuration(ms?: number): string {
  if (ms === undefined || ms <= 0) return "—";
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${min}m ${rem}s`;
}

function groupForJob(job: QueueJob): AttentionGroup {
  if (job.status === "cancelled") return "completed";
  return job.status;
}

export function JobQueue({
  jobs: jobsProp,
  defaultJobs = DEFAULT_QUEUE_JOBS,
  onJobsChange,
  onRetry,
  onApprove,
  onCancel,
  defaultExpandedId = null,
  title = "Job queue",
  description = "Live background workers ordered by operator attention priority.",
  effect = "inherit",
  className,
  ...props
}: JobQueueProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<QueueJob[]>(defaultJobs);
  const isControlled = jobsProp !== undefined;
  const jobs = isControlled ? jobsProp : uncontrolled;

  const updateJobs = React.useCallback(
    (updater: (prev: QueueJob[]) => QueueJob[]) => {
      const next = updater(jobs);
      if (!isControlled) setUncontrolled(next);
      onJobsChange?.(next);
    },
    [jobs, isControlled, onJobsChange],
  );

  const [activeTab, setActiveTab] = React.useState<AttentionGroup | "all">("all");
  const [queueFilter, setQueueFilter] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");
  const [expandedId, setExpandedId] = React.useState<string | null>(defaultExpandedId);
  const [inspectorTabByJob, setInspectorTabByJob] = React.useState<Record<string, "payload" | "error">>({});

  const queueNames = React.useMemo(() => {
    const set = new Set<string>();
    for (const j of jobs) set.add(j.queue);
    return Array.from(set).sort();
  }, [jobs]);

  const baseFiltered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (queueFilter !== "all" && job.queue !== queueFilter) return false;
      if (
        q &&
        !job.name.toLowerCase().includes(q) &&
        !job.id.toLowerCase().includes(q) &&
        !job.queue.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [jobs, queueFilter, query]);

  const groupCounts = React.useMemo(() => {
    const counts: Record<AttentionGroup | "all", number> = {
      all: baseFiltered.length,
      needs_review: 0,
      failed: 0,
      running: 0,
      queued: 0,
      completed: 0,
    };
    for (const job of baseFiltered) {
      counts[groupForJob(job)] += 1;
    }
    return counts;
  }, [baseFiltered]);

  const visibleGroups = React.useMemo(() => {
    const groupsToShow = activeTab === "all" ? ATTENTION_GROUPS : ATTENTION_GROUPS.filter((g) => g.id === activeTab);
    return groupsToShow
      .map((group) => ({
        ...group,
        items: baseFiltered.filter((job) => groupForJob(job) === group.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeTab, baseFiltered]);

  const handleRetry = (job: QueueJob) => {
    updateJobs((prev) =>
      prev.map((item) =>
        item.id === job.id
          ? {
              ...item,
              status: "running",
              attempts: item.attempts + 1,
              progress: 0.15,
              durationMs: 120,
              worker: item.worker ?? "wrk-eu-01",
            }
          : item,
      ),
    );
    onRetry?.(job);
  };

  const handleApprove = (job: QueueJob) => {
    updateJobs((prev) =>
      prev.map((item) =>
        item.id === job.id
          ? {
              ...item,
              status: "running",
              progress: 0.25,
              durationMs: 180,
              worker: "wrk-eu-03",
            }
          : item,
      ),
    );
    onApprove?.(job);
  };

  const handleCancel = (job: QueueJob) => {
    updateJobs((prev) =>
      prev.map((item) => (item.id === job.id ? { ...item, status: "cancelled", progress: undefined } : item)),
    );
    onCancel?.(job);
  };

  const toggleExpand = (job: QueueJob) => {
    setExpandedId((prev) => {
      const next = prev === job.id ? null : job.id;
      if (next && job.error && !inspectorTabByJob[job.id]) {
        setInspectorTabByJob((map) => ({ ...map, [job.id]: "error" }));
      }
      return next;
    });
  };

  const attentionCount = groupCounts.needs_review + groupCounts.failed;

  return (
    <section
      data-slot="job-queue"
      {...effectProps(effect)}
      className={cn(
        "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
            <Badge variant="outline" className="gap-1 border-info/30 bg-info/10 text-info tabular-nums">
              <Activity className="size-3" />
              {groupCounts.running} running
            </Badge>
            {attentionCount > 0 ? (
              <Badge
                variant="outline"
                className="gap-1 border-warning/40 bg-warning/15 text-warning-ink dark:text-warning tabular-nums"
              >
                <AlertTriangle className="size-3" />
                {attentionCount} need attention
              </Badge>
            ) : null}
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search jobs or IDs…"
              aria-label="Search jobs"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Select value={queueFilter} onValueChange={setQueueFilter}>
            <SelectTrigger size="sm" className="w-36 text-xs" aria-label="Filter by queue">
              <SelectValue placeholder="All queues" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All queues</SelectItem>
              {queueNames.map((q) => (
                <SelectItem key={q} value={q}>
                  {q}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Attention-priority summary tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface-sunken/50 surface-sunken px-5 py-2.5"
        role="tablist"
        aria-label="Filter jobs by attention group"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
            activeTab === "all"
              ? "border-primary/30 bg-primary text-primary-foreground"
              : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
          )}
        >
          All
          <span className="opacity-75 tabular-nums">{groupCounts.all}</span>
        </button>

        {ATTENTION_GROUPS.map((group) => {
          const active = activeTab === group.id;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(group.id)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
                active
                  ? "border-primary/30 bg-primary text-primary-foreground"
                  : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{group.label}</span>
              <span className={cn("tabular-nums", !active && groupCounts[group.id] > 0 && group.toneClass)}>
                {groupCounts[group.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Priority-grouped job list */}
      {visibleGroups.length > 0 ? (
        <div className="divide-y divide-line">
          {visibleGroups.map((group) => (
            <div key={group.id} data-slot="job-queue-group" data-group={group.id}>
              <div className="flex items-center justify-between bg-surface-sunken/35 surface-sunken px-5 py-2">
                <span className={cn("text-[11px] font-semibold tracking-wider uppercase", group.toneClass)}>
                  {group.label}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {group.items.length} {group.items.length === 1 ? "job" : "jobs"}
                </span>
              </div>

              <div className="divide-y divide-line">
                {group.items.map((job) => {
                  const expanded = expandedId === job.id;
                  const inspectorTab = inspectorTabByJob[job.id] ?? "payload";
                  const progressPct = job.progress !== undefined ? Math.round(job.progress * 100) : null;

                  return (
                    <div key={job.id} data-slot="job-queue-item" data-status={job.status}>
                      <div className="flex flex-col gap-3 px-5 py-3 transition-colors hover:bg-muted/25 lg:flex-row lg:items-center lg:justify-between">
                        {/* Left: status mark + title + metadata */}
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="mt-0.5 shrink-0">
                            <StatusMark
                              status={toStatusMark(job.status)}
                              progress={job.status === "running" ? job.progress : undefined}
                              size={18}
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpand(job)}
                                className="truncate text-left font-mono text-xs font-semibold text-foreground hover:underline"
                              >
                                {job.name}
                              </button>
                              <code className="text-[11px] text-muted-foreground">{job.id}</code>
                              <Badge variant="secondary" className="font-mono text-[10px]">
                                {job.queue}
                              </Badge>
                              {job.status === "needs_review" ? (
                                <Badge
                                  variant="outline"
                                  className="border-warning/40 bg-warning/15 text-[10px] text-warning-ink dark:text-warning"
                                >
                                  Approval gate
                                </Badge>
                              ) : null}
                              {job.status === "cancelled" ? (
                                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                                  Cancelled
                                </Badge>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
                              <span>
                                Attempts {job.attempts}/{job.maxAttempts}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" />
                                {formatDuration(job.durationMs)}
                              </span>
                              {progressPct !== null && job.status === "running" ? (
                                <span className="font-medium text-info">{progressPct}%</span>
                              ) : null}
                              {job.worker ? (
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Server className="size-3" />
                                  {job.worker}
                                </span>
                              ) : null}
                              <span>{job.createdAt}</span>
                            </div>

                            {job.reviewReason && job.status === "needs_review" ? (
                              <p className="text-xs text-warning-ink dark:text-warning">{job.reviewReason}</p>
                            ) : null}
                            {job.error && job.status === "failed" ? (
                              <p className="truncate font-mono text-[11px] text-destructive">
                                {job.error.code}: {job.error.message}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {/* Right: contextual actions + inspect toggle */}
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          {job.status === "needs_review" ? (
                            <>
                              <Button type="button" size="xs" onClick={() => handleApprove(job)}>
                                <Check className="size-3" />
                                Approve
                              </Button>
                              <Button type="button" variant="outline" size="xs" onClick={() => handleCancel(job)}>
                                <Ban className="size-3" />
                                Cancel
                              </Button>
                            </>
                          ) : null}

                          {job.status === "failed" ? (
                            <Button type="button" variant="outline" size="xs" onClick={() => handleRetry(job)}>
                              <RotateCcw className="size-3" />
                              Retry
                            </Button>
                          ) : null}

                          {job.status === "running" || job.status === "queued" ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => handleCancel(job)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Ban className="size-3" />
                              Cancel
                            </Button>
                          ) : null}

                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            aria-expanded={expanded}
                            onClick={() => toggleExpand(job)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Inspect
                            <ChevronDown
                              className={cn("size-3.5 transition-transform duration-fast", expanded && "rotate-180")}
                            />
                          </Button>
                        </div>
                      </div>

                      {/* Expandable detail drawer with JsonInspector */}
                      <AnimatePresence initial={false}>
                        {expanded ? (
                          <motion.div
                            key={`${job.id}-drawer`}
                            data-slot="job-queue-drawer"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={m.transition.base}
                            className="overflow-hidden border-t border-line bg-surface-sunken/50 surface-sunken"
                          >
                            <div className="space-y-3 px-5 py-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex items-center gap-1 rounded-(--button-radius) border border-line bg-surface-raised surface-raised p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setInspectorTabByJob((prev) => ({ ...prev, [job.id]: "payload" }))}
                                    className={cn(
                                      "rounded-[calc(var(--button-radius)-2px)] px-2.5 py-1 text-xs font-medium transition-colors",
                                      inspectorTab === "payload"
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground hover:text-foreground",
                                    )}
                                  >
                                    Payload
                                  </button>
                                  {job.error ? (
                                    <button
                                      type="button"
                                      onClick={() => setInspectorTabByJob((prev) => ({ ...prev, [job.id]: "error" }))}
                                      className={cn(
                                        "rounded-[calc(var(--button-radius)-2px)] px-2.5 py-1 text-xs font-medium transition-colors",
                                        inspectorTab === "error"
                                          ? "bg-destructive-fill text-destructive-foreground"
                                          : "text-destructive hover:bg-destructive/10",
                                      )}
                                    >
                                      Error trace
                                    </button>
                                  ) : null}
                                </div>

                                <span className="font-mono text-[11px] text-muted-foreground">
                                  queue={job.queue} · id={job.id}
                                </span>
                              </div>

                              <JsonInspector
                                data={inspectorTab === "error" && job.error ? job.error : job.payload}
                                rootName={inspectorTab === "error" ? "error" : "payload"}
                                defaultExpandDepth={2}
                                maxHeight={260}
                              />
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-5 py-12 text-center text-xs text-muted-foreground">
          {jobs.length === 0
            ? "Queue is idle — no jobs in this worker pool."
            : "No jobs match your current queue or search filter."}
        </div>
      )}
    </section>
  );
}
