import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { Skeleton, SkeletonText } from "@/registry/base/ui/skeleton";

export const layout = "center";

const TEXT =
  "The new checkout keeps the cart in the address bar, so a customer can come back to it from another device and find the same three steps.";

export default function SkeletonDemo() {
  const [loading, setLoading] = React.useState(true);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <article
        aria-busy={loading}
        className="w-full space-y-4 rounded-(--card-radius) border bg-card p-5 surface-card shadow-(--card-shadow)"
      >
        <div className="flex items-center gap-3">
          <Skeleton loading={loading} className="rounded-full">
            <Avatar size="lg">
              <AvatarFallback>GH</AvatarFallback>
            </Avatar>
          </Skeleton>
          <div className="min-w-0 flex-1 text-sm">
            {loading ? <SkeletonText lines={1} className="w-28" /> : <p className="font-medium">Grace Hopper</p>}
            {loading ? (
              <SkeletonText lines={1} className="w-20 text-xs" />
            ) : (
              <p className="text-xs text-muted-foreground">2 hours ago</p>
            )}
          </div>
        </div>
        <div className="text-sm">{loading ? <SkeletonText lines={4} lastWidth="45%" /> : <p>{TEXT}</p>}</div>
        <div className="flex gap-2">
          <Skeleton loading={loading}>
            <Button size="sm">Approve</Button>
          </Skeleton>
          <Skeleton loading={loading}>
            <Button size="sm" variant="outline">
              Comment
            </Button>
          </Skeleton>
        </div>
      </article>
      <Button variant="ghost" size="sm" onClick={() => setLoading((on) => !on)}>
        {loading ? "Show the content" : "Show the skeleton"}
      </Button>
    </div>
  );
}

export const variants = {
  "Avatar and text": () => (
    <div className="flex w-72 items-center gap-3">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <SkeletonText lines={2} className="text-sm" />
    </div>
  ),
  "Table rows": () => (
    <div className="w-full max-w-md divide-y rounded-(--card-radius) border">
      {[72, 54, 63, 48].map((width) => (
        <div key={width} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-8 shrink-0" />
          <div className="flex-1">
            <Skeleton className="h-3.5" style={{ width: `${width}%` }} />
          </div>
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "loading",
    type: "boolean",
    default: "true",
    description: "Around content: true covers it with a placeholder of the same size, false shows it.",
  },
  { name: "className", type: "string", description: "Size and shape, when there is no content to measure." },
  { name: "lines", type: "number", default: "3", description: "On SkeletonText: one bar per line of text." },
  { name: "lastWidth", type: "string", default: '"60%"', description: "On SkeletonText: width of the last line." },
];
