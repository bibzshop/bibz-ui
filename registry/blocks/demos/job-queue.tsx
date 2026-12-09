import { DEFAULT_QUEUE_JOBS, JobQueue } from "@/registry/blocks/ui/job-queue";

export const layout = "padded";

export default function JobQueueDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <JobQueue />
    </div>
  );
}

export const variants = {
  "Expanded error trace": () => (
    <div className="mx-auto w-full max-w-5xl">
      <JobQueue defaultExpandedId="job_94e8a" />
    </div>
  ),
  "Healthy running pool": () => (
    <div className="mx-auto w-full max-w-5xl">
      <JobQueue
        defaultJobs={DEFAULT_QUEUE_JOBS.filter(
          (j) => j.status === "running" || j.status === "queued" || j.status === "completed",
        )}
      />
    </div>
  ),
  "Idle queue": () => (
    <div className="mx-auto w-full max-w-5xl">
      <JobQueue defaultJobs={[]} />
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
    description: "Optional job ID whose JsonInspector drawer opens by default.",
  },
];
