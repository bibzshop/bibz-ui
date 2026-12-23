"use client";

/**
 * JobQueue — background jobs, the ones that need a person first: each row says what runs, what went
 * wrong and the one thing to do about it, and opens on the facts, the error and the payload.
 *
 * Props: `jobs` / `defaultJobs` / `onJobsChange` (`QueueJob[]`), `onRetry`, `onApprove`, `onCancel`,
 * `defaultExpandedId`, `loading`, `error`, `onRetryLoad`, `title`, `description`.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import {
  Panel,
  PanelEmpty,
  PanelFact,
  PanelFacts,
  PanelList,
  PanelRow,
  PanelState,
  PanelToolbar,
} from "@/registry/blocks/ui/panel";
import { CircleAlert, ListChecks, SearchX } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";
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
  /** Skeleton rows instead of the list. */
  loading?: boolean;
  /** Said instead of the list, with a way to try again. */
  error?: React.ReactNode;
  onRetryLoad?: () => void;
  description?: string;
}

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
    reviewReason: "$14,820 is over the $5,000 limit for automatic refunds",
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
      message: "The partner did not answer within 4 seconds",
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
  if (ms === undefined || ms <= 0) return "Not started";
  if (ms < 1000) return `${ms} ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)} s`;
  const min = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${min}m ${rem}s`;
}

/** Who must act first: a person, then the workers, then nobody. */
const RANK: Record<JobStatus, number> = {
  needs_review: 0,
  failed: 1,
  running: 2,
  queued: 3,
  completed: 4,
  cancelled: 5,
};

type View = "all" | "attention" | "running" | "done";
const VIEWS: Record<View, readonly JobStatus[]> = {
  all: Object.keys(RANK) as JobStatus[],
  attention: ["needs_review", "failed"],
  running: ["running", "queued"],
  done: ["completed", "cancelled"],
};

/** The one line under the name. */
function summary(job: QueueJob): React.ReactNode {
  if (job.status === "needs_review")
    return <span className="text-warning">{job.reviewReason ?? "Waits for a decision"}</span>;
  if (job.status === "failed")
    return <span className="text-destructive">{job.error?.message ?? "Stopped on an error"}</span>;
  if (job.status === "queued") return `Waiting in ${job.queue}`;
  if (job.status === "cancelled") return "Cancelled";
  return job.worker ? `${job.queue}, on ${job.worker}` : job.queue;
}

export function JobQueue({
  jobs: jobsProp,
  defaultJobs = DEFAULT_QUEUE_JOBS,
  onJobsChange,
  onRetry,
  onApprove,
  onCancel,
  defaultExpandedId = null,
  title = "Jobs",
  description,
  loading,
  error,
  onRetryLoad,
  effect = "inherit",
  ...props
}: JobQueueProps) {
  const [uncontrolled, setUncontrolled] = React.useState<QueueJob[]>(defaultJobs);
  const jobs = jobsProp ?? uncontrolled;
  const patch = (job: QueueJob, change: Partial<QueueJob>) => {
    const next = jobs.map((other) => (other.id === job.id ? { ...other, ...change } : other));
    if (jobsProp === undefined) setUncontrolled(next);
    onJobsChange?.(next);
  };
  const [view, setView] = React.useState<View>("all");
  const [queue, setQueue] = React.useState("all");
  const [query, setQuery] = React.useState("");

  const queues = [...new Set(jobs.map((job) => job.queue))].sort();
  const waiting = jobs.filter((job) => job.status === "needs_review" || job.status === "failed").length;
  const needle = query.trim().toLowerCase();
  const shown = jobs
    .filter(
      (job) =>
        VIEWS[view].includes(job.status) &&
        (queue === "all" || job.queue === queue) &&
        (!needle || job.name.toLowerCase().includes(needle) || job.id.toLowerCase().includes(needle)),
    )
    .sort((a, b) => RANK[a.status] - RANK[b.status]);

  const retry = (job: QueueJob) => {
    patch(job, {
      status: "running",
      attempts: job.attempts + 1,
      // Asked for by hand, one more than the workers allow themselves.
      maxAttempts: Math.max(job.maxAttempts, job.attempts + 1),
      progress: 0,
      durationMs: 0,
    });
    onRetry?.(job);
  };
  const approve = (job: QueueJob) => {
    patch(job, { status: "running", progress: 0 });
    onApprove?.(job);
  };
  const cancel = (job: QueueJob) => {
    patch(job, { status: "cancelled" });
    onCancel?.(job);
  };

  return (
    <Panel
      data-slot="job-queue"
      title={title}
      meta={loading || error || jobs.length === 0 ? undefined : waiting > 0 ? `${waiting} need you` : "All good"}
      description={description}
      effect={effect}
      {...props}
    >
      <PanelState loading={loading} error={error} onRetry={onRetryLoad} rows={6}>
        {jobs.length === 0 ? (
          <PanelEmpty
            icon={<ListChecks />}
            title="Nothing to run"
            description="Jobs show here as soon as they are queued."
          />
        ) : (
          <>
            <PanelToolbar>
              <SegmentedControl
                label="Show"
                options={[
                  { value: "all", label: "All" },
                  { value: "attention", label: "Needs you", indicator: waiting > 0 },
                  { value: "running", label: "Running" },
                  { value: "done", label: "Done" },
                ]}
                value={view}
                onValueChange={setView}
              />
              <div className="flex gap-2">
                <SearchInput
                  size="sm"
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Name or ID"
                  aria-label="Search jobs"
                  className="min-w-0 flex-1 @lg/panel:w-44"
                />
                <Select value={queue} onValueChange={setQueue}>
                  <SelectTrigger size="sm" aria-label="Queue" className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="all">All queues</SelectItem>
                    {queues.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </PanelToolbar>
            {shown.length === 0 ? (
              <PanelEmpty
                icon={<SearchX />}
                title="No job matches"
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setView("all");
                      setQueue("all");
                      setQuery("");
                    }}
                  >
                    Show all jobs
                  </Button>
                }
              />
            ) : (
              <PanelList>
                {shown.map((job) => (
                  <PanelRow
                    key={job.id}
                    data-slot="job-queue-row"
                    layout="position"
                    defaultOpen={job.id === defaultExpandedId}
                    quiet={job.status === "completed" || job.status === "cancelled"}
                    leading={
                      job.status === "needs_review" ? (
                        <CircleAlert
                          role="img"
                          aria-label="Needs a decision"
                          className="size-[18px] shrink-0 text-warning"
                        />
                      ) : (
                        <StatusMark
                          status={toStatusMark(job.status)}
                          {...(job.status === "running" && job.progress !== undefined
                            ? { progress: job.progress }
                            : {})}
                          className="shrink-0"
                        />
                      )
                    }
                    title={<span className="font-mono text-[13px]">{job.name}</span>}
                    description={summary(job)}
                    aside={
                      job.status === "running" && job.progress !== undefined
                        ? `${Math.round(job.progress * 100)}%`
                        : job.createdAt
                    }
                    actions={
                      job.status === "needs_review" ? (
                        <Button type="button" size="sm" className="@lg/panel:min-w-20" onClick={() => approve(job)}>
                          Approve
                        </Button>
                      ) : job.status === "failed" && job.error?.retryable !== false ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="@lg/panel:min-w-20"
                          onClick={() => retry(job)}
                        >
                          Retry
                        </Button>
                      ) : null
                    }
                  >
                    <div className="space-y-4">
                      <PanelFacts>
                        <PanelFact label="ID">
                          <span className="font-mono text-xs">{job.id}</span>
                        </PanelFact>
                        <PanelFact label="Queue">{job.queue}</PanelFact>
                        <PanelFact label="Attempt">
                          {job.attempts} of {job.maxAttempts}
                        </PanelFact>
                        <PanelFact label="Time spent">{formatDuration(job.durationMs)}</PanelFact>
                        {job.status === "running" || job.status === "queued" || job.status === "needs_review" ? (
                          <div className="col-span-2 self-end @2xl/panel:ms-auto">
                            <Button type="button" size="sm" variant="outline" onClick={() => cancel(job)}>
                              {job.status === "needs_review" ? "Refuse" : "Cancel job"}
                            </Button>
                          </div>
                        ) : null}
                      </PanelFacts>
                      {job.status === "failed" && job.error?.stack ? (
                        <pre className="max-h-40 overflow-auto rounded-(--field-radius) bg-destructive/8 p-3 font-mono text-xs leading-5 whitespace-pre-wrap">
                          {job.error.stack.join("\n")}
                        </pre>
                      ) : null}
                      <JsonInspector data={job.payload} rootName="payload" defaultExpandDepth={1} maxHeight={240} />
                    </div>
                  </PanelRow>
                ))}
              </PanelList>
            )}
          </>
        )}
      </PanelState>
    </Panel>
  );
}
