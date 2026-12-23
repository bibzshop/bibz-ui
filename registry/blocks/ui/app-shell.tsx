"use client";
/**
 * App shell — a finished application frame: the library's `sidebar` (a
 * `workspace-switcher` on top, navigation with counts and projects, a
 * `user-menu` at the bottom, folding to icons), a top bar (sidebar toggle,
 * breadcrumb, a button that opens the `command` palette, also on ⌘K, the
 * `notification-center`) and a content area with a small home page (three
 * figures, tasks due, recent activity). The fixtures at the top are
 * the only data; pass your own page as `children` and your navigation as
 * `nav`.
 *
 *   <AppShell user={me} workspaces={spaces} nav={NAV} active="inbox"
 *     breadcrumb={["Projects", "Q1 planning"]} theme={mode} onThemeChange={setMode}
 *     onNavigate={(id) => navigate(`/${id}`)} onSignOut={signOut}>
 *     <MyPage />
 *   </AppShell>
 *
 * `contained` keeps the sidebar inside the shell's box instead of the viewport
 * (a preview, a dialog, a docs page). `sidebarAppearance` sets the sidebar's
 * design and modes; the toggle and its separator hide when it cannot fold.
 */
import * as React from "react";

import { type ActivityEvent, ActivityFeed } from "@/registry/base/ui/activity-feed";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/base/ui/breadcrumb";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/registry/base/ui/command";
import { KbdShortcut } from "@/registry/base/ui/kbd";
import { Separator } from "@/registry/base/ui/separator";
import {
  Sidebar,
  type SidebarAppearance,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  SidebarTriggerGroup,
} from "@/registry/base/ui/sidebar";
import {
  BarChart3,
  CircleHelp,
  FileText,
  Home,
  Inbox,
  ListTodo,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  UserPlus,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { type Notification, NotificationCenter } from "@/registry/data/ui/notification-center";
import { UserMenu, type UserMenuTheme, type UserMenuUser } from "@/registry/patterns/ui/user-menu";
import { type Workspace, type WorkspaceInvitation, WorkspaceSwitcher } from "@/registry/patterns/ui/workspace-switcher";

// ── Data ────────────────────────────────────────────────────────────────────

export interface AppShellNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export interface AppShellProject {
  id: string;
  name: string;
  /** A chart colour index (1–5) for the project's dot. */
  tone?: 1 | 2 | 3 | 4 | 5;
}

const USER: UserMenuUser = { name: "Camille Durand", email: "camille@halden.io" };

const WORKSPACES: Workspace[] = [
  { id: "halden", name: "Halden", kind: "team", plan: "Team, 8 members" },
  { id: "halden-labs", name: "Halden Labs", kind: "team", plan: "Business, 23 members" },
  { id: "personal", name: "Camille Durand", kind: "personal" },
];

const INVITATIONS: WorkspaceInvitation[] = [
  { id: "inv-1", name: "Northfield Studio", from: "Yann Lefèvre", role: "editor" },
];

const NAV: AppShellNavItem[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "inbox", label: "Inbox", icon: Inbox, badge: 4 },
  { id: "tasks", label: "My tasks", icon: ListTodo, badge: 12 },
  { id: "docs", label: "Documents", icon: FileText },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const PROJECTS: AppShellProject[] = [
  { id: "q1", name: "Q1 planning", tone: 1 },
  { id: "mobile", name: "Mobile relaunch", tone: 2 },
  { id: "pricing", name: "Pricing study", tone: 4 },
];

const NOW = new Date("2026-12-09T10:30:00");

const NOTIFICATIONS: Notification[] = [
  {
    id: "n1",
    title: "Inès Moreau mentioned you",
    body: "“@Camille can you confirm the launch date in the Q1 plan?”",
    createdAt: "2026-12-09T09:58:00",
    read: false,
    actor: { name: "Inès Moreau" },
  },
  {
    id: "n2",
    title: "Review requested: Pricing page copy",
    body: "Hugo Bernard asked for your review, due Friday.",
    createdAt: "2026-12-09T08:12:00",
    read: false,
    actor: { name: "Hugo Bernard" },
    level: "warning",
  },
  {
    id: "n3",
    title: "Mobile relaunch moved to “In review”",
    createdAt: "2026-12-08T17:40:00",
    read: true,
    level: "success",
  },
];

const TASKS = [
  { id: "t1", title: "Confirm the Q1 launch date with Sales", due: "Today", urgent: true },
  { id: "t2", title: "Review the pricing page copy", due: "Fri" },
  { id: "t3", title: "Write release notes for 4.2", due: "Mon" },
  { id: "t4", title: "Prepare the board update deck", due: "Wed", done: true },
];

const ACTIVITY: ActivityEvent[] = [
  {
    id: "a1",
    title: (
      <>
        <strong className="font-medium">Inès Moreau</strong> commented on{" "}
        <strong className="font-medium">Q1 plan</strong>
      </>
    ),
    time: "2026-12-09T09:58:00",
    avatar: (
      <Avatar size="sm">
        <AvatarFallback>IM</AvatarFallback>
      </Avatar>
    ),
  },
  {
    id: "a2",
    title: (
      <>
        <strong className="font-medium">Hugo Bernard</strong> published{" "}
        <strong className="font-medium">Pricing v3</strong>
      </>
    ),
    time: "2026-12-09T08:05:00",
    avatar: (
      <Avatar size="sm">
        <AvatarFallback>HB</AvatarFallback>
      </Avatar>
    ),
  },
  { id: "a3", title: "Mobile relaunch moved to In review", time: "2026-12-08T17:40:00", tone: "success" },
];

// ── Presentation ────────────────────────────────────────────────────────────

const SHELL_SIDEBAR: Partial<SidebarAppearance> = { collapsible: "icon" };

export interface AppShellProps {
  user?: UserMenuUser;
  workspaces?: Workspace[];
  workspace?: string;
  onWorkspaceChange?: (id: string) => void;
  invitations?: WorkspaceInvitation[];
  onCreateWorkspace?: (name: string) => unknown;
  nav?: AppShellNavItem[];
  projects?: AppShellProject[];
  /** The active nav item or project id. */
  active?: string;
  onNavigate?: (id: string) => void;
  /** The page's path, last item current. Default: the active item's label. */
  breadcrumb?: string[];
  notifications?: Notification[];
  theme?: UserMenuTheme;
  onThemeChange?: (theme: UserMenuTheme) => void;
  onSignOut?: () => void;
  /** Keep the sidebar inside the shell's box rather than the viewport. */
  contained?: boolean;
  /** The sidebar's design, collapse mode, hover and mobile modes (controlled). Default: folds to icons. */
  sidebarAppearance?: Partial<SidebarAppearance>;
  onSidebarAppearanceChange?: (appearance: SidebarAppearance) => void;
  /** Visual material & interaction effect applied to cards and panels in the shell. */
  effect?: EffectProp;
  /** The page. Default: the home page below. */
  children?: React.ReactNode;
  className?: string;
}

export function AppShell({
  user = USER,
  workspaces = WORKSPACES,
  workspace,
  onWorkspaceChange,
  invitations = INVITATIONS,
  onCreateWorkspace = () => {},
  nav = NAV,
  projects = PROJECTS,
  active: activeProp,
  onNavigate,
  breadcrumb,
  notifications: notificationsProp = NOTIFICATIONS,
  theme: themeProp,
  onThemeChange,
  onSignOut = () => {},
  contained = false,
  sidebarAppearance,
  onSidebarAppearanceChange,
  effect,
  children,
  className,
}: AppShellProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const [innerActive, setInnerActive] = React.useState(nav[0]?.id ?? "");
  const active = activeProp ?? innerActive;
  const navigate = (id: string) => {
    if (activeProp === undefined) setInnerActive(id);
    onNavigate?.(id);
  };
  const [innerTheme, setInnerTheme] = React.useState<UserMenuTheme>("light");
  const theme = themeProp ?? innerTheme;
  const setTheme = (next: UserMenuTheme) => {
    if (themeProp === undefined) setInnerTheme(next);
    onThemeChange?.(next);
  };
  const [notifications, setNotifications] = React.useState(notificationsProp);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.defaultPrevented) return;
      event.preventDefault();
      setPaletteOpen((open) => !open);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const current = [...nav, ...projects.map((p) => ({ id: p.id, label: p.name }))].find((i) => i.id === active);
  const trail = breadcrumb ?? (current ? [current.label] : []);
  const markRead = (ids: string[]) =>
    setNotifications((all) => all.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));

  return (
    <SidebarProvider
      contained={contained}
      defaultAppearance={SHELL_SIDEBAR}
      appearance={sidebarAppearance}
      onAppearanceChange={onSidebarAppearanceChange}
      data-slot="app-shell"
      data-effect={scopedEffect}
      className={cn(contained && "relative h-full min-h-0 overflow-hidden", className)}
    >
      <Sidebar>
        <SidebarHeader>
          <WorkspaceSwitcher
            workspaces={workspaces}
            value={workspace}
            onValueChange={onWorkspaceChange}
            invitations={invitations}
            onCreate={onCreateWorkspace}
          />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {nav.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={item.id === active}
                    tooltip={item.label}
                    aria-current={item.id === active ? "page" : undefined}
                    onClick={() => navigate(item.id)}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupAction title="New project">
              <Plus />
              <span className="sr-only">New project</span>
            </SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                {projects.map((p) => (
                  <SidebarMenuItem key={p.id}>
                    <SidebarMenuButton
                      isActive={p.id === active}
                      tooltip={p.name}
                      aria-current={p.id === active ? "page" : undefined}
                      onClick={() => navigate(p.id)}
                    >
                      <span className="flex size-4 items-center justify-center" aria-hidden>
                        <span className="size-2 rounded-full" style={{ background: `var(--chart-${p.tone ?? 1})` }} />
                      </span>
                      <span>{p.name}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Help and docs">
                <CircleHelp />
                <span>Help and docs</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <UserMenu
                user={user}
                trigger="row"
                align="start"
                theme={theme}
                onThemeChange={setTheme}
                onProfile={() => navigate("profile")}
                onSettings={() => navigate("settings")}
                onSignOut={onSignOut}
              />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header
          data-slot="app-shell-header"
          className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4"
        >
          <SidebarTriggerGroup>
            <SidebarTrigger className="-ms-1" />
            <Separator orientation="vertical" className="me-1 data-[orientation=vertical]:h-4" />
          </SidebarTriggerGroup>
          <Breadcrumb className="min-w-0 flex-1">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden sm:inline-flex">
                <BreadcrumbLink
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(nav[0]?.id ?? "");
                  }}
                >
                  {workspaces.find((w) => w.id === workspace)?.name ?? workspaces[0]?.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              {trail.map((crumb, i) => (
                <React.Fragment key={`${crumb}-${i}`}>
                  <BreadcrumbSeparator className={i === 0 ? "hidden sm:block" : undefined} />
                  <BreadcrumbItem className="min-w-0">
                    {i === trail.length - 1 ? (
                      <BreadcrumbPage className="truncate">{crumb}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink href="#" className="truncate">
                        {crumb}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="w-48 justify-start font-normal text-muted-foreground max-md:hidden"
              onClick={() => setPaletteOpen(true)}
            >
              <Search aria-hidden />
              Search
              <KbdShortcut keys={["mod", "K"]} className="ms-auto" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search"
              className="md:hidden"
              onClick={() => setPaletteOpen(true)}
            >
              <Search />
            </Button>
            <NotificationCenter
              notifications={notifications}
              now={NOW}
              effect={effect}
              onMarkRead={markRead}
              onMarkUnread={(ids) =>
                setNotifications((all) => all.map((n) => (ids.includes(n.id) ? { ...n, read: false } : n)))
              }
              onMarkAllRead={() => markRead(notifications.map((n) => n.id))}
              onDismiss={(id) => setNotifications((all) => all.filter((n) => n.id !== id))}
            />
          </div>
        </header>
        <div data-slot="app-shell-content" className="min-h-0 flex-1 overflow-y-auto">
          {children ?? <HomePage user={user} effect={effect} />}
        </div>
      </SidebarInset>

      <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen} title="Search Fieldnote">
        <CommandInput placeholder="Search pages and commands…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Go to">
            {nav.map((item) => (
              <CommandItem
                key={item.id}
                onSelect={() => {
                  navigate(item.id);
                  setPaletteOpen(false);
                }}
              >
                <item.icon />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Recent pages">
            <CommandItem>
              <FileText />
              Q1 plan, launch milestones
            </CommandItem>
            <CommandItem>
              <FileText />
              Pricing page copy v3
            </CommandItem>
            <CommandItem>
              <FileText />
              Release notes 4.2 (draft)
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem>
              <Plus />
              New page
              <CommandShortcut>⌘N</CommandShortcut>
            </CommandItem>
            <CommandItem>
              <UserPlus />
              Invite people
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme(theme === "dark" ? "light" : "dark");
                setPaletteOpen(false);
              }}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
              Switch to {theme === "dark" ? "light" : "dark"} theme
            </CommandItem>
            <CommandItem
              onSelect={() => {
                navigate("settings");
                setPaletteOpen(false);
              }}
            >
              <Settings />
              Settings
              <CommandShortcut>⌘,</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}

const FIGURES = [
  { label: "Open tasks", value: "14", hint: "1 due today" },
  { label: "Reviews waiting", value: "5", hint: "Oldest 3 days" },
  { label: "Pages edited", value: "38", hint: "This week" },
];

/** The default content: a small home page. */
function HomePage({ user, effect }: { user: UserMenuUser; effect?: EffectProp }) {
  const [done, setDone] = React.useState<Record<string, boolean>>(
    Object.fromEntries(TASKS.map((t) => [t.id, Boolean(t.done)])),
  );
  return (
    <div
      data-slot="app-shell-home"
      {...effectProps(effect)}
      className={cn("@container/home mx-auto w-full max-w-5xl space-y-10 p-4 sm:p-8", effectClass(effect))}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="type-display text-2xl font-semibold tracking-tight text-balance">
            Good morning, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">One thing is due today.</p>
        </div>
        <Button size="sm" className="shrink-0">
          <Plus aria-hidden />
          New page
        </Button>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-line border-y border-line">
        {FIGURES.map((figure) => (
          <div key={figure.label} className="min-w-0 px-3 py-4 first:ps-0 last:pe-0 @xl/home:px-6">
            <dt className="text-xs text-pretty text-muted-foreground @xl/home:text-sm">{figure.label}</dt>
            <dd className="type-display mt-1.5 text-2xl font-semibold tracking-tight tabular-nums @xl/home:text-3xl">
              {figure.value}
            </dd>
            <dd className="mt-0.5 text-xs text-muted-foreground tabular-nums">{figure.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-x-12 gap-y-10 @3xl/home:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="app-shell-due" className="min-w-0 space-y-2">
          <h2 id="app-shell-due" className="text-sm font-semibold">
            Due this week
          </h2>
          <ul className="-mx-2">
            {TASKS.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 rounded-(--nav-radius) px-2 transition-colors duration-fast hover:bg-accent/50"
              >
                <Checkbox
                  id={`task-${task.id}`}
                  checked={done[task.id] ?? false}
                  onCheckedChange={(v) => setDone((d) => ({ ...d, [task.id]: v === true }))}
                />
                <label
                  htmlFor={`task-${task.id}`}
                  className={cn(
                    "min-w-0 flex-1 cursor-pointer truncate py-2.5 text-sm",
                    done[task.id] && "text-muted-foreground line-through",
                  )}
                >
                  {task.title}
                </label>
                <span
                  className={cn(
                    "shrink-0 text-xs tabular-nums",
                    task.urgent && !done[task.id] ? "font-medium text-destructive" : "text-muted-foreground",
                  )}
                >
                  {task.due}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="app-shell-activity" className="min-w-0 space-y-4">
          <h2 id="app-shell-activity" className="text-sm font-semibold">
            Lately
          </h2>
          <ActivityFeed events={ACTIVITY} variant="compact" locale="en-US" />
        </section>
      </div>
    </div>
  );
}
