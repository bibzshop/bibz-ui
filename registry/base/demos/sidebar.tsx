import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Kbd } from "@/registry/base/ui/kbd";
import {
  Sidebar,
  SidebarBranch,
  SidebarBranchContent,
  SidebarBranchItem,
  SidebarBranchTrigger,
  type SidebarComposerSection,
  SidebarContent,
  SidebarCustomizer,
  SidebarFlyout,
  SidebarFlyoutFooter,
  SidebarFlyoutHeader,
  SidebarFlyoutItem,
  SidebarFlyoutSection,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  type SidebarMobileMode,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  SidebarTriggerGroup,
} from "@/registry/base/ui/sidebar";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  Archive,
  BarChart3,
  Calendar,
  Check,
  ChevronsUpDown,
  CreditCard,
  FileText,
  Folder,
  Home,
  Inbox,
  LifeBuoy,
  MessageSquare,
  Plus,
  Rocket,
  Send,
  Settings,
  Star,
  Tag,
  Terminal,
  Trash2,
  Users,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/* ── Shared fixtures ─────────────────────────────────────────────────────── */

const NAV_ITEMS = [
  { id: "overview", title: "Overview", icon: Home },
  { id: "inbox", title: "Inbox", icon: Inbox, badge: 12 },
  { id: "deployments", title: "Deployments", icon: Rocket },
  { id: "analytics", title: "Analytics", icon: BarChart3 },
  { id: "logs", title: "Logs", icon: Terminal },
];

const PROJECTS = [
  { id: "checkout", title: "Checkout API" },
  { id: "design", title: "Design system", badge: "v4" },
  { id: "marketing", title: "Marketing site" },
];

const WORKSPACES = [
  { id: "acme", name: "Acme Studio", plan: "Pro plan", code: "A" },
  { id: "northwind", name: "Northwind", plan: "Team, 12 seats", code: "N" },
  { id: "personal", name: "Personal", plan: "Free", code: "P" },
];

const titleOf = (id: string) => [...NAV_ITEMS, ...PROJECTS].find((item) => item.id === id)?.title ?? "Settings";

const DEPLOYS = [
  { name: "checkout-api", detail: "Fix retry on expired cards", time: "4 min ago", ok: true },
  { name: "marketing-site", detail: "New pricing page", time: "38 min ago", ok: true },
  { name: "design-system", detail: "Bump tokens to v4", time: "2 h ago", ok: false },
  { name: "checkout-api", detail: "Add Apple Pay button", time: "Yesterday", ok: true },
];

