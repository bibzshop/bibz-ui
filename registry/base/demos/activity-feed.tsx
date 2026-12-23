import { PEOPLE } from "@/registry/base/demos/shared/photos";
import {
  type ActivityEvent,
  ActivityFeed,
  ActivityFeedBody,
  ActivityFeedContent,
  ActivityFeedHeader,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedTime,
  ActivityFeedTitle,
} from "@/registry/base/ui/activity-feed";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { GitBranchIcon, GitCommitHorizontalIcon, MessageSquareIcon, RocketIcon } from "@/registry/core/lib/icons";

const at = (daysAgo: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const EVENTS: ActivityEvent[] = [
  {
    id: "deploy",
    title: (
      <>
        <strong>Production</strong> deployed v2.4.0
      </>
    ),
    time: at(0, 16, 42),
    icon: <RocketIcon />,
    tone: "success",
  },
  {
    id: "comment",
    title: (
      <>
        <strong>Inès Moreau</strong> commented on <strong>Billing page</strong>
      </>
    ),
    time: at(0, 11, 5),
    avatar: (
      <Avatar>
        <AvatarImage src={PEOPLE.ines} alt="" />
        <AvatarFallback>IM</AvatarFallback>
      </Avatar>
    ),
    body: "Let's ship the yearly plan first, then the coupons.",
  },
  {
    id: "branch",
    title: (
      <>
        <strong>Idris Bah</strong> opened <strong>feat/invoices</strong>
      </>
    ),
    time: at(1, 18, 20),
    icon: <GitBranchIcon />,
    tone: "info",
  },
  { id: "commit", title: "3 commits pushed to main", time: at(1, 9, 30), icon: <GitCommitHorizontalIcon /> },
  { id: "created", title: "Project created", time: at(3, 14, 0) },
];

export default function ActivityFeedDemo() {
  return <ActivityFeed events={EVENTS} groupByDay locale="en-US" className="w-full max-w-md" />;
}

export const variants = {
  Compact: () => <ActivityFeed events={EVENTS} variant="compact" locale="en-US" className="w-full max-w-sm" />,
  Composed: () => (
    <ActivityFeed className="w-full max-w-md">
      <ActivityFeedItem>
        <ActivityFeedIndicator>
          <Avatar>
            <AvatarImage src={PEOPLE.marcus} alt="" />
            <AvatarFallback>MH</AvatarFallback>
          </Avatar>
        </ActivityFeedIndicator>
        <ActivityFeedContent>
          <ActivityFeedHeader>
            <ActivityFeedTitle>
              <strong>Marcus Holt</strong> moved the issue to <Badge variant="secondary">In review</Badge>
            </ActivityFeedTitle>
            <ActivityFeedTime>2h ago</ActivityFeedTime>
          </ActivityFeedHeader>
        </ActivityFeedContent>
      </ActivityFeedItem>
      <ActivityFeedItem>
        <ActivityFeedIndicator tone="primary">
          <MessageSquareIcon />
        </ActivityFeedIndicator>
        <ActivityFeedContent>
          <ActivityFeedHeader>
            <ActivityFeedTitle>New comment</ActivityFeedTitle>
            <ActivityFeedTime>5h ago</ActivityFeedTime>
          </ActivityFeedHeader>
          <ActivityFeedBody className="rounded-(--card-radius) border border-line bg-card p-3 text-card-foreground shadow-(--card-shadow) surface-card">
            The totals are off by one cent when the tax rate has three decimals.
          </ActivityFeedBody>
        </ActivityFeedContent>
      </ActivityFeedItem>
      <ActivityFeedItem>
        <ActivityFeedIndicator tone="danger" />
        <ActivityFeedContent>
          <ActivityFeedHeader>
            <ActivityFeedTitle>Build failed on main</ActivityFeedTitle>
            <ActivityFeedTime>Yesterday</ActivityFeedTime>
          </ActivityFeedHeader>
        </ActivityFeedContent>
      </ActivityFeedItem>
    </ActivityFeed>
  ),
};

export const props = [
  { name: "variant", type: '"default" | "compact"', default: '"default"' },
  {
    name: "events",
    type: "{ id, title, time, body?, icon?, avatar?, tone? }[]",
    description: "Render these instead of children.",
  },
  { name: "groupByDay", type: "boolean", default: "false", description: "With events: a group per day." },
  { name: "formatDay", type: "(day: Date) => string", default: "Today / Yesterday / long date" },
  { name: "formatTime", type: "(time: Date) => string", default: "hour and minutes" },
  { name: "locale", type: "string", description: "Locale of the default day and time formats." },
  {
    name: "tone",
    type: '"default" | "primary" | "info" | "success" | "warning" | "danger"',
    default: '"default"',
    description: "On ActivityFeedIndicator.",
  },
];
