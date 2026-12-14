"use client";

/**
 * PageShell — a reusable application page layout composing `PageHeader` (breadcrumb,
 * eyebrow, title, description, metadata strip, actions and bottom tabs), an optional
 * `EffectSurface` announcement banner slot, a search & filter toolbar with view switch,
 * a responsive main + optional aside rail, and built-in empty/content states.
 *
 *   <PageShell
 *     eyebrow="Platform"
 *     title="Deployments"
 *     description="Inspect active edge builds across regions."
 *     bannerEffect="grainient"
 *     aside={<SummaryRail />}
 *   >
 *     {content}
 *   </PageShell>
 */
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/base/ui/breadcrumb";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderBreadcrumb,
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderHeading,
  PageHeaderMeta,
  PageHeaderTabs,
  PageHeaderTitle,
} from "@/registry/base/ui/page-header";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Separator } from "@/registry/base/ui/separator";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  ArrowUpRight,
  Clock,
  Download,
  Filter,
  GitBranch,
  Globe,
  Inbox,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Server,
  Sparkles,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";

// ── Types ────────────────────────────────────────────────────────────────────

export interface PageShellTab {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

export interface PageShellItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly environment: "production" | "staging" | "preview";
  readonly status: StatusMarkStatus;
  readonly tab: string;
  readonly branch: string;
  readonly region: string;
  readonly updatedAt: string;
}

export interface PageShellProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Breadcrumb path segments; last item renders as the current page. */
  readonly breadcrumb?: readonly string[];
  readonly eyebrow?: React.ReactNode;
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  /** Primary & secondary actions placed on the right of the PageHeader. */
  readonly actions?: React.ReactNode;
  /** Optional metadata strip under the description. */
  readonly meta?: React.ReactNode;
  /** Bottom tab bar inside PageHeader. */
  readonly tabs?: readonly PageShellTab[];
  readonly activeTab?: string;
  readonly onTabChange?: (tabId: string) => void;
  /** Optional announcement banner rendered inside an EffectSurface. */
  readonly banner?: React.ReactNode;
  /** FX layer for the banner slot. Default `"none"`. */
  readonly bannerEffect?: EffectSurfaceKind;
  /** Optional search value (controlled) or leave undefined for internal state. */
  readonly search?: string;
  readonly onSearchChange?: (value: string) => void;
  readonly searchPlaceholder?: string;
  /** Optional custom toolbar slot replacing the default filter controls. */
  readonly toolbar?: React.ReactNode;
  /** Hide the filter/search toolbar completely. */
  readonly hideToolbar?: boolean;
  /** Optional aside rail content. Pass `null` to omit the aside rail. */
  readonly aside?: React.ReactNode;
  /** Side where the aside rail sits on wide containers. Default `"right"`. */
  readonly asidePosition?: "left" | "right";
  /** Force the empty state even when default fixtures exist. */
  readonly empty?: boolean;
  readonly emptyTitle?: React.ReactNode;
  readonly emptyDescription?: React.ReactNode;
  readonly emptyAction?: React.ReactNode;
  /** Default sample items rendered when `children` is omitted. */
  readonly items?: readonly PageShellItem[];
  /** Visual material & interaction effect applied to cards and panels in the page shell. */
  readonly effect?: EffectProp;
  readonly children?: React.ReactNode;
}

// ── Default Fixtures ─────────────────────────────────────────────────────────

const DEFAULT_TABS: readonly PageShellTab[] = [
  { id: "all", label: "All builds", count: 6 },
  { id: "active", label: "Active", count: 4 },
  { id: "failed", label: "Failed", count: 1 },
  { id: "archived", label: "Archived", count: 1 },
];

