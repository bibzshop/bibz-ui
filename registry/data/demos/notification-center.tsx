import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { CreditCard, GitPullRequest, Rocket } from "@/registry/core/lib/icons";
import { type Notification, NotificationCenter, NotificationPanel } from "@/registry/data/ui/notification-center";

export const layout = "padded";

const NOW = new Date("2026-12-08T15:30:00");
const at = (days: number, h: number, m = 0) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - days);
  d.setHours(h, m);
  return d.toISOString();
};

const ITEMS: Notification[] = [
  {
    id: "n1",
    title: "Mei Lin mentioned you in “Checkout redesign”",
    body: "Can you check the totals on the review step before Friday?",
    createdAt: at(0, 15, 12),
    read: false,
    actor: { name: "Mei Lin" },
  },
  {
    id: "n2",
    title: "Deploy to production failed",
    body: "billing-api · step “migrate” exited with code 1.",
    createdAt: at(0, 14, 2),
    read: false,
    level: "urgent",
    icon: <Rocket />,
  },
  {
    id: "n3",
    title: "Tom Becker approved your pull request",
    body: "#482 Rich cells for the data table",
    createdAt: at(0, 9, 40),
    read: true,
    actor: { name: "Tom Becker" },
  },
  {
    id: "n4",
    title: "Invoice INV-2041 was paid",
    body: "€1,290.00 from Northwind Traders.",
    createdAt: at(1, 17, 5),
    read: false,
    level: "success",
    icon: <CreditCard />,
  },
  {
    id: "n5",
    title: "Review requested on #479",
    body: "Sam Okafor asked for your review.",
    createdAt: at(1, 11, 30),
    read: true,
    icon: <GitPullRequest />,
  },
  {
    id: "n6",
    title: "Storage almost full",
    body: "412 of 500 GB used on the media bucket.",
    createdAt: at(4, 8, 0),
    read: true,
    level: "warning",
  },
];

function useInbox(initial: Notification[]) {
  const [items, setItems] = React.useState(initial);
  return {
    notifications: items,
    onMarkRead: (ids: string[]) => setItems((all) => all.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n))),
    onMarkUnread: (ids: string[]) =>
      setItems((all) => all.map((n) => (ids.includes(n.id) ? { ...n, read: false } : n))),
    onMarkAllRead: () => setItems((all) => all.map((n) => ({ ...n, read: true }))),
    onDismiss: (id: string) => setItems((all) => all.filter((n) => n.id !== id)),
  };
}

export default function NotificationCenterDemo() {
  const inbox = useInbox(ITEMS);
  return (
    <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 rounded-(--card-radius) bg-surface-raised surface-raised shadow-[0_0_0_1px_var(--color-line)] px-4 py-2 shadow-raised">
      <span className="text-sm font-medium">Northwind</span>
      <NotificationCenter
        {...inbox}
        defaultOpen
        now={NOW}
        footer={
          <Button variant="ghost" size="sm" className="w-full">
            View all activity
          </Button>
        }
      />
    </div>
  );
}

function PanelOnPage({ groupBy }: { groupBy?: (n: Notification) => string }) {
  const inbox = useInbox(ITEMS);
  return (
    <div className="w-[min(24rem,100%)] overflow-hidden rounded-(--card-radius) border border-line bg-popover shadow-raised">
      <NotificationPanel {...inbox} now={NOW} groupBy={groupBy} />
    </div>
  );
}

function InSheet() {
  const inbox = useInbox(ITEMS);
  return <NotificationCenter {...inbox} now={NOW} variant="sheet" />;
}

export const variants = {
  "Panel on a page": () => <PanelOnPage />,
  Sheet: () => <InSheet />,
  "Grouped by kind": () => <PanelOnPage groupBy={(n) => (n.actor ? "From people" : "From the system")} />,
  Empty: () => (
    <div className="w-full max-w-96 overflow-hidden rounded-(--card-radius) border border-line bg-popover shadow-raised">
      <NotificationPanel notifications={[]} now={NOW} />
    </div>
  ),
};

export const props = [
  {
    name: "notifications",
    type: "Notification[]",
    description: "{ id, title, body?, createdAt, read, level?, actor?, icon?, actions? }.",
  },
  {
    name: "onMarkRead / onMarkUnread",
    type: "(ids: string[]) => void",
    description: "Opening an unread row marks it read.",
  },
  { name: "onMarkAllRead", type: "() => void", description: "Shows “Mark all as read” while something is unread." },
  { name: "onDismiss", type: "(id: string) => void" },
  {
    name: "onActivate",
    type: "(n: Notification) => void",
    description: "A row was opened: route to what it is about.",
  },
  {
    name: "groupBy",
    type: '"day" | false | (n) => string',
    default: '"day"',
    description: "Today, Yesterday, then dates; or your own groups.",
  },
  { name: "tab / defaultTab / onTabChange", type: '"all" | "unread"', default: '"all"' },
  { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false" },
  { name: "variant", type: '"popover" | "sheet"', default: '"popover"' },
  { name: "trigger", type: "ReactElement", description: "Replaces the bell." },
  { name: "footer / empty", type: "ReactNode" },
  { name: "now", type: "Date", description: "Reference time for “3h” and the day groups." },
  { name: "labels", type: "Partial<NotificationLabels>", description: "Every string, English by default." },
];
