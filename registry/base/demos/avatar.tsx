import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@/registry/base/ui/avatar";

const portrait = (from: string, to: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="rgba(255,255,255,.85)"/><path d="M10 64c2-14 12-21 22-21s20 7 22 21z" fill="rgba(255,255,255,.85)"/></svg>`,
  )}`;

const PEOPLE = [
  { name: "Ada Lovelace", initials: "AL", src: portrait("#6366f1", "#ec4899") },
  { name: "Grace Hopper", initials: "GH", src: portrait("#0ea5e9", "#22c55e") },
  { name: "Alan Turing", initials: "AT" },
] as const;

export default function AvatarDemo() {
  return (
    <div className="flex items-center gap-5">
      <Avatar size="xl" status="online">
        <AvatarImage src={PEOPLE[0].src} alt={PEOPLE[0].name} />
        <AvatarFallback>{PEOPLE[0].initials}</AvatarFallback>
      </Avatar>
      <Avatar size="xl" status="away">
        <AvatarImage src={PEOPLE[1].src} alt={PEOPLE[1].name} />
        <AvatarFallback>{PEOPLE[1].initials}</AvatarFallback>
      </Avatar>
      <Avatar size="xl" status="busy">
        <AvatarFallback>{PEOPLE[2].initials}</AvatarFallback>
      </Avatar>
      <Avatar size="xl" ring>
        <AvatarFallback>KJ</AvatarFallback>
      </Avatar>
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-center gap-4">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Avatar key={size} size={size} status="online">
          <AvatarImage src={PEOPLE[0].src} alt={PEOPLE[0].name} />
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      ))}
    </div>
  ),
  Status: () => (
    <div className="flex items-center gap-4">
      {(["online", "away", "busy", "offline"] as const).map((status) => (
        <Avatar key={status} size="lg" status={status}>
          <AvatarFallback>{status.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
      ))}
    </div>
  ),
  Group: () => (
    <AvatarGroup>
      {PEOPLE.map((person) => (
        <Avatar key={person.name}>
          {"src" in person ? <AvatarImage src={person.src} alt={person.name} /> : null}
          <AvatarFallback>{person.initials}</AvatarFallback>
        </Avatar>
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
