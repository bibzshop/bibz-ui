import { Loader, RunningDot } from "@/registry/ai/ui/loader";

export default function LoaderDemo() {
  return (
    <div className="flex flex-col items-start gap-4 text-muted-foreground text-sm">
      <span className="flex items-center gap-2">
        <Loader /> Claude is typing
      </span>
      <span className="flex items-center gap-2">
        <RunningDot /> Weekly report · still answering
      </span>
    </div>
  );
}
