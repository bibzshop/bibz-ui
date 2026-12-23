import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { AvatarGroup } from "@/registry/base/ui/avatar";
import { AvatarGroupItem, AvatarGroupOverflow, AvatarStack } from "@/registry/base/ui/avatar-group";
import { TooltipProvider } from "@/registry/base/ui/tooltip";

const TEAM = [
  { name: "Camille Durand", src: PEOPLE.camille },
  { name: "Idris Bah", src: PEOPLE.idris },
  { name: "Yuna Park", src: PEOPLE.yuna },
  { name: "Marcus Holt", src: PEOPLE.marcus },
  { name: "Inès Moreau", src: PEOPLE.ines },
  { name: "Lena Fischer" },
  { name: "Sam Okafor" },
  { name: "Hugo Bernard" },
];

export default function AvatarGroupDemo() {
  return <AvatarStack people={TEAM} size="lg" max={4} />;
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
        <AvatarGroupItem name="Yuna Park" src={PEOPLE.yuna} />
        <AvatarGroupItem name="Lena Fischer" fallback="LF" />
        <AvatarGroupOverflow count={12} names={["Sam Okafor", "and 11 others"]} />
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