function WorkspaceMenu() {
  const [id, setId] = React.useState("acme");
  const current = WORKSPACES.find((item) => item.id === id) ?? WORKSPACES[0]!;
  const mark = (code: string, className: string) => (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-(--nav-radius) bg-primary font-semibold text-primary-foreground",
        className,
      )}
    >
      {code}
    </span>
  );
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="px-1.5">
              {mark(current.code, "size-8 text-sm")}
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate font-medium">{current.name}</span>
                <span className="truncate text-xs text-muted-foreground">{current.plan}</span>
              </span>
              <ChevronsUpDown className="ml-auto text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {WORKSPACES.map((item) => (
              <DropdownMenuItem key={item.id} onSelect={() => setId(item.id)}>
                {mark(item.code, "size-5 rounded-sm text-2xs")}
                <span className="flex-1 truncate">{item.name}</span>
                {item.id === id ? <Check /> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Plus /> New workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** A function rather than a component: the mobile dock finds its tabs among these elements. */
function appNav(active: string, onSelect: (id: string) => void, show: (section: string) => boolean = () => true) {
  return (
    <>
      {show("header") ? (
        <SidebarHeader>
          <WorkspaceMenu />
        </SidebarHeader>
      ) : null}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={active === item.id}
                    tooltip={item.title}
                    onClick={() => onSelect(item.id)}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                  {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {show("projects") ? (
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupAction aria-label="New project">
              <Plus />
            </SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarBranch defaultOpen>
                  <SidebarBranchTrigger icon={<Folder />} tooltip="Repositories">
                    Repositories
                  </SidebarBranchTrigger>
                  <SidebarBranchContent>
                    {PROJECTS.map((item) => (
                      <SidebarBranchItem
                        key={item.id}
                        active={active === item.id}
                        badge={item.badge}
                        onClick={() => onSelect(item.id)}
                      >
                        {item.title}
                      </SidebarBranchItem>
                    ))}
                  </SidebarBranchContent>
                </SidebarBranch>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>
      {show("footer") ? (
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" className="px-1.5" tooltip="Nadia Rahman">
                <Avatar size="sm">
                  <AvatarFallback>NR</AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-sm font-medium">Nadia Rahman</span>
                  <span className="truncate text-xs text-muted-foreground">nadia@acme.dev</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      ) : null}
    </>
  );
}

function PageBar({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
      <SidebarTriggerGroup />
      <span className="truncate text-sm font-medium">{title}</span>
      <span className="ml-auto flex items-center gap-1">{children}</span>
    </header>
  );
}

function RecentDeploys() {
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-6">
      <h2 className="text-sm font-medium">Recent deployments</h2>
      <ul className="flex flex-col divide-y divide-line">
        {DEPLOYS.map((deploy) => (
          <li key={deploy.detail} className="flex items-center gap-3 py-2.5">
            <span
              role="img"
              aria-label={deploy.ok ? "Live" : "Failed"}
              className={cn("size-2 shrink-0 rounded-full", deploy.ok ? "bg-success" : "bg-destructive")}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{deploy.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{deploy.detail}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{deploy.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SidebarDemo() {
  const [active, setActive] = React.useState("deployments");
  return (
    <SidebarProvider contained className="h-full min-h-[560px]">
      <Sidebar variant="inset" collapsible="icon" mobileMode="dock">
        {appNav(active, setActive)}
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="overflow-y-auto">
        <PageBar title={titleOf(active)}>
          <Button size="sm">
            <Rocket /> Deploy
          </Button>
        </PageBar>
        <RecentDeploys />
      </SidebarInset>
    </SidebarProvider>
  );
}

const FLYOUT_SECTIONS = {
  customers: {
    title: "Customers",
    subtitle: "Everyone using your product",
    pages: [
      { id: "accounts", title: "Accounts", description: "Companies and their plans", icon: Users },
      { id: "segments", title: "Segments", description: "Group people by behavior", icon: Tag },
      { id: "feedback", title: "Feedback", description: "Notes and survey replies", icon: MessageSquare },
      { id: "support", title: "Support", description: "Open conversations", icon: LifeBuoy },
    ],
  },
  analytics: {
    title: "Analytics",
    subtitle: "Product metrics and funnels",
    pages: [
      { id: "revenue", title: "Revenue", description: "MRR, churn, and expansion", icon: CreditCard },
      { id: "traffic", title: "Traffic", description: "Live visitors and sources", icon: BarChart3 },
      { id: "calendar", title: "Milestones", description: "Launch calendar & goals", icon: Calendar },
    ],
  },
  workspace: {
    title: "Workspace",
    subtitle: "Projects, docs, and workflows",
    pages: [
      { id: "home", title: "Overview", description: "Daily digest and status", icon: Home },
      { id: "inbox", title: "Inbox", description: "Mentions and assignments", icon: Inbox },
      { id: "docs", title: "Knowledge base", description: "Specs and handbooks", icon: FileText },
    ],
  },
} as const;

type FlyoutKey = keyof typeof FLYOUT_SECTIONS;

/* ── Variants ────────────────────────────────────────────────────────────── */

function Frame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "h-[520px] w-full overflow-hidden rounded-(--card-radius) border border-line bg-background text-left",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CustomizerVariant() {
  const [active, setActive] = React.useState("deployments");
  const [sections, setSections] = React.useState<SidebarComposerSection[]>([
    { id: "header", label: "Workspace", enabled: true },
    { id: "projects", label: "Projects", enabled: true },
    { id: "footer", label: "Account", enabled: true },
  ]);
  const show = (id: string) => sections.find((section) => section.id === id)?.enabled ?? true;
  return (
    <Frame className="h-[640px]">
      <SidebarProvider
        contained
        defaultOpen={false}
        defaultAppearance={{ variant: "floating", collapsible: "icon", mobileMode: "sheet" }}
        className="h-full min-h-0"
      >
        <Sidebar>
          {appNav(active, setActive, show)}
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="overflow-y-auto">
          <PageBar title="Appearance" />
          <SidebarCustomizer
            className="m-4 max-w-lg"
            sections={sections}
            onToggleSection={(id) =>
              setSections((all) => all.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)))
            }
          />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  );
}

function OrganicRailVariant() {
  const [active, setActive] = React.useState("team");
  const items = [
    { id: "home", title: "Home", icon: Home },
    { id: "projects", title: "Projects", icon: Folder },
    { id: "calendar", title: "Schedule", icon: Calendar },
    { id: "team", title: "Team", icon: Users },
    { id: "messages", title: "Messages", icon: MessageSquare },
    { id: "settings", title: "Settings", icon: Settings },
  ];
  return (
    <Frame>
      <SidebarProvider contained defaultOpen={false} forceMobile={false} className="h-full min-h-0">
        <Sidebar design="organic" collapsible="icon" variant="floating">
          <SidebarContent className="justify-center">
            <SidebarGroup>
              <SidebarMenu>
                {items.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={active === item.id}
                      tooltip={item.title}
                      onClick={() => setActive(item.id)}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>
          <PageBar title={items.find((item) => item.id === active)?.title ?? ""} />
          <RecentDeploys />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  );
}

const RAIL = [
  { key: "workspace", label: "Workspace", icon: Home },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "customers", label: "Customers", icon: Users },
] as const;

function FlyoutRailVariant() {
  const [section, setSection] = React.useState<FlyoutKey>("customers");
  const [open, setOpen] = React.useState(true);
  const [page, setPage] = React.useState("support");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const current = FLYOUT_SECTIONS[section];
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const enter = (key: FlyoutKey) => {
    clearTimeout(timer.current);
    setSection(key);
    setOpen(true);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 180);
  };

  return (
    <Frame>
      <SidebarProvider contained defaultOpen={false} forceMobile={false} className="h-full min-h-0">
        <Sidebar design="flyout" collapsible="icon" variant="floating" onPointerLeave={leave}>
          <SidebarContent className="pt-1">
            <SidebarGroup>
              <SidebarMenu>
                {RAIL.map((item) => (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      isActive={section === item.key}
                      aria-label={item.label}
                      onPointerEnter={() => enter(item.key)}
                      onClick={() => enter(item.key)}
                    >
                      <item.icon />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFlyout
            open={open}
            contentKey={section}
            aria-label={`${current.title} navigation`}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={leave}
            onOpenChange={setOpen}
          >
            <SidebarFlyoutHeader>
              <p className="text-sm font-medium">{current.title}</p>
              <p className="text-xs text-muted-foreground">{current.subtitle}</p>
            </SidebarFlyoutHeader>
            <SidebarFlyoutSection>
              {current.pages.map((item) => (
                <SidebarFlyoutItem
                  key={item.id}
                  icon={<item.icon />}
                  title={item.title}
                  description={item.description}
                  active={page === item.id}
                  onClick={() => setPage(item.id)}
                />
              ))}
            </SidebarFlyoutSection>
            <SidebarFlyoutFooter>
              <span>Jump to a page</span>
              <span className="flex items-center gap-1">
                <Kbd>1</Kbd> to <Kbd>{current.pages.length}</Kbd>
              </span>
            </SidebarFlyoutFooter>
          </SidebarFlyout>
        </Sidebar>
        <SidebarInset>
          <PageBar title={current.title} />
          <RecentDeploys />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  );
}

function BentoHoverVariant() {
  const [active, setActive] = React.useState("design");
  return (
    <Frame>
      <SidebarProvider contained defaultOpen={false} forceMobile={false} className="h-full min-h-0">
        <Sidebar design="bento" variant="floating" collapsible="icon" hoverMode="expand">
          {appNav(active, setActive, (id) => id === "projects")}
          <SidebarRail />
        </Sidebar>
        <SidebarInset>
          <PageBar title={titleOf(active)} />
          <RecentDeploys />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  );
}

const MAIL_THREADS = [
  {
    id: "m1",
    from: "Inès Moreau",
    subject: "Design review notes",
    preview: "I left comments on the checkout flow. Two of them block the release, the rest can wait.",
    time: "09:42",
    unread: true,
  },
  {
    id: "m2",
    from: "Hugo Bernard",
    subject: "Release 4.3 checklist",
    preview: "Everything is green on staging. Can you sign off before noon?",
    time: "08:15",
    unread: true,
  },
  {
    id: "m3",
    from: "Northwind Billing",
    subject: "Invoice #2048",
    preview: "Your monthly statement is ready.",
    time: "Yesterday",
    unread: false,
  },
];

const MAILBOXES = [
  { id: "inbox", title: "Inbox", icon: Inbox, badge: 2 },
  { id: "starred", title: "Starred", icon: Star },
  { id: "sent", title: "Sent", icon: Send },
  { id: "archive", title: "Archive", icon: Archive },
  { id: "trash", title: "Trash", icon: Trash2 },
];

function MultiSidebarMailVariant() {
  const [mailbox, setMailbox] = React.useState("inbox");
  const [threadId, setThreadId] = React.useState("m1");
  const selected = MAIL_THREADS.find((thread) => thread.id === threadId) ?? MAIL_THREADS[0]!;
  const box = MAILBOXES.find((item) => item.id === mailbox)?.title;

  return (
    <Frame>
      <SidebarProvider
        contained
        defaultSlots={{ primary: false, secondary: true, inspector: false }}
        className="h-full min-h-0"
      >
        <Sidebar slot="primary" collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                {MAILBOXES.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={mailbox === item.id}
                      tooltip={item.title}
                      onClick={() => setMailbox(item.id)}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <Sidebar slot="secondary" width="11.5rem" collapsible="offcanvas">
          <SidebarHeader className="border-b border-sidebar-border p-3">
            <span className="text-sm font-medium">{box}</span>
            <SidebarInput placeholder="Filter mail" aria-label="Filter mail" />
          </SidebarHeader>
          <SidebarContent className="gap-0 p-1.5">
            {MAIL_THREADS.map((thread) => (
              <button
                key={thread.id}
                type="button"
                aria-pressed={threadId === thread.id}
                onClick={() => setThreadId(thread.id)}
                className={cn(
                  "flex flex-col gap-0.5 rounded-(--nav-radius) px-2.5 py-2 text-left outline-none transition-colors duration-fast hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring",
                  threadId === thread.id && "bg-sidebar-accent",
                )}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("truncate text-sm", thread.unread ? "font-semibold" : "font-medium")}>
                    {thread.from}
                  </span>
                  <span className="shrink-0 text-2xs text-muted-foreground tabular-nums">{thread.time}</span>
                </span>
                <span className="truncate text-xs text-muted-foreground">{thread.subject}</span>
              </button>
            ))}
          </SidebarContent>
        </Sidebar>

        <SidebarInset>
          <header className="flex h-12 shrink-0 items-center gap-1 border-b border-line px-3">
            <SidebarTrigger slot="secondary" />
            <span className="ml-1 truncate text-sm font-medium">{selected.subject}</span>
            <SidebarTrigger slot="inspector" className="ml-auto" />
          </header>
          <div className="flex flex-col gap-3 p-4 text-sm sm:p-6">
            <div className="flex items-center gap-3">
              <Avatar size="sm">
                <AvatarFallback>{selected.from.slice(0, 1)}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{selected.from}</span>
                <span className="block text-xs text-muted-foreground">To you, {selected.time}</span>
              </span>
            </div>
            <p className="max-w-prose text-pretty text-muted-foreground">{selected.preview}</p>
          </div>
        </SidebarInset>

        <Sidebar slot="inspector" side="right" width="13rem" collapsible="offcanvas">
          <SidebarHeader className="border-b border-sidebar-border p-3 text-sm font-medium">Contact</SidebarHeader>
          <SidebarContent className="gap-1 p-3 text-xs text-muted-foreground">
            <p className="text-sm font-medium text-foreground">{selected.from}</p>
            <p>Product design</p>
            <SidebarSeparator className="mx-0 my-2" />
            <p>3 shared threads, 2 files</p>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    </Frame>
  );
}

const MOBILE_MODES: { id: SidebarMobileMode; label: string }[] = [
  { id: "dock", label: "Dock" },
  { id: "floating-dock", label: "Floating" },
  { id: "pill-dock", label: "Pill" },
  { id: "glass-island", label: "Island" },
  { id: "sheet", label: "Sheet" },
];

function MobileDockModeVariant() {
  const [active, setActive] = React.useState("overview");
  const [mode, setMode] = React.useState<SidebarMobileMode>("floating-dock");
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        value={mode}
        onValueChange={(next) => next && setMode(next as SidebarMobileMode)}
        aria-label="Mobile mode"
      >
        {MOBILE_MODES.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Frame className="max-w-[360px] rounded-[2rem]">
        <SidebarProvider contained forceMobile className="h-full min-h-0">
          <Sidebar mobileMode={mode}>{appNav(active, setActive)}</Sidebar>
          <SidebarInset>
            <PageBar title={titleOf(active)} />
            <RecentDeploys />
          </SidebarInset>
        </SidebarProvider>
      </Frame>
    </div>
  );
}

export const variants = {
  "Appearance panel": CustomizerVariant,
  "Organic rail": OrganicRailVariant,
  "Flyout rail": FlyoutRailVariant,
  "Bento, expands on hover": BentoHoverVariant,
  "Three sidebars": MultiSidebarMailVariant,
  "Mobile dock": MobileDockModeVariant,
};

export const layout = "fullscreen";

export const props = [
  {
    name: "design",
    type: '"classic" | "organic" | "flyout" | "branched" | "bento"',
    default: '"classic"',
    description: "Animated visual style preset on Sidebar or SidebarProvider appearance.",
  },
  {
    name: "resizable",
    type: "boolean",
    default: "true",
    description: "Allow dragging SidebarRail horizontally to resize the sidebar (double-click to reset).",
  },
  {
    name: "variant",
    type: '"sidebar" | "floating" | "inset" | "merged"',
    default: '"sidebar"',
    description: "Shell framing: edge-docked, padded floating card, inset canvas, or borderless merged.",
  },
  {
    name: "collapsible",
    type: '"offcanvas" | "icon" | "none"',
    default: '"offcanvas"',
    description: "How the sidebar collapses on desktop.",
  },
  {
    name: "hoverMode",
    type: '"none" | "expand" | "flyout"',
    default: '"none"',
    description: "Hover behavior when collapsed: expand as overlay, edge-peek, or open flyout.",
  },
  {
    name: "mobileMode",
    type: '"sheet" | "dock" | "floating-dock" | "pill-dock" | "tab-bar" | "glass-island"',
    default: '"sheet"',
    description: "Mobile transformation: swipeable sheet or any of the 5 MobileDock bottom bar styles.",
  },
  {
    name: "slot",
    type: "string",
    default: '"primary"',
    description: "Named slot for concurrent multi-sidebar layouts (left primary, left secondary, right inspector).",
  },
  {
    name: "side",
    type: '"left" | "right"',
    default: '"left"',
    description: "Which edge of the shell the sidebar attaches to.",
  },
  {
    name: "appearance",
    type: "Partial<SidebarAppearance>",
    default: "undefined",
    description: "On SidebarProvider: controlled appearance config connectable to user settings.",
  },
  {
    name: "SidebarTriggerGroup",
    type: "{ slot?, alwaysShow?, asChild? }",
    description:
      "Wraps the trigger and its separator in a header; the group hides with the trigger (flyout, collapsible none). No children: trigger + vertical separator.",
  },
  {
    name: "useSidebarLayout(slot?)",
    type: "SidebarLayout & { state, effectiveState, isMobile, showTrigger }",
    description:
      "Effective design, variant, side, collapsible, hoverMode, mobileMode and canCollapse of a slot, after props, provider and customizer.",
  },
  {
    name: "data-sidebar-*",
    type: "design | variant | side | collapsible | hover-mode | mobile-mode | can-collapse | state",
    description:
      "On the provider's wrapper, for the primary slot: group-data-[sidebar-can-collapse=false]/sidebar-wrapper:hidden.",
  },
];
