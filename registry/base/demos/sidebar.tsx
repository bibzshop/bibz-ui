import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import {
  DEFAULT_SIDEBAR_APPEARANCE,
  Sidebar,
  type SidebarAppearance,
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  type SidebarMobileMode,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  SidebarTriggerGroup,
} from "@/registry/base/ui/sidebar";
import {
  Archive,
  BarChart3,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  Folder,
  GitBranch,
  Home,
  Inbox,
  Layers,
  LifeBuoy,
  Mail,
  MessageSquare,
  Monitor,
  Plus,
  Rocket,
  Search,
  Send,
  Settings,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Terminal,
  Trash2,
  User,
  Users,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/* ── Shared fixtures ─────────────────────────────────────────────────────── */

const NAV_ITEMS = [
  { id: "overview", title: "Overview", icon: Home },
  { id: "inbox", title: "Inbox", icon: Inbox, badge: 12 },
  { id: "deployments", title: "Deployments", icon: Rocket },
  { id: "analytics", title: "Analytics", icon: BarChart3 },
  { id: "logs", title: "Logs", icon: Terminal, badge: 3 },
];

const BRANCH_ITEMS = [
  { id: "branch-api", label: "Checkout API", icon: CodeIcon },
  { id: "branch-ds", label: "Design system", icon: Layers, badge: "v4" },
  { id: "branch-web", label: "Marketing site", icon: FileText },
  { id: "branch-edge", label: "Edge cache", icon: GitBranch },
];

function CodeIcon() {
  return <Terminal />;
}

const FLYOUT_SECTIONS = {
  customers: {
    title: "Customers",
    subtitle: "Everyone using your product",
    cta: "Invite customer",
    pages: [
      { id: "accounts", title: "Accounts", description: "Companies and their plans", icon: Users },
      { id: "segments", title: "Segments", description: "Group people by behavior", icon: Tag },
      { id: "feedback", title: "Feedback", description: "Notes and survey replies", icon: MessageSquare },
      { id: "support", title: "Support", description: "Open conversations", icon: LifeBuoy },
    ],
    recent: [
      { id: "northwind", title: "Northwind Studio", description: "Updated 3h ago" },
      { id: "power-users", title: "Power users segment", description: "Viewed yesterday" },
    ],
  },
  analytics: {
    title: "Analytics",
    subtitle: "Product metrics and funnels",
    cta: "Create report",
    pages: [
      { id: "revenue", title: "Revenue", description: "MRR, churn, and expansion", icon: CreditCard },
      { id: "traffic", title: "Traffic", description: "Live visitors and sources", icon: BarChart3 },
      { id: "calendar", title: "Milestones", description: "Launch calendar & goals", icon: Calendar },
    ],
    recent: [{ id: "q4-board", title: "Q4 Board Deck", description: "Edited 1h ago" }],
  },
  workspace: {
    title: "Workspace",
    subtitle: "Projects, docs, and workflows",
    cta: "New project",
    pages: [
      { id: "home", title: "Overview", description: "Daily digest and status", icon: Home },
      { id: "inbox", title: "Inbox", description: "Mentions and assignments", icon: Inbox },
      { id: "docs", title: "Knowledge base", description: "Specs and handbooks", icon: FileText },
    ],
    recent: [{ id: "roadmap", title: "2027 Roadmap", description: "Updated today" }],
  },
} as const;

type FlyoutKey = keyof typeof FLYOUT_SECTIONS;

/* ── Default Interactive Studio & Live Composer ──────────────────────────── */

type HeaderKind = "workspace" | "brand" | "actions" | "cta" | "icon";

const HEADER_OPTIONS: readonly { id: HeaderKind; label: string }[] = [
  { id: "workspace", label: "Dropdown" },
  { id: "brand", label: "App + plan" },
  { id: "actions", label: "Buttons" },
  { id: "cta", label: "Create CTA" },
  { id: "icon", label: "Icon only" },
];

const WORKSPACES = [
  { id: "bibz", name: "Bibz Labs", plan: "Pro plan", code: "BL" },
  { id: "studio", name: "Northwind Studio", plan: "Team · 12", code: "NS" },
  { id: "personal", name: "Personal", plan: "Free", code: "NR" },
] as const;

export default function SidebarDemo() {
  const [appearance, setAppearance] = React.useState<SidebarAppearance>({
    ...DEFAULT_SIDEBAR_APPEARANCE,
    design: "classic",
    variant: "inset",
    collapsible: "icon",
    hoverMode: "none",
    mobileMode: "dock",
  });
  const [active, setActive] = React.useState("deployments");
  const [headerKind, setHeaderKind] = React.useState<HeaderKind>("workspace");
  const [workspaceId, setWorkspaceId] = React.useState<string>("bibz");
  const [sidebarWidthPx, setSidebarWidthPx] = React.useState<number | null>(null);
  const [reposOpen, setReposOpen] = React.useState(true);
  const [flyoutKey, setFlyoutKey] = React.useState<FlyoutKey | null>(null);
  const [mobilePreview, setMobilePreview] = React.useState(false);
  const [mobileWithAction, setMobileWithAction] = React.useState(true);
  const [mobileTabCount, setMobileTabCount] = React.useState<4 | 5>(4);
  const flyoutTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sections, setSections] = React.useState<SidebarComposerSection[]>([
    { id: "header", label: "Header", enabled: true },
    { id: "search", label: "Search", enabled: false },
    { id: "branched", label: "Projects tree", enabled: true },
    { id: "inspector", label: "Right inspector", enabled: false },
    { id: "footer", label: "Footer", enabled: true },
  ]);

  React.useEffect(() => {
    return () => {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    };
  }, []);

  const openFlyout = React.useCallback((key: FlyoutKey) => {
    if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    setFlyoutKey(key);
  }, []);

  const scheduleFlyoutClose = React.useCallback(() => {
    if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    flyoutTimerRef.current = setTimeout(() => setFlyoutKey(null), 160);
  }, []);

  const cancelFlyoutClose = React.useCallback(() => {
    if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
  }, []);

  const handleAppearanceChange = React.useCallback((next: SidebarAppearance) => {
    setAppearance((prev) => {
      if (next.design !== "flyout" && next.hoverMode !== "flyout") {
        setFlyoutKey(null);
      } else if (next.design === "flyout" && prev.design !== "flyout") {
        setFlyoutKey("customers");
      }
      return next;
    });
  }, []);

  const hasSection = (id: string) => sections.find((s) => s.id === id)?.enabled ?? true;
  const toggleSection = (id: string) =>
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  const reorderSection = (id: string, direction: "up" | "down") =>
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const target = direction === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      if (moved) copy.splice(target, 0, moved);
      return copy;
    });

  const mobileItems = React.useMemo(
    () =>
      NAV_ITEMS.map((item) => ({
        id: item.id,
        label: item.title,
        icon: <item.icon />,
        active: active === item.id,
        badge: item.badge,
        onSelect: () => setActive(item.id),
      })),
    [active],
  );

  const mobileOverflow = React.useMemo(
    () => [
      {
        id: "search",
        label: "Search",
        icon: <Search />,
        active: active === "search",
        onSelect: () => setActive("search"),
      },
      { id: "team", label: "Team", icon: <Users />, active: active === "team", onSelect: () => setActive("team") },
      {
        id: "settings",
        label: "Settings",
        icon: <Settings />,
        active: active === "settings",
        onSelect: () => setActive("settings"),
      },
    ],
    [active],
  );

  const quickActions = React.useMemo(
    () => [
      { id: "new-msg", label: "Message", icon: MessageSquare, onSelect: () => setActive("inbox") },
      { id: "new-ai", label: "Assistant", icon: Sparkles, onSelect: () => setActive("overview") },
      { id: "new-deploy", label: "Deploy", icon: Rocket, onSelect: () => setActive("deployments") },
    ],
    [],
  );

  const activeFlyout = flyoutKey ? FLYOUT_SECTIONS[flyoutKey] : null;
  const showFlyout = (appearance.design === "flyout" || appearance.hoverMode === "flyout") && activeFlyout !== null;
  const flyoutKeys: readonly FlyoutKey[] = ["workspace", "customers", "analytics"];

  return (
    <div className="flex h-full min-h-[520px] w-full flex-col items-center justify-center bg-surface-sunken/40 p-2 sm:p-4">
      <div
        className={cn(
          "relative flex h-full w-full overflow-hidden rounded-2xl border border-line bg-background shadow-raised transition-[max-width] duration-base ease-emphasized",
          mobilePreview ? "max-w-[375px] rounded-[2.25rem] border-2" : "max-w-full",
        )}
      >
        <SidebarProvider
          contained
          disableShortcut
          forceMobile={mobilePreview}
          appearance={appearance}
          onAppearanceChange={handleAppearanceChange}
          defaultSlots={{ primary: true, inspector: true }}
          className="h-full min-h-0"
        >
          <Sidebar
            slot="primary"
            resizable
            onWidthChange={setSidebarWidthPx}
            mobileItems={mobileItems}
            mobileOverflowItems={mobileOverflow}
            mobileActions={mobileWithAction ? quickActions : undefined}
            mobileTabCount={mobileTabCount}
            onPointerLeave={() => {
              if (appearance.design === "flyout" || appearance.hoverMode === "flyout") {
                scheduleFlyoutClose();
              }
            }}
          >
            {hasSection("header") ? (
              <SidebarHeader>
                {headerKind === "workspace" ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2.5 rounded-(--nav-radius) px-1.5 py-1 text-left transition-colors outline-none hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                      >
                        {(() => {
                          const ws = WORKSPACES.find((w) => w.id === workspaceId) ?? WORKSPACES[0];
                          return (
                            <>
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                                {ws.code}
                              </span>
                              <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                                <span className="block truncate text-sm leading-tight font-semibold">{ws.name}</span>
                                <span className="block truncate text-xs opacity-65">{ws.plan}</span>
                              </span>
                              <ChevronDown className="size-3.5 shrink-0 opacity-60 group-data-[collapsible=icon]:hidden" />
                            </>
                          );
                        })()}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-52">
                      {WORKSPACES.map((ws) => (
                        <DropdownMenuItem key={ws.id} onSelect={() => setWorkspaceId(ws.id)}>
                          <span className="flex size-5 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-semibold">
                            {ws.code}
                          </span>
                          <span className="flex-1 truncate">{ws.name}</span>
                          {workspaceId === ws.id ? <Check className="size-3.5 text-primary" /> : null}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : headerKind === "brand" ? (
                  <div className="flex items-center gap-2.5 px-1.5 py-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                      BU
                    </span>
                    <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                      <p className="truncate text-sm leading-tight font-semibold">Bibz Labs</p>
                      <p className="truncate text-xs opacity-65">Pro plan</p>
                    </div>
                  </div>
                ) : headerKind === "actions" ? (
                  <div className="flex items-center justify-between gap-1 px-1 py-0.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-0">
                    <Button
                      size="xs"
                      variant="secondary"
                      className="flex-1 gap-1 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:px-0"
                    >
                      <Plus className="size-3.5" />
                      <span className="group-data-[collapsible=icon]:hidden">New</span>
                    </Button>
                    <Button size="icon-xs" variant="ghost" aria-label="Search">
                      <Search />
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Notifications"
                      className="group-data-[collapsible=icon]:hidden"
                    >
                      <Bell />
                    </Button>
                  </div>
                ) : headerKind === "cta" ? (
                  <div className="flex flex-col gap-1.5 px-1 py-0.5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-[11px] font-bold text-primary-foreground">
                        BU
                      </span>
                      <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
                        Bibz UI
                      </span>
                    </div>
                    <Button
                      size="xs"
                      className="w-full gap-1.5 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:px-0"
                    >
                      <Plus className="size-3.5" />
                      <span className="group-data-[collapsible=icon]:hidden">Create project</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-1">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">
                      BU
                    </span>
                  </div>
                )}
                {hasSection("search") ? <SidebarInput placeholder="Quick jump…" aria-label="Quick jump" /> : null}
              </SidebarHeader>
            ) : null}

            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>Workspace</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {NAV_ITEMS.map((item, idx) => (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={active === item.id}
                          tooltip={item.title}
                          onPointerEnter={() => {
                            if (appearance.design === "flyout" || appearance.hoverMode === "flyout") {
                              openFlyout(flyoutKeys[idx % flyoutKeys.length] ?? "workspace");
                            }
                          }}
                          onClick={() => {
                            setActive(item.id);
                          }}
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

              {hasSection("branched") ? (
                <SidebarGroup>
                  <SidebarGroupLabel>Projects</SidebarGroupLabel>
                  <SidebarGroupAction title="New project" aria-label="New project">
                    <Plus />
                  </SidebarGroupAction>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          tooltip="Repositories"
                          aria-expanded={reposOpen}
                          onClick={() => setReposOpen((v) => !v)}
                        >
                          <Folder />
                          <span className="flex-1 truncate">Repositories</span>
                          <ChevronRight
                            className={cn(
                              "ml-auto size-3.5 shrink-0 opacity-60 transition-transform duration-base ease-enter group-data-[collapsible=icon]:hidden",
                              reposOpen && "rotate-90 opacity-100",
                            )}
                          />
                        </SidebarMenuButton>
                        {reposOpen ? (
                          <SidebarMenuSub>
                            {BRANCH_ITEMS.map((sub) => (
                              <SidebarMenuSubItem key={sub.id}>
                                <SidebarMenuSubButton
                                  href={`#${sub.id}`}
                                  isActive={active === sub.id}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setActive(sub.id);
                                  }}
                                >
                                  <span>{sub.label}</span>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        ) : null}
                      </SidebarMenuItem>
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              ) : null}
            </SidebarContent>

            {hasSection("footer") ? (
              <SidebarFooter>
                <SidebarSeparator />
                <div className="flex items-center gap-2.5 px-1.5 py-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
                  <Avatar size="sm">
                    <AvatarFallback>NR</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                    <p className="truncate text-xs leading-tight font-medium">Nadia Rahman</p>
                    <p className="truncate text-[11px] opacity-60">nadia@bibz.dev</p>
                  </div>
                </div>
              </SidebarFooter>
            ) : null}

            <SidebarRail />

            <SidebarFlyout
              open={showFlyout}
              contentKey={flyoutKey ?? undefined}
              aria-label={activeFlyout ? `${activeFlyout.title} navigation` : "Section navigation"}
              onPointerEnter={cancelFlyoutClose}
              onPointerLeave={scheduleFlyoutClose}
              onOpenChange={(o) => !o && setFlyoutKey(null)}
            >
              {activeFlyout ? (
                <>
                  <SidebarFlyoutHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">{activeFlyout.title}</p>
                        <p className="text-xs text-muted-foreground">{activeFlyout.subtitle}</p>
                      </div>
                      <Button variant="ghost" size="xs" onClick={() => setFlyoutKey(null)}>
                        Close
                      </Button>
                    </div>
                    <Button size="sm" className="mt-1 w-full justify-between">
                      <span>{activeFlyout.cta}</span>
                      <Plus className="size-3.5" />
                    </Button>
                  </SidebarFlyoutHeader>
                  <div className="flex-1 overflow-y-auto py-1">
                    <SidebarFlyoutSection label="Pages">
                      {activeFlyout.pages.map((p) => (
                        <SidebarFlyoutItem
                          key={p.id}
                          icon={<p.icon />}
                          title={p.title}
                          description={p.description}
                          active={active === p.id}
                          onClick={() => setActive(p.id)}
                        />
                      ))}
                    </SidebarFlyoutSection>
                    <SidebarFlyoutSection label="Recent">
                      {activeFlyout.recent.map((r) => (
                        <SidebarFlyoutItem
                          key={r.id}
                          icon={<FileText />}
                          title={r.title}
                          description={r.description}
                          onClick={() => setActive(r.id)}
                        />
                      ))}
                    </SidebarFlyoutSection>
                  </div>
                  <SidebarFlyoutFooter>
                    <span>Jump to a section</span>
                    <Badge variant="outline">1 to 5</Badge>
                  </SidebarFlyoutFooter>
                </>
              ) : null}
            </SidebarFlyout>
          </Sidebar>

          <SidebarInset className="overflow-y-auto" onClick={() => showFlyout && setFlyoutKey(null)}>
            <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line px-3">
              <div className="flex min-w-0 items-center gap-2">
                <SidebarTriggerGroup />
                <span className="truncate text-sm font-medium capitalize">{active.replace("branch-", "")}</span>
                <Badge variant="secondary" className="hidden sm:inline-flex">
                  {appearance.design}
                </Badge>
                {sidebarWidthPx && !mobilePreview ? (
                  <Badge variant="outline" className="hidden font-mono text-[10px] sm:inline-flex">
                    {sidebarWidthPx}px
                  </Badge>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                <div role="group" aria-label="Preview viewport" className="flex items-center gap-1">
                  <Button
                    size="icon-xs"
                    variant={!mobilePreview ? "secondary" : "ghost"}
                    aria-label="Desktop viewport"
                    aria-pressed={!mobilePreview}
                    onClick={() => setMobilePreview(false)}
                  >
                    <Monitor />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant={mobilePreview ? "secondary" : "ghost"}
                    aria-label="Mobile viewport"
                    aria-pressed={mobilePreview}
                    onClick={() => setMobilePreview(true)}
                  >
                    <Smartphone />
                  </Button>
                </div>
                {hasSection("inspector") && !mobilePreview ? <SidebarTrigger slot="inspector" /> : null}
              </div>
            </header>

            <div className="flex flex-1 flex-col gap-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Sidebar Composer & Appearance</h2>
                  <p className="text-xs text-muted-foreground">
                    Test every design preset, shell framing, hover behavior, mobile dock mode, and section live.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-(--card-radius) border border-line bg-surface-raised p-3 text-xs">
                <span className="mr-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Header slot
                </span>
                {HEADER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={headerKind === opt.id}
                    onClick={() => setHeaderKind(opt.id)}
                    className={cn(
                      "rounded-(--button-radius) border px-2 py-0.5 font-medium transition-colors",
                      headerKind === opt.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
                <span className="ml-auto hidden text-[11px] text-muted-foreground lg:inline">
                  Drag the sidebar edge to resize
                </span>
              </div>

              <SidebarCustomizer
                sections={sections}
                onToggleSection={toggleSection}
                onReorderSection={reorderSection}
              />

              {mobilePreview && appearance.mobileMode !== "sheet" ? (
                <div className="flex flex-wrap items-center gap-1.5 rounded-(--card-radius) border border-line bg-surface-raised p-3 text-xs">
                  <span className="mr-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    Bar layout
                  </span>
                  <button
                    type="button"
                    aria-pressed={mobileWithAction}
                    onClick={() => setMobileWithAction((v) => !v)}
                    className={cn(
                      "rounded-(--button-radius) border px-2 py-0.5 font-medium transition-colors",
                      mobileWithAction
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Center button: {mobileWithAction ? "On" : "Off"}
                  </button>
                  {!mobileWithAction ? (
                    <button
                      type="button"
                      onClick={() => setMobileTabCount((n) => (n === 4 ? 5 : 4))}
                      className="rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-medium text-muted-foreground hover:text-foreground"
                    >
                      Tabs: {mobileTabCount}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </SidebarInset>

          {hasSection("inspector") ? (
            <Sidebar slot="inspector" side="right" width="13.5rem" collapsible="offcanvas" variant="sidebar">
              <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
                <p className="text-xs font-semibold tracking-wide uppercase">Inspector</p>
              </SidebarHeader>
              <SidebarContent className="p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">Selected view</p>
                <p className="capitalize">{active.replace("branch-", "")}</p>
                <SidebarSeparator className="mx-0 my-2" />
                <p className="font-medium text-foreground">Active preset</p>
                <p>
                  {appearance.design} · {appearance.variant} · {appearance.collapsible}
                </p>
              </SidebarContent>
            </Sidebar>
          ) : null}
        </SidebarProvider>
      </div>
    </div>
  );
}

/* ── Dedicated Variant Showcases ─────────────────────────────────────────── */

function OrganicRailVariant() {
  const [active, setActive] = React.useState("team");
  const items = [
    { id: "projects", title: "Projects", icon: Folder },
    { id: "home", title: "Home", icon: Home },
    { id: "calendar", title: "Schedule", icon: Calendar },
    { id: "analytics", title: "Analytics", icon: BarChart3 },
    { id: "team", title: "Team", icon: Users },
    { id: "messages", title: "Messages", icon: MessageSquare },
    { id: "settings", title: "Settings", icon: Settings },
  ];

  return (
    <div className="h-[460px] w-full overflow-hidden rounded-2xl border border-line bg-background">
      <SidebarProvider contained disableShortcut defaultOpen={false} className="h-full min-h-0">
        <Sidebar design="organic" collapsible="icon" variant="floating">
          <SidebarHeader className="pt-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-background text-xs font-bold text-foreground">
              bz
            </span>
          </SidebarHeader>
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
          <SidebarFooter className="pb-2">
            <Avatar size="sm">
              <AvatarFallback>CD</AvatarFallback>
            </Avatar>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="p-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <h3 className="text-sm font-semibold">Organic capsule rail</h3>
          </div>
          <p className="mt-2 max-w-md text-xs text-muted-foreground">
            Click icons in the capsule rail to watch the organic SVG bulge glide smoothly to cradle the active disc.
            Toggle the sidebar button to expand it into a rounded inverse capsule.
          </p>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

function FlyoutRailVariant() {
  const [section, setSection] = React.useState<FlyoutKey>("customers");
  const [flyoutOpen, setFlyoutOpen] = React.useState(true);
  const [page, setPage] = React.useState("support");
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = FLYOUT_SECTIONS[section];

  React.useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const enterSection = (key: FlyoutKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSection(key);
    setFlyoutOpen(true);
  };
  const keepOpen = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const leaveArea = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setFlyoutOpen(false), 180);
  };

  return (
    <div className="h-[520px] w-full overflow-hidden rounded-2xl border border-line bg-surface-sunken/40">
      <SidebarProvider contained disableShortcut defaultOpen={false} className="h-full min-h-0">
        <Sidebar design="flyout" collapsible="icon" variant="floating" onPointerLeave={leaveArea}>
          <SidebarHeader>
            <span className="flex size-9 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
              bz
            </span>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                {(
                  [
                    { key: "workspace", label: "Workspace", icon: Home },
                    { key: "analytics", label: "Analytics", icon: BarChart3 },
                    { key: "customers", label: "Customers", icon: Users, badge: 4 },
                  ] as const
                ).map((item) => (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      isActive={section === item.key && flyoutOpen}
                      tooltip={item.label}
                      onPointerEnter={() => enterSection(item.key)}
                      onClick={() => enterSection(item.key)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {"badge" in item && item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <Avatar size="sm">
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
          </SidebarFooter>

          <SidebarFlyout
            open={flyoutOpen}
            contentKey={section}
            aria-label={`${current.title} navigation`}
            onPointerEnter={keepOpen}
            onPointerLeave={leaveArea}
            onOpenChange={setFlyoutOpen}
          >
            <SidebarFlyoutHeader>
              <p className="text-base font-semibold">{current.title}</p>
              <p className="text-xs text-muted-foreground">{current.subtitle}</p>
              <Button size="sm" className="mt-2 w-full justify-between">
                <span>{current.cta}</span>
                <Plus className="size-3.5" />
              </Button>
            </SidebarFlyoutHeader>
            <div className="flex-1 overflow-y-auto py-1">
              <SidebarFlyoutSection label="Pages">
                {current.pages.map((p) => (
                  <SidebarFlyoutItem
                    key={p.id}
                    icon={<p.icon />}
                    title={p.title}
                    description={p.description}
                    active={page === p.id}
                    onClick={() => setPage(p.id)}
                  />
                ))}
              </SidebarFlyoutSection>
              <SidebarFlyoutSection label="Recent">
                {current.recent.map((r) => (
                  <SidebarFlyoutItem
                    key={r.id}
                    icon={<Users />}
                    title={r.title}
                    description={r.description}
                    onClick={() => setPage(r.id)}
                  />
                ))}
              </SidebarFlyoutSection>
            </div>
            <SidebarFlyoutFooter>
              <span>Jump to a section</span>
              <span className="rounded-md border border-line bg-background px-1.5 py-0.5 font-mono text-[11px]">
                1 to 5
              </span>
            </SidebarFlyoutFooter>
          </SidebarFlyout>
        </Sidebar>
        <SidebarInset className="bg-transparent p-6">
          <div className="ml-auto max-w-xs rounded-xl border border-line bg-background p-4 text-xs text-muted-foreground">
            Active flyout page: <strong className="text-foreground capitalize">{page}</strong>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

function BentoHoverVariant() {
  const [active, setActive] = React.useState("branch-ds");

  return (
    <div className="h-[460px] w-full overflow-hidden rounded-2xl border border-line bg-background">
      <SidebarProvider contained disableShortcut defaultOpen={false} className="h-full min-h-0">
        <Sidebar design="bento" variant="floating" collapsible="icon" hoverMode="expand">
          <SidebarHeader className="px-3 py-2.5">
            <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
              <Sparkles className="size-4 shrink-0 text-primary" />
              <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
                Bento Hover-expand
              </span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Repositories</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarBranch defaultOpen>
                  <SidebarBranchTrigger icon={<Folder />} tooltip="Repositories">
                    Repositories
                  </SidebarBranchTrigger>
                  <SidebarBranchContent>
                    {BRANCH_ITEMS.map((item) => (
                      <SidebarBranchItem
                        key={item.id}
                        active={active === item.id}
                        badge={item.badge}
                        onClick={() => setActive(item.id)}
                      >
                        {item.label}
                      </SidebarBranchItem>
                    ))}
                  </SidebarBranchContent>
                </SidebarBranch>
              </SidebarMenu>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={active === "settings"}
                    tooltip="Settings"
                    onClick={() => setActive("settings")}
                  >
                    <Settings />
                    <span>Settings</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="p-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <h3 className="text-sm font-semibold">Bento cards + hover-expand + branched menus</h3>
          </div>
          <p className="mt-2 max-w-md text-xs text-muted-foreground">
            Starts collapsed to stacked icon cards. Hover the rail to smoothly expand into modular bento sections with
            elevated active pills, or toggle to pin and drag the right edge to resize.
          </p>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

const MAIL_THREADS = [
  {
    id: "m1",
    from: "Inès Moreau",
    subject: "Design review notes",
    preview: "Loved the organic sidebar bulge…",
    time: "09:42",
    unread: true,
  },
  {
    id: "m2",
    from: "Hugo Bernard",
    subject: "Release 4.3 checklist",
    preview: "All registry checks are green.",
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

function MultiSidebarMailVariant() {
  const [mailbox, setMailbox] = React.useState("inbox");
  const [threadId, setThreadId] = React.useState("m1");
  const selected = MAIL_THREADS.find((t) => t.id === threadId) ?? MAIL_THREADS[0]!;

  return (
    <div className="h-[480px] w-full overflow-hidden rounded-2xl border border-line bg-background">
      <SidebarProvider
        contained
        disableShortcut
        defaultSlots={{ primary: false, secondary: true, inspector: true }}
        className="h-full min-h-0"
      >
        {/* Left Primary: compact mailbox rail */}
        <Sidebar slot="primary" side="left" collapsible="icon" variant="sidebar">
          <SidebarHeader className="items-center pt-3">
            <Mail className="size-4 text-primary" />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                {[
                  { id: "inbox", title: "Inbox", icon: Inbox, badge: 2 },
                  { id: "starred", title: "Starred", icon: Star },
                  { id: "sent", title: "Sent", icon: Send },
                  { id: "archive", title: "Archive", icon: Archive },
                  { id: "trash", title: "Trash", icon: Trash2 },
                ].map((box) => (
                  <SidebarMenuItem key={box.id}>
                    <SidebarMenuButton
                      isActive={mailbox === box.id}
                      tooltip={box.title}
                      onClick={() => setMailbox(box.id)}
                    >
                      <box.icon />
                      <span>{box.title}</span>
                    </SidebarMenuButton>
                    {box.badge ? <SidebarMenuBadge>{box.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        {/* Left Secondary: thread list */}
        <Sidebar slot="secondary" side="left" width="14.5rem" collapsible="offcanvas" variant="sidebar">
          <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold capitalize">{mailbox}</span>
              <Badge variant="secondary">{MAIL_THREADS.length}</Badge>
            </div>
            <SidebarInput placeholder="Filter mail…" aria-label="Filter mail" />
          </SidebarHeader>
          <SidebarContent className="gap-0 divide-y divide-sidebar-border/60">
            {MAIL_THREADS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThreadId(t.id)}
                className={cn(
                  "flex flex-col gap-0.5 px-3 py-2.5 text-left transition-colors hover:bg-sidebar-accent/60",
                  threadId === t.id && "bg-sidebar-accent",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("truncate text-xs", t.unread ? "font-semibold" : "font-medium")}>{t.from}</span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{t.time}</span>
                </div>
                <span className="truncate text-xs font-medium text-foreground">{t.subject}</span>
                <span className="truncate text-[11px] text-muted-foreground">{t.preview}</span>
              </button>
            ))}
          </SidebarContent>
        </Sidebar>

        {/* Main email pane */}
        <SidebarInset>
          <header className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3">
            <div className="flex items-center gap-1.5">
              <SidebarTrigger slot="primary" />
              <SidebarTrigger slot="secondary" />
              <span className="ml-1 truncate text-xs font-semibold">{selected.subject}</span>
            </div>
            <SidebarTrigger slot="inspector" />
          </header>
          <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{selected.from}</p>
                <p className="text-xs text-muted-foreground">to me · {selected.time}</p>
              </div>
              <Badge variant="outline">{mailbox}</Badge>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {selected.preview} Three independent sidebar slots are active here: primary left rail, secondary left
              thread list, and right contact inspector — each controlled via its own slot trigger.
            </p>
          </div>
        </SidebarInset>

        {/* Right Inspector */}
        <Sidebar slot="inspector" side="right" width="12.5rem" collapsible="offcanvas" variant="sidebar">
          <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <User className="size-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold">Contact</span>
            </div>
          </SidebarHeader>
          <SidebarContent className="p-3 text-xs">
            <p className="font-medium text-foreground">{selected.from}</p>
            <p className="text-muted-foreground">Product Design</p>
            <SidebarSeparator className="mx-0 my-2" />
            <p className="text-[11px] text-muted-foreground">3 shared threads · 2 attachments</p>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    </div>
  );
}

function MobileDockModeVariant() {
  const [active, setActive] = React.useState("overview");
  const [mode, setMode] = React.useState<SidebarMobileMode>("floating-dock");
  const [withAction, setWithAction] = React.useState(true);
  const [tabCount, setTabCount] = React.useState<4 | 5>(4);

  const modes: { id: SidebarMobileMode; label: string }[] = [
    { id: "floating-dock", label: "Floating" },
    { id: "dock", label: "Dock" },
    { id: "pill-dock", label: "Pill" },
    { id: "tab-bar", label: "Tab bar" },
    { id: "glass-island", label: "Island" },
    { id: "sheet", label: "Sheet" },
  ];

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="flex flex-wrap items-center justify-center gap-1">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              "rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors",
              mode === m.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-line bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
        {mode !== "sheet" ? (
          <>
            <button
              type="button"
              aria-pressed={withAction}
              onClick={() => setWithAction((v) => !v)}
              className={cn(
                "ml-1 rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors",
                withAction
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-line bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              Center FAB: {withAction ? "On" : "Off"}
            </button>
            {!withAction ? (
              <button
                type="button"
                onClick={() => setTabCount((n) => (n === 4 ? 5 : 4))}
                className="rounded-(--button-radius) border border-line bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {tabCount} tabs
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="mx-auto h-[450px] w-full max-w-[360px] overflow-hidden rounded-[2.25rem] border-2 border-line bg-background shadow-raised">
        <SidebarProvider contained disableShortcut forceMobile className="h-full min-h-0">
          <Sidebar
            mobileMode={mode}
            mobileTabCount={tabCount}
            mobileActions={
              withAction
                ? [
                    { id: "msg", label: "Message", icon: MessageSquare, onSelect: () => setActive("inbox") },
                    { id: "ai", label: "Ask AI", icon: Sparkles, onSelect: () => setActive("overview") },
                    { id: "send", label: "Deploy", icon: Rocket, onSelect: () => setActive("deployments") },
                  ]
                : undefined
            }
          >
            <SidebarHeader className="px-4 py-3 font-semibold">Full mobile menu</SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>All pages</SidebarGroupLabel>
                <SidebarMenu>
                  {NAV_ITEMS.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton isActive={active === item.id} onClick={() => setActive(item.id)}>
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                      {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                    </SidebarMenuItem>
                  ))}
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive={active === "search"} onClick={() => setActive("search")}>
                      <Search />
                      <span>Search</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive={active === "settings"} onClick={() => setActive("settings")}>
                      <Settings />
                      <span>Settings</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <SidebarInset className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold capitalize">{active}</span>
              <SidebarTrigger />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {mode === "sheet"
                ? "Drag from the left edge (or tap the menu button) to slide out the draggable mobile sheet drawer."
                : "Swipe up on the bottom bar (or tap the grip) to reveal overflow pages + Full menu underneath. No '...' button needed."}
            </p>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </div>
  );
}

export const variants = {
  "Organic capsule rail": OrganicRailVariant,
  "Flyout rail panel": FlyoutRailVariant,
  "Bento hover-expand": BentoHoverVariant,
  "Multi-sidebar (Mail)": MultiSidebarMailVariant,
  "Mobile bottom dock": MobileDockModeVariant,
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
