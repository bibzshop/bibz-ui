import { Progress } from "@/registry/base/ui/progress";

export default function ProgressDemo() {
  return (
    <div className="w-72 max-w-full space-y-2 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <span id="upload-label" className="truncate font-medium">
          Uploading brand-film.mp4
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">66%</span>
      </div>
      <Progress value={66} aria-labelledby="upload-label" />
      <p className="text-xs text-muted-foreground tabular-nums">158 of 240 MB, 12 seconds left</p>
    </div>
  );
}

export const variants = {
  Tones: () => (
    <div className="flex w-72 max-w-full flex-col gap-4">
      <Progress value={42} tone="info" showValue aria-label="Indexing" />
      <Progress value={100} tone="success" showValue aria-label="Backup" />
      <Progress value={71} tone="warning" showValue aria-label="Quota" />
      <Progress value={18} tone="destructive" showValue aria-label="Recovery" />
    </div>
  ),
  Sizes: () => (
    <div className="flex w-72 max-w-full flex-col gap-4">
      <Progress value={30} size="sm" aria-label="Small" />
      <Progress value={50} size="md" aria-label="Medium" />
      <Progress value={70} size="lg" aria-label="Large" />
    </div>
  ),
  Indeterminate: () => <Progress indeterminate className="w-72 max-w-full" aria-label="Connecting" />,
};

export const props = [
  { name: "value", type: "number", description: "From 0 to `max`." },
  { name: "max", type: "number", default: "100" },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"' },
  { name: "tone", type: '"default" | "success" | "warning" | "destructive" | "info"', default: '"default"' },
  { name: "indeterminate", type: "boolean", default: "false", description: "When the end is unknown." },
  { name: "showValue", type: "boolean", default: "false", description: "The percentage beside the bar." },
];