const DEFAULT_ITEMS: readonly PageShellItem[] = [
  {
    id: "dep-418",
    title: "edge-gateway@v7.4.2",
    summary: "Single-flight cache coalescing and regional surrogate invalidation.",
    environment: "production",
    status: "done",
    tab: "active",
    branch: "main",
    region: "eu-west-1",
    updatedAt: "4m ago",
  },
  {
    id: "dep-417",
    title: "billing-worker@v3.11.0",
    summary: "Streaming invoice PDF exporter with idempotent webhook retries.",
    environment: "production",
    status: "done",
    tab: "active",
    branch: "main",
    region: "us-east-1",
    updatedAt: "32m ago",
  },
  {
    id: "dep-416",
    title: "ai-router@canary-88",
    summary: "Canary rollout of low-latency model fallback routing across PoPs.",
    environment: "staging",
    status: "running",
    tab: "active",
    branch: "feat/model-failover",
    region: "eu-west-1",
    updatedAt: "Just now",
  },
  {
    id: "dep-415",
    title: "docs-search-index@pr-912",
    summary: "Rebuilt incremental vector index for API reference pages.",
    environment: "preview",
    status: "done",
    tab: "active",
    branch: "docs/vector-v2",
    region: "global",
    updatedAt: "2h ago",
  },
  {
    id: "dep-414",
    title: "analytics-ingest@v2.9.4",
    summary: "Schema migration timed out during partition swap on staging.",
    environment: "staging",
    status: "failed",
    tab: "failed",
    branch: "fix/partition-lock",
    region: "us-east-1",
    updatedAt: "5h ago",
  },
  {
    id: "dep-413",
    title: "legacy-webhooks@v1.8.0",
    summary: "Deprecated v1 signature verifier archived after customer migration.",
    environment: "production",
    status: "cancelled",
    tab: "archived",
    branch: "release/v1-sunset",
    region: "eu-west-1",
    updatedAt: "2d ago",
  },
];

const ENV_BADGE: Record<PageShellItem["environment"], "default" | "secondary" | "outline"> = {
  production: "default",
  staging: "secondary",
  preview: "outline",
};

// ── Component ────────────────────────────────────────────────────────────────

