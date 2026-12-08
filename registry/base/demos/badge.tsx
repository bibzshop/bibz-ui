import { Badge } from "@/registry/base/ui/badge";
import { BadgeCheck } from "@/registry/core/lib/icons";

export default function BadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>Badge</Badge>
      <Badge variant="secondary">
        <BadgeCheck /> Verified
      </Badge>
      <Badge variant="outline">Outline</Badge>
    </div>
  );
}

export const variants = {
  Variants: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="ghost">Ghost</Badge>
    </div>
  ),
};

export const props = [
  { name: "variant", type: '"default" | "secondary" | "destructive" | "outline" | "ghost"', default: '"default"' },
  { name: "asChild", type: "boolean", default: "false" },
];
