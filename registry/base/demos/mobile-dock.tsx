import * as React from "react";

import {
  MobileDock,
  MobileDockAction,
  MobileDockBar,
  MobileDockDrawer,
  MobileDockItem,
  type MobileDockVariant,
} from "@/registry/base/ui/mobile-dock";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  BarChart3,
  Calendar,
  FileText,
  Home,
  Inbox,
  MessageSquare,
  Search,
  Send,
  Settings,
  Sparkles,
  Users,
} from "@/registry/core/lib/icons";

const ALL_TABS = [
  { id: "home", label: "Home", icon: Home },
  { id: "inbox", label: "Inbox", icon: Inbox, badge: 4 },
  { id: "calendar", label: "Schedule", icon: Calendar },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "search", label: "Search", icon: Search },
];

const OVERFLOW_TABS = [
  { id: "docs", label: "Docs", icon: FileText },
  { id: "team", label: "Team", icon: Users },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "settings", label: "Settings", icon: Settings },
];

const MESSAGES = [
  { from: "Inès Moreau", text: "The new icons are ready for review", time: "09:42" },
  { from: "Hugo Bernard", text: "Can we move the demo to Thursday?", time: "08:15" },
  { from: "Lena Fischer", text: "Budget approved, thank you!", time: "Mon" },
];

function PhoneStage({
  variant,
  withAction = false,
  tabCount = 4,
}: {
  variant: MobileDockVariant;
  withAction?: boolean;
  tabCount?: 4 | 5;
}) {
  const [active, setActive] = React.useState("home");
  const quickActions = [
    { id: "msg", label: "Message", icon: MessageSquare, onSelect: () => setActive("messages") },
    { id: "ai", label: "Assistant", icon: Sparkles, onSelect: () => setActive("home") },
    { id: "send", label: "Share", icon: Send, onSelect: () => setActive("inbox") },
  ];
  const tabs = ALL_TABS.slice(0, withAction ? 4 : tabCount);
  const title = [...ALL_TABS, ...OVERFLOW_TABS].find((tab) => tab.id === active)?.label ?? active;
  const item = (tab: (typeof ALL_TABS)[number] | (typeof OVERFLOW_TABS)[number], captioned?: boolean) => (
    <MobileDockItem
      key={tab.id}
      icon={<tab.icon />}
      label={tab.label}
      badge={"badge" in tab ? tab.badge : undefined}
      captioned={captioned}
      active={active === tab.id}
      onClick={() => setActive(tab.id)}
    />
  );

  return (
    <div className="relative flex h-[440px] w-full max-w-[340px] flex-col overflow-hidden rounded-[2rem] border border-line bg-background text-left shadow-raised">
      <div className="px-5 pt-6 pb-3 text-lg font-semibold tracking-tight">{title}</div>
      <ul className="flex flex-col divide-y divide-line px-5">
        {MESSAGES.map((message) => (
          <li key={message.from} className="flex items-baseline gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{message.from}</span>
              <span className="block truncate text-xs text-muted-foreground">{message.text}</span>
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{message.time}</span>
          </li>
        ))}
      </ul>
      <p className="mt-auto px-5 pb-24 text-center text-xs text-balance text-muted-foreground">
        Swipe the bar up, or tap its handle, for more pages.
      </p>

      <MobileDock variant={variant} contained>
        <MobileDockBar>
          {(withAction ? tabs.slice(0, 2) : tabs).map((tab) => item(tab))}
          {withAction ? <MobileDockAction actions={quickActions} label="Create" /> : null}
          {withAction ? tabs.slice(2).map((tab) => item(tab)) : null}
        </MobileDockBar>
        <MobileDockDrawer heading="More pages">{OVERFLOW_TABS.map((tab) => item(tab, true))}</MobileDockDrawer>
      </MobileDock>
    </div>
  );
}

export default function MobileDockDemo() {
  const [variant, setVariant] = React.useState<MobileDockVariant>("floating");
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <SegmentedControl
        label="Style"
        value={variant}
        onValueChange={(next) => setVariant(next as MobileDockVariant)}
        options={[
          { value: "floating", label: "Floating" },
          { value: "dock", label: "Dock" },
          { value: "pill", label: "Pill" },
          { value: "tab-bar", label: "Tabs" },
          { value: "glass-island", label: "Island" },
        ]}
      />
      <PhoneStage variant={variant} withAction={variant === "floating" || variant === "dock"} />
    </div>
  );
}

export const variants = {
  "Anchored, with a center action": () => <PhoneStage variant="dock" withAction />,
  "Pill, five tabs": () => <PhoneStage variant="pill" tabCount={5} />,
  "Tab bar": () => <PhoneStage variant="tab-bar" />,
  Island: () => <PhoneStage variant="glass-island" />,
};

export const props = [
  {
    name: "variant",
    type: '"dock" | "floating" | "pill" | "tab-bar" | "glass-island"',
    default: '"dock"',
    description: "Mobile bar style; every style supports swipe-up overflow reveal.",
  },
  {
    name: "contained",
    type: "boolean",
    default: "false",
    description: "Keeps the dock inside its parent container and visible on all viewports.",
  },
  {
    name: "carved",
    type: "boolean",
    default: "auto",
    description: "On MobileDockBar in floating mode: carves twin wings around MobileDockAction.",
  },
  {
    name: "actions",
    type: "MobileDockQuickAction[]",
    default: "undefined",
    description: "On MobileDockAction: optional center button; multiple actions fan out as liquid bubbles.",
  },
];