export function PageShell({
  breadcrumb = ["Workspace", "Platform", "Deployments"],
  eyebrow = "Infrastructure",
  title = "Edge Deployments",
  description = "Track live builds, regional rollouts, and verification checks across every environment.",
  actions,
  meta,
  tabs = DEFAULT_TABS,
  activeTab: activeTabProp,
  onTabChange,
  banner,
  bannerEffect = "none",
  search: searchProp,
  onSearchChange,
  searchPlaceholder = "Filter by service, branch, or region…",
  toolbar,
  hideToolbar = false,
  aside,
  asidePosition = "right",
  empty = false,
  emptyTitle = "No deployments match your filters",
  emptyDescription = "Try clearing your search query or switching to a different environment filter.",
  emptyAction,
  items = DEFAULT_ITEMS,
  effect,
  children,
  className,
  ...props
}: PageShellProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const [innerTab, setInnerTab] = React.useState(tabs[0]?.id ?? "all");
  const currentTab = activeTabProp ?? innerTab;
  const setTab = (next: string) => {
    if (activeTabProp === undefined) setInnerTab(next);
    onTabChange?.(next);
  };

  const [innerSearch, setInnerSearch] = React.useState("");
  const currentSearch = searchProp ?? innerSearch;
  const setSearch = (next: string) => {
    if (searchProp === undefined) setInnerSearch(next);
    onSearchChange?.(next);
  };

  const [envFilter, setEnvFilter] = React.useState<string>("all");
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");

  const filteredItems = React.useMemo(() => {
    const q = currentSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (currentTab !== "all" && item.tab !== currentTab) return false;
      if (envFilter !== "all" && item.environment !== envFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.branch.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });
  }, [items, currentTab, envFilter, currentSearch]);

  const hasActiveFilters = currentSearch.trim().length > 0 || envFilter !== "all" || currentTab !== "all";

  const resetFilters = () => {
    setSearch("");
    setEnvFilter("all");
    if (tabs[0]) setTab(tabs[0].id);
  };

  const defaultAside = (
    <div className="flex flex-col gap-4">
      <Card {...effectProps(effect)} className={effectClass(effect)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Cluster summary</CardTitle>
          <CardDescription>Live edge fleet snapshot</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Regions healthy</span>
            <span className="font-mono font-medium text-foreground">14 / 14</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Median cold start</span>
            <span className="font-mono font-medium text-foreground">18 ms</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Rollout policy</span>
            <Badge variant="outline" className="text-[11px]">
              10% canary
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card {...effectProps(effect)} className={effectClass(effect)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Quick links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1.5 text-xs">
          {["Edge worker logs", "Rollback runbook", "TLS certificate ledger"].map((label) => (
            <button
              key={label}
              type="button"
              className="flex items-center justify-between rounded-(--nav-radius) px-2 py-1.5 text-left text-muted-foreground transition-colors duration-base ease-standard hover:bg-accent hover:text-foreground"
            >
              <span>{label}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const resolvedAside = aside === undefined ? defaultAside : aside;
  const showEmpty = empty || (!children && filteredItems.length === 0);

  return (
    <div
      data-slot="page-shell"
      data-effect={scopedEffect}
      className={cn("@container/page flex min-h-full w-full flex-col bg-background text-foreground", className)}
      {...props}
    >
      {/* ── PageHeader ────────────────────────────────────────────────── */}
      <PageHeader>
        {breadcrumb.length > 0 && (
          <PageHeaderBreadcrumb>
            <Breadcrumb>
              <BreadcrumbList>
                {breadcrumb.map((segment, index) => (
                  <React.Fragment key={`${segment}-${index}`}>
                    {index > 0 && <BreadcrumbSeparator />}
                    <BreadcrumbItem>
                      {index === breadcrumb.length - 1 ? (
                        <BreadcrumbPage>{segment}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink href="#" onClick={(e) => e.preventDefault()}>
                          {segment}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </PageHeaderBreadcrumb>
        )}

        <PageHeaderHeading>
          <div className="flex min-w-0 flex-col gap-1.5">
            {eyebrow && <PageHeaderEyebrow>{eyebrow}</PageHeaderEyebrow>}
            {title && <PageHeaderTitle>{title}</PageHeaderTitle>}
            {description && <PageHeaderDescription>{description}</PageHeaderDescription>}
          </div>
          <PageHeaderActions>
            {actions ?? (
              <>
                <Button type="button" variant="outline" size="sm">
                  <Download className="size-3.5" />
                  Export
                </Button>
                <Button type="button" size="sm">
                  <Plus className="size-3.5" />
                  New deployment
                </Button>
              </>
            )}
          </PageHeaderActions>
        </PageHeaderHeading>

        <PageHeaderMeta>
          {meta ?? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="size-3.5" />
                14 edge regions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Server className="size-3.5" />
                Production SLA 99.98%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" />
                Synced 12s ago
              </span>
            </>
          )}
        </PageHeaderMeta>

        {tabs.length > 0 && (
          <PageHeaderTabs className="max-w-full overflow-x-auto">
            <Tabs value={currentTab} onValueChange={setTab}>
              <TabsList variant="line" className="w-max">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id} className="gap-1.5">
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <Badge variant="secondary" className="h-4 min-w-4 px-1 font-mono text-[10px] tabular-nums">
                        {tab.count}
                      </Badge>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </PageHeaderTabs>
        )}
      </PageHeader>

      {/* ── Body Container ────────────────────────────────────────────── */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        {/* Optional EffectSurface Banner */}
        {(banner || bannerEffect !== "none") && (
          <EffectSurface
            effect={bannerEffect}
            opacity={0.28}
            className="rounded-(--card-radius) border border-line bg-surface-raised surface-raised"
          >
            <div
              data-slot="page-shell-banner"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              {banner ?? (
                <>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/12 text-primary">
                      <Sparkles className="size-4" />
                    </span>
                    <div>
                      <p className="m-0 font-medium text-foreground">Zero-downtime canary routing enabled</p>
                      <p className="m-0 text-xs text-muted-foreground">
                        Automatic P99 latency guardrails now protect all EU and US production builds.
                      </p>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="xs">
                    Configure guardrails
                  </Button>
                </>
              )}
            </div>
          </EffectSurface>
        )}

        {/* Search & Filter Toolbar */}
        {!hideToolbar && (
          <div data-slot="page-shell-toolbar" className="flex flex-wrap items-center justify-between gap-2.5">
            {toolbar ?? (
              <>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <SearchInput
                    aria-label="Filter items"
                    placeholder={searchPlaceholder}
                    value={currentSearch}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full sm:w-72"
                  />
                  <Select value={envFilter} onValueChange={setEnvFilter}>
                    <SelectTrigger size="sm" aria-label="Filter by environment" className="w-48">
                      <Filter className="size-3.5 text-muted-foreground" />
                      <SelectValue placeholder="Environment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All environments</SelectItem>
                      <SelectItem value="production">Production</SelectItem>
                      <SelectItem value="staging">Staging</SelectItem>
                      <SelectItem value="preview">Preview</SelectItem>
                    </SelectContent>
                  </Select>
                  {hasActiveFilters && (
                    <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                      <RotateCcw className="size-3.5" />
                      Reset
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!children && (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {filteredItems.length} {filteredItems.length === 1 ? "result" : "results"}
                    </span>
                  )}
                  <SegmentedControl
                    label="Layout view"
                    size="sm"
                    iconOnly
                    value={viewMode}
                    onValueChange={setViewMode}
                    options={[
                      { value: "list", label: "List view", icon: <List /> },
                      { value: "grid", label: "Grid view", icon: <LayoutGrid /> },
                    ]}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* Main + Optional Aside Grid */}
        <div
          data-slot="page-shell-grid"
          className={cn(
            "grid flex-1 gap-5",
            resolvedAside
              ? asidePosition === "left"
                ? "@4xl/page:grid-cols-[17rem_minmax(0,1fr)]"
                : "@4xl/page:grid-cols-[minmax(0,1fr)_17rem]"
              : "grid-cols-1",
          )}
        >
          {resolvedAside && asidePosition === "left" && (
            <aside data-slot="page-shell-aside" className="min-w-0">
              {resolvedAside}
            </aside>
          )}

          <main data-slot="page-shell-main" className="min-w-0">
            {showEmpty ? (
              <Empty
                {...effectProps(effect)}
                className={cn("border border-line bg-surface-raised/50 surface-raised", effectClass(effect))}
              >
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Inbox />
                  </EmptyMedia>
                  <EmptyTitle>{emptyTitle}</EmptyTitle>
                  <EmptyDescription>{emptyDescription}</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  {emptyAction ?? (
                    <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                      <RotateCcw className="size-3.5" />
                      Clear filters
                    </Button>
                  )}
                </EmptyContent>
              </Empty>
            ) : children ? (
              children
            ) : viewMode === "grid" ? (
              <div className="grid gap-3 @xl/page:grid-cols-2">
                {filteredItems.map((item) => (
                  <Card
                    key={item.id}
                    {...effectProps(effect)}
                    className={cn("min-w-0 gap-3 transition-shadow duration-base ease-standard", effectClass(effect))}
                  >
                    <CardHeader className="pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <StatusMark
                          status={item.status}
                          label={<span className="font-mono text-xs font-medium text-foreground">{item.title}</span>}
                          size={15}
                        />
                        <Badge variant={ENV_BADGE[item.environment]} className="capitalize">
                          {item.environment}
                        </Badge>
                      </div>
                      <CardDescription className="pt-1 text-xs leading-relaxed">{item.summary}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between pt-0 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <GitBranch className="size-3" />
                        {item.branch}
                      </span>
                      <span className="font-mono">
                        {item.region} · {item.updatedAt}
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div
                data-fx-surface=""
                {...effectProps(effect)}
                className={cn(
                  "overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card",
                  effectClass(effect),
                )}
              >
                <ul className="m-0 divide-y divide-line p-0 list-none">
                  {filteredItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-base ease-standard hover:bg-accent/40"
                    >
                      <div className="flex min-w-48 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusMark
                            status={item.status}
                            label={<span className="font-mono text-sm font-medium text-foreground">{item.title}</span>}
                            size={15}
                          />
                          <Badge variant={ENV_BADGE[item.environment]} className="capitalize">
                            {item.environment}
                          </Badge>
                        </div>
                        <p className="m-0 text-xs text-muted-foreground">{item.summary}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <GitBranch className="size-3" />
                          {item.branch}
                        </span>
                        <span className="hidden sm:inline">{item.region}</span>
                        <span>{item.updatedAt}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </main>

          {resolvedAside && asidePosition === "right" && (
            <aside data-slot="page-shell-aside" className="min-w-0">
              {resolvedAside}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
