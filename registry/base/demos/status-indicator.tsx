import { STATUSES, StatusIndicator } from "@/registry/base/ui/status-indicator";

export default function StatusIndicatorDemo() {
  return (
    <div className="flex flex-wrap items-center gap-5">
      {STATUSES.map((status) => (
        <StatusIndicator key={status} status={status} label="always" />
      ))}
    </div>
  );
}

export const variants = {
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
