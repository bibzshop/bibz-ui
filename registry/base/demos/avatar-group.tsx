import { AvatarGroup } from "@/registry/base/ui/avatar";
import { AvatarGroupItem, AvatarGroupOverflow, AvatarStack } from "@/registry/base/ui/avatar-group";
import { TooltipProvider } from "@/registry/base/ui/tooltip";

const portrait = (from: string, to: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="rgba(255,255,255,.85)"/><path d="M10 64c2-14 12-21 22-21s20 7 22 21z" fill="rgba(255,255,255,.85)"/></svg>`,
  )}`;

const TEAM = [
  { name: "Ada Lovelace", src: portrait("#6366f1", "#ec4899") },
  { name: "Grace Hopper", src: portrait("#0ea5e9", "#22c55e") },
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
        <AvatarGroupItem name="Ada Lovelace" src={portrait("#6366f1", "#ec4899")} />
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
