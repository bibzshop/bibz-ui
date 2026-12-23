import { Badge } from "@/registry/base/ui/badge";
import { BadgeCheck, GitBranch, Lock, Zap } from "@/registry/core/lib/icons";

export default function BadgeDemo() {
  return (
    <div className="flex max-w-md flex-wrap items-center justify-center gap-2">
      <Badge size="lg">New</Badge>
      <Badge size="lg" variant="secondary">
        Draft
      </Badge>
      <Badge size="lg" variant="soft">
        <Zap /> Pro
      </Badge>
      <Badge size="lg" variant="outline">
        <GitBranch /> main
      </Badge>
      <Badge size="lg" variant="success" dot>
        Live
      </Badge>
      <Badge size="lg" variant="warning" dot>
        Building
      </Badge>
      <Badge size="lg" variant="info" dot>
        In review
      </Badge>
      <Badge size="lg" variant="danger" dot>
        Failing
      </Badge>
      <Badge size="lg" variant="destructive">
        Overdue
      </Badge>
    </div>
  );
}

export const variants = {
  "In a line of text": () => (
    <div className="flex w-full max-w-sm flex-col divide-y divide-line text-sm">
      {[
        { name: "checkout-api", badge: <Badge variant="success">Healthy</Badge> },
        { name: "invoice-worker", badge: <Badge variant="warning">Degraded</Badge> },
        { name: "legacy-sync", badge: <Badge variant="danger">Down</Badge> },
      ].map(({ name, badge }) => (
        <p key={name} className="flex items-center justify-between py-2.5">
          <span className="font-medium">{name}</span>
          {badge}
        </p>
      ))}
    </div>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge size="sm" variant="secondary">
        <Lock /> Private
      </Badge>
      <Badge size="md" variant="secondary">
        <Lock /> Private
      </Badge>
      <Badge size="lg" variant="secondary">
        <Lock /> Private
      </Badge>
    </div>
  ),
  "As a link": () => (
    <Badge asChild variant="outline" size="lg">
      <a href="#release">
        <BadgeCheck /> v3.0 is out
      </a>
    </Badge>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "secondary" | "soft" | "outline" | "success" | "warning" | "info" | "danger" | "destructive" | "ghost" | "link"',
    default: '"default"',
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"' },
  { name: "dot", type: "boolean", default: "false", description: "Status dot before the label." },
  { name: "asChild", type: "boolean", default: "false" },
];
