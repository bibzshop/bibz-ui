import { DEFAULT_QUEUE_JOBS, JobQueue } from "@/registry/blocks/ui/job-queue";

export const layout = "padded";

export default function JobQueueDemo() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <JobQueue />
    </div>
  );
}

export const variants = {
  "Error open": () => (
    <div className="mx-auto w-full max-w-3xl">
      <JobQueue defaultExpandedId="job_94e8a" />
    </div>
  ),
  "All good": () => (
    <div className="mx-auto w-full max-w-3xl">
      <JobQueue
        defaultJobs={DEFAULT_QUEUE_JOBS.filter(
          (j) => j.status === "running" || j.status === "queued" || j.status === "completed",
        )}
      />
    </div>
  ),
  Empty: () => (
    <div className="mx-auto w-full max-w-3xl">
      <JobQueue defaultJobs={[]} />
    </div>
  ),
  Loading: () => (
    <div className="mx-auto w-full max-w-3xl">
      <JobQueue loading />
    </div>
  ),
};

export const props = [
  {
    name: "jobs / defaultJobs",
    type: "QueueJob[]",
    default: "DEFAULT_QUEUE_JOBS",
    description: "Controlled or initial list of background worker jobs.",
  },
  {
    name: "onJobsChange",
    type: "(jobs: QueueJob[]) => void",
    description: "Called whenever a job is retried, approved, or cancelled.",
  },
  {
    name: "onRetry / onApprove / onCancel",
    type: "(job: QueueJob) => void",
    description: "Action callbacks triggered for individual jobs.",
  },
  {
    name: "defaultExpandedId",
    type: "string | null",
    default: "null",
    description: "The job whose details are open at first.",
  },
  { name: "loading", type: "boolean", description: "Skeleton rows instead of the list." },
  {
    name: "error / onRetryLoad",
    type: "ReactNode / () => void",
    description: "Said instead of the list, with “Try again”.",
  },
];
