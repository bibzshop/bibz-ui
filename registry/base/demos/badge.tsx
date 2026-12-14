import { Badge } from "@/registry/base/ui/badge";
import { BadgeCheck, Zap } from "@/registry/core/lib/icons";

const VARIANTS = [
  "default",
  "secondary",
  "soft",
  "outline",
  "success",
  "warning",
  "info",
  "destructive",
  "ghost",
] as const;

export default function BadgeDemo() {
  return (
    <div className="flex max-w-md flex-wrap items-center justify-center gap-2">
      {VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant} size="lg" className="capitalize">
          {variant}
        </Badge>
      ))}
    </div>
  );
}

export const variants = {
  "With icon and dot": () => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="secondary">
        <BadgeCheck /> Verified
      </Badge>
      <Badge variant="soft">
        <Zap /> Pro
      </Badge>
      <Badge variant="success" dot>
        Deployed
      </Badge>
      <Badge variant="warning" dot>
        Building
      </Badge>
      <Badge variant="destructive" dot>
        Failed
      </Badge>
    </div>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge size="sm">v2.4</Badge>
      <Badge size="md">v2.4</Badge>
      <Badge size="lg">v2.4</Badge>
    </div>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "secondary" | "soft" | "outline" | "success" | "warning" | "info" | "destructive" | "ghost" | "link"',
    default: '"default"',
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"' },
  { name: "dot", type: "boolean", default: "false", description: "Status dot before the label." },
  { name: "asChild", type: "boolean", default: "false" },
];
