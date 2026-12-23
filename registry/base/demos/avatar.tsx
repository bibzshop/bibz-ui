import type * as React from "react";

import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@/registry/base/ui/avatar";

const TEAM = [
  { name: "Camille Durand", initials: "CD", src: PEOPLE.camille },
  { name: "Idris Bah", initials: "IB", src: PEOPLE.idris },
  { name: "Yuna Park", initials: "YP", src: PEOPLE.yuna },
  { name: "Marcus Holt", initials: "MH", src: PEOPLE.marcus },
] as const;

const Person = ({ at, ...props }: { at: number } & React.ComponentProps<typeof Avatar>) => {
  const person = TEAM[at % TEAM.length] ?? TEAM[0];
  return (
    <Avatar {...props}>
      <AvatarImage src={person.src} alt={person.name} />
      <AvatarFallback>{person.initials}</AvatarFallback>
    </Avatar>
  );
};

export default function AvatarDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <Person at={0} size="xl" status="online" />
      <Person at={1} size="xl" status="away" />
      <Person at={2} size="xl" ring />
      <Avatar size="xl" status="busy">
        <AvatarFallback>MH</AvatarFallback>
      </Avatar>
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-center gap-4">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Person key={size} at={3} size={size} status="online" />
      ))}
    </div>
  ),
  Status: () => (
    <div className="flex items-center gap-6">
      {(["online", "away", "busy", "offline"] as const).map((status, i) => (
        <div key={status} className="flex flex-col items-center gap-2">
          <Person at={i} size="lg" status={status} />
          <span className="text-xs text-muted-foreground capitalize">{status}</span>
        </div>
      ))}
    </div>
  ),
  Group: () => (
    <AvatarGroup size="lg">
      {TEAM.map((person, i) => (
        <Person key={person.name} at={i} />
      ))}
      <AvatarGroupCount>+3</AvatarGroupCount>
    </AvatarGroup>
  ),
};

export const props = [
  { name: "size", type: '"xs" | "sm" | "md" | "default" | "lg" | "xl"', default: '"default"' },
  {
    name: "status",
    type: '"online" | "away" | "busy" | "offline"',
    description: "Presence dot, ringed in the background colour.",
  },
  { name: "ring", type: "boolean", default: "false", description: "Accent ring with an offset." },
];
