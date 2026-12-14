import { STATUSES, StatusIndicator } from "@/registry/base/ui/status-indicator";

const jobs = [
  { name: "build-web", detail: "Compiling 214 modules", status: "working", progress: 0.62 },
  { name: "unit-tests", detail: "Queued behind build-web", status: "waiting", progress: 0.1 },
  { name: "lint", detail: "2 errors in checkout.tsx", status: "error", progress: 0 },
  { name: "deploy-preview", detail: "Live in 41 s", status: "done", progress: 1 },
  { name: "nightly-backup", detail: "Next run at 02:00", status: "idle", progress: 0 },
] as const;

export default function StatusIndicatorDemo() {
  return (
    <ul className="w-full max-w-sm divide-y divide-border rounded-(--card-radius) border border-line bg-surface-raised surface-raised">
      {jobs.map((job) => (
        <li key={job.name} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{job.name}</p>
            <p className="truncate text-xs text-muted-foreground">{job.detail}</p>
          </div>
          <StatusIndicator
            status={job.status}
            progress={job.status === "working" || job.status === "waiting" ? job.progress : undefined}
            label="always"
          />
        </li>
      ))}
    </ul>
  );
}

export const variants = {
  "All states": () => (
    <div className="flex flex-wrap items-center gap-5">
      {STATUSES.map((status) => (
        <StatusIndicator key={status} status={status} label="always" />
      ))}
    </div>
  ),
  Dots: () => (
    <div className="flex flex-wrap items-center gap-5">
      {STATUSES.map((status) => (
        <StatusIndicator key={status} status={status} shape="dot" label="always" />
      ))}
    </div>
  ),
  Progress: () => (
    <div className="flex items-center gap-5">
      <StatusIndicator status="working" progress={0.4} label="always" />
      <StatusIndicator status="working" progress={0.8} label="always" />
    </div>
  ),
  Words: () => (
    <div className="flex items-center gap-5">
      {STATUSES.map((status) => (
        <StatusIndicator key={status} status={status} shape="word" />
      ))}
    </div>
  ),
};

export const props = [
  { name: "status", type: '"working" | "waiting" | "error" | "done" | "idle"' },
  { name: "progress", type: "number", description: "0 to 1: fills the ring." },
  { name: "shape", type: '"ring" | "dot" | "word"', default: '"ring"' },
  {
    name: "label",
    type: '"auto" | "always" | "never"',
    default: '"auto"',
    description: "auto: shown when the parent @container is wide enough.",
  },
  { name: "labels", type: "Partial<Record<Status, string>>", description: "The words, English by default." },
];
