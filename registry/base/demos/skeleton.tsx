import { Skeleton } from "@/registry/base/ui/skeleton";

export const layout = "center";

function ProfileRow() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3.5 w-3/5" />
      </div>
    </div>
  );
}

export default function SkeletonDemo() {
  return (
    <div className="w-full max-w-md space-y-5 rounded-(--card-radius) border bg-card p-5 surface-card">
      <ProfileRow />
      <Skeleton className="aspect-video w-full rounded-lg" />
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
      </div>
    </div>
  );
}

export const variants = {
  "Avatar and text": () => (
    <div className="w-full max-w-sm">
      <ProfileRow />
    </div>
  ),
  "Table rows": () => (
    <div className="w-full max-w-md divide-y rounded-(--card-radius) border">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-8 shrink-0 rounded-md" />
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  ),
};

export const props = [
  { name: "className", type: "string", default: "-", description: "Size and shape of the placeholder." },
];
