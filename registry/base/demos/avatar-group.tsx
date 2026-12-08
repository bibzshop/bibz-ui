import { AvatarGroupItem, AvatarGroupOverflow, AvatarStack } from "@/registry/base/ui/avatar-group";
import { AvatarGroup } from "@/registry/base/ui/avatar";
import { TooltipProvider } from "@/registry/base/ui/tooltip";

const TEAM = [
  { name: "Ada Lovelace", src: "https://github.com/shadcn.png" },
  { name: "Grace Hopper" },
  { name: "Alan Turing" },
  { name: "Katherine Johnson" },
  { name: "Linus Torvalds" },
  { name: "Margaret Hamilton" },
  { name: "Dennis Ritchie" },
  { name: "Barbara Liskov" },
];

export default function AvatarGroupDemo() {
  return <AvatarStack people={TEAM} max={4} />;
}

export const variants = {
  Sizes: () => (
    <div className="flex flex-col items-start gap-4">
      <AvatarStack people={TEAM} size="sm" max={5} />
      <AvatarStack people={TEAM} max={4} />
      <AvatarStack people={TEAM} size="lg" max={3} />
    </div>
  ),
  "Without tooltips": () => <AvatarStack people={TEAM.slice(0, 3)} tooltip={false} />,
  Composed: () => (
    <TooltipProvider>
      <AvatarGroup size="lg">
        <AvatarGroupItem name="Ada Lovelace" src="https://github.com/shadcn.png" />
        <AvatarGroupItem name="Grace Hopper" fallback="GH" />
        <AvatarGroupOverflow count={12} names={["Alan Turing", "and 11 others"]} />
      </AvatarGroup>
    </TooltipProvider>
  ),
};

export const props = [
  { name: "people", type: "{ id?, name, src?, fallback? }[]", description: "Who to show, in order." },
  { name: "max", type: "number", default: "4", description: "Avatars shown before the +N." },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Given to every avatar." },
  { name: "tooltip", type: "boolean", default: "true", description: "Names on hover and focus." },
];
