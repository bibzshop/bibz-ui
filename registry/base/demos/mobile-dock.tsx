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
  Bell,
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
import { cn } from "@/registry/core/lib/utils";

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

function PhoneStage({
  variant,
  withAction = true,
  tabCount = 4,
}: {
  variant: MobileDockVariant;
  withAction?: boolean;
  tabCount?: 4 | 5;
}) {
  const [active, setActive] = React.useState("home");
  const [lastAction, setLastAction] = React.useState<string | null>(null);

  const quickActions = React.useMemo(
    () => [
      { id: "msg", label: "Message", icon: MessageSquare, onSelect: () => setLastAction("New message") },
      { id: "ai", label: "Assistant", icon: Sparkles, onSelect: () => setLastAction("Ask assistant") },
      { id: "send", label: "Share", icon: Send, onSelect: () => setLastAction("Quick share") },
    ],
    [],
  );

  const visibleTabs = withAction ? ALL_TABS.slice(0, 4) : ALL_TABS.slice(0, tabCount);
  const leftTabs = withAction ? visibleTabs.slice(0, 2) : visibleTabs;
  const rightTabs = withAction ? visibleTabs.slice(2, 4) : [];
  const activeLabel = [...ALL_TABS, ...OVERFLOW_TABS].find((t) => t.id === active)?.label ?? active;

  return (
    <div className="relative mx-auto flex h-[430px] w-full max-w-[360px] flex-col overflow-hidden rounded-[2rem] border border-line bg-background shadow-raised">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="text-sm font-semibold">{activeLabel}</span>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Bell className="size-3.5" />4 unread
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4 pb-24">
        <div className="rounded-xl border border-line bg-surface-raised p-3.5">
          <p className="text-[11px] font-medium text-muted-foreground uppercase">Swipe up on the dock</p>
          <p className="mt-1 text-base font-semibold">{activeLabel}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Drag the bar upward (or tap its grip handle) to reveal the overflow sheet underneath — no &ldquo;...&rdquo;
            button required.
          </p>
        </div>

        {lastAction ? (
          <div className="rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-xs font-medium text-primary">
            Triggered: {lastAction}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-line bg-surface-raised p-3">
            <p className="text-[11px] text-muted-foreground">Velocity</p>
            <p className="mt-0.5 text-sm font-semibold">+18.4%</p>
          </div>
          <div className="rounded-xl border border-line bg-surface-raised p-3">
            <p className="text-[11px] text-muted-foreground">Active tasks</p>
            <p className="mt-0.5 text-sm font-semibold">14 open</p>
          </div>
        </div>
      </div>

      <MobileDock variant={variant} contained>
        <MobileDockBar>
          {leftTabs.map((tab) => (
            <MobileDockItem
              key={tab.id}
              icon={<tab.icon />}
              label={tab.label}
              badge={tab.badge}
              active={active === tab.id}
              onClick={() => setActive(tab.id)}
            />
          ))}
          {withAction ? <MobileDockAction actions={quickActions} label="Create" /> : null}
          {rightTabs.map((tab) => (
            <MobileDockItem
              key={tab.id}
              icon={<tab.icon />}
              label={tab.label}
              badge={tab.badge}
              active={active === tab.id}
              onClick={() => setActive(tab.id)}
            />
          ))}
        </MobileDockBar>
        <MobileDockDrawer heading="More pages">
          {OVERFLOW_TABS.map((tab) => (
            <MobileDockItem
              key={tab.id}
              icon={<tab.icon />}
              label={tab.label}
              captioned
              active={active === tab.id}
              onClick={() => setActive(tab.id)}
            />
          ))}
        </MobileDockDrawer>
      </MobileDock>
    </div>
  );
}

export default function MobileDockDemo() {
  const [variant, setVariant] = React.useState<MobileDockVariant>("floating");
  const [withAction, setWithAction] = React.useState(true);
  const [tabCount, setTabCount] = React.useState<4 | 5>(4);

  return (
    <div className="flex w-full flex-col items-center gap-4 py-2">
      <SegmentedControl
        label="Mobile dock style"
        value={variant}
        onValueChange={(v) => setVariant(v as MobileDockVariant)}
        options={[
          { value: "floating", label: "Floating" },
          { value: "dock", label: "Dock" },
          { value: "pill", label: "Pill" },
          { value: "tab-bar", label: "Tab bar" },
          { value: "glass-island", label: "Island" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
        <button
          type="button"
          aria-pressed={withAction}
          onClick={() => setWithAction((v) => !v)}
          className={cn(
            "cursor-pointer rounded-(--button-radius) border px-3 py-1.5 font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
            withAction
              ? "border-primary bg-primary text-primary-foreground"
              : "border-line bg-background text-muted-foreground hover:text-foreground",
          )}
        >
          Center action: {withAction ? "On" : "Off"}
        </button>
        {!withAction ? (
          <button
            type="button"
            onClick={() => setTabCount((n) => (n === 4 ? 5 : 4))}
            className="cursor-pointer rounded-(--button-radius) border border-line bg-background px-3 py-1.5 font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Tabs: {tabCount}
          </button>
        ) : null}
      </div>
      <PhoneStage variant={variant} withAction={withAction} tabCount={tabCount} />
    </div>
  );
}

export const variants = {
  "Anchored dock": () => <PhoneStage variant="dock" withAction />,
  "Inverse pill (5 tabs)": () => <PhoneStage variant="pill" withAction={false} tabCount={5} />,
  "Classic tab bar": () => <PhoneStage variant="tab-bar" withAction={false} tabCount={4} />,
  "Glass island": () => <PhoneStage variant="glass-island" withAction={false} tabCount={4} />,
};

export const layout = "padded";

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
