import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { RelativeTime } from "@/registry/base/ui/relative-time";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const EVENTS = [
  { who: "Inès Moreau", what: "commented on Pricing page", ago: 20_000 },
  { who: "Hugo Bernard", what: "approved the release", ago: 12 * MINUTE },
  { who: "Lena Fischer", what: "uploaded 4 files", ago: 3 * HOUR },
  { who: "Sam Okafor", what: "joined the workspace", ago: 26 * HOUR },
  { who: "Yuki Tanaka", what: "created this project", ago: 45 * DAY },
];

export default function RelativeTimeDemo() {
  const [now] = React.useState(() => Date.now());
  return (
    <ul className="flex w-full max-w-md flex-col gap-4 text-left">
      {EVENTS.map((event) => (
        <li key={event.who} className="flex items-center gap-3 text-sm">
          <Avatar size="sm">
            <AvatarFallback>{event.who.slice(0, 1)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{event.who}</span> <span className="text-muted-foreground">{event.what}</span>
          </span>
          <RelativeTime date={now - event.ago} locale="en-US" className="text-xs text-muted-foreground" />
        </li>
      ))}
    </ul>
  );
}

function FormatsVariant() {
  const [now] = React.useState(() => Date.now());
  return (
    <dl className="grid grid-cols-[auto_auto] gap-x-8 gap-y-2 text-left text-sm">
      {(["long", "short", "narrow"] as const).map((format) => (
        <React.Fragment key={format}>
          <dt className="text-muted-foreground">{format}</dt>
          <dd>
            <RelativeTime date={now - 42 * MINUTE} format={format} locale="en-US" />
          </dd>
        </React.Fragment>
      ))}
      <dt className="text-muted-foreground">in the future</dt>
      <dd>
        <RelativeTime date={now + 3 * DAY + HOUR} locale="en-US" />
      </dd>
      <dt className="text-muted-foreground">maxDays = 7</dt>
      <dd>
        <RelativeTime date={now - 30 * DAY} maxDays={7} locale="en-US" />
      </dd>
    </dl>
  );
}

export const variants = { "Formats, future and old dates": FormatsVariant };

export const props = [
  { name: "date", type: "Date | string | number", description: "A Date, an ISO string or a timestamp." },
  { name: "locale", type: "string", default: "the browser's", description: "A BCP 47 tag: `en-US`, `fr-FR`…" },
  {
    name: "format",
    type: '"long" | "short" | "narrow"',
    default: '"long"',
    description: "“5 minutes ago”, “5 min. ago”, “5m ago”.",
  },
  { name: "maxDays", type: "number", description: "Further away than this, the plain date is written." },
  {
    name: "tooltip",
    type: "boolean | ReactNode",
    default: "true",
    description: "The exact date and time on hover; `false` for none, or your own content.",
  },
  {
    name: "formatRelativeTime(date, { locale, format, maxDays, now })",
    type: "string",
    description: "The same words, outside React.",
  },
];
