import { Button } from "@/registry/base/ui/button";
import { Spinner } from "@/registry/base/ui/spinner";

export default function SpinnerDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-6">
        <Spinner />
        <Spinner className="size-6" />
        <Spinner className="size-8" />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button disabled>
          <Spinner /> Saving changes
        </Button>
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Spinner /> Syncing 3 of 12 files…
        </p>
      </div>
    </div>
  );
}
