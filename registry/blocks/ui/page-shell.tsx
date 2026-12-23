"use client";

/**
 * PageShell — the layout of an inner page: where you are, a title with one main action, tabs, a line
 * of filters, then the content, with an optional rail beside it.
 *
 *   <PageShell
 *     breadcrumb={[{ label: "Platform", href: "/platform" }, "Deployments"]}
 *     title="Deployments"
 *     actions={<Button size="sm">New deployment</Button>}
 *     tabs={[{ id: "all", label: "All" }, { id: "failed", label: "Failed", count: 1 }]}
 *     aside={<Summary />}
 *   >
 *     {content}
 *   </PageShell>
 *
 * Without `children` it lists `items` with a search, a filter and its own empty state. `loading`
 * shows skeleton rows. `banner` with `bannerEffect` puts an announcement on an effect surface.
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
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/base/ui/empty";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";

export interface PageShellTab {
  readonly id: string;
  readonly label: string;
  /** Only when the number asks for something: failures, things to review. */
  readonly count?: number;
}

export interface PageShellCrumb {
  readonly label: string;
  readonly href?: string;
}

export interface PageShellItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly environment: "production" | "staging" | "preview";
  readonly status: StatusMarkStatus;
  readonly tab: string;
  readonly updatedAt: string;
}

export interface PageShellProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The path to this page; the last one is the page itself. */
  readonly breadcrumb?: readonly (string | PageShellCrumb)[];
  readonly eyebrow?: React.ReactNode;
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  /** Beside the title: one main action. */
  readonly actions?: React.ReactNode;
  /** A quiet line of facts under the description. */
  readonly meta?: React.ReactNode;
  readonly tabs?: readonly PageShellTab[];
  readonly activeTab?: string;
  readonly onTabChange?: (tabId: string) => void;
  /** An announcement above the content. */
  readonly banner?: React.ReactNode;
  /** Effect behind the banner. Default `"none"`. */
  readonly bannerEffect?: EffectSurfaceKind;
  readonly search?: string;
  readonly onSearchChange?: (value: string) => void;
  readonly searchPlaceholder?: string;
  /** Replaces the search and the filter. */
  readonly toolbar?: React.ReactNode;
  readonly hideToolbar?: boolean;
  /** A rail beside the content; under it when there is no room. */
  readonly aside?: React.ReactNode;
  /** Default `"right"`. */
  readonly asidePosition?: "left" | "right";
  /** Shows the empty state whatever the items. */
  readonly empty?: boolean;
  readonly emptyTitle?: React.ReactNode;
  readonly emptyDescription?: React.ReactNode;
  readonly emptyAction?: React.ReactNode;
  readonly loading?: boolean;
  /** Listed when there are no `children`. */
  readonly items?: readonly PageShellItem[];
  /** Makes the rows clickable. */
  readonly onItemSelect?: (item: PageShellItem) => void;
  /** Material of the list. */
  readonly effect?: EffectProp;
  readonly children?: React.ReactNode;
}

const DEFAULT_TABS: readonly PageShellTab[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Live" },
  { id: "failed", label: "Failed", count: 1 },
  { id: "archived", label: "Archived" },
];

const DEFAULT_ITEMS: readonly PageShellItem[] = [
  {
    id: "dep-418",
    title: "Edge gateway 7.4.2",
    summary: "Groups identical requests before they reach the cache",
    environment: "production",
    status: "done",
    tab: "active",
    updatedAt: "4m ago",
  },
  {
    id: "dep-416",
    title: "Model router, canary",
    summary: "Falls back to a second model when the first is slow",
    environment: "staging",
    status: "running",
    tab: "active",
    updatedAt: "Now",
  },
  {
    id: "dep-414",
    title: "Analytics ingest 2.9.4",
    summary: "Stopped: the migration waited too long for a lock",
    environment: "staging",
    status: "failed",
    tab: "failed",
    updatedAt: "5h ago",
  },
  {
    id: "dep-417",
    title: "Billing worker 3.11",
    summary: "Exports invoices as PDF without loading them in memory",
    environment: "production",
    status: "done",
    tab: "active",
    updatedAt: "32m ago",
  },
  {
    id: "dep-415",
    title: "Docs search",
    summary: "Rebuilt the index of the reference pages",
    environment: "preview",
    status: "done",
    tab: "active",
    updatedAt: "2h ago",
  },
  {
    id: "dep-413",
    title: "Legacy webhooks 1.8",
    summary: "Retired once the last customer had moved",
    environment: "production",
    status: "cancelled",
    tab: "archived",
    updatedAt: "2d ago",
  },
];

const ENVIRONMENTS = [
  ["all", "Everywhere"],
  ["production", "Production"],
  ["staging", "Staging"],
  ["preview", "Preview"],
] as const;

function Row({ item, onSelect }: { item: PageShellItem; onSelect?: ((item: PageShellItem) => void) | undefined }) {
  const content = (
    <>
      <StatusMark status={item.status} size={16} className="shrink-0" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{item.title}</span>
          {item.environment === "production" ? null : (
            <Badge variant="secondary" size="sm" className="capitalize">
              {item.environment}
            </Badge>
          )}
        </span>
        <span className="truncate text-xs text-muted-foreground">{item.summary}</span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{item.updatedAt}</span>
    </>
  );
  const row =
    "flex w-full items-center gap-4 px-4 py-4 @2xl/page:px-5 text-start transition-colors duration-fast hover:bg-accent/40";
  return (
    <li>
      {onSelect ? (
        <button
          type="button"
          className={cn(
            row,
            "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          )}
          onClick={() => onSelect(item)}
        >
          {content}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}

export function PageShell({
  breadcrumb = [{ label: "Platform", href: "#platform" }, "Deployments"],
  eyebrow,
  title = "Deployments",
  description,
  actions = (
    <Button type="button" size="sm">
      <Plus aria-hidden />
      New deployment
    </Button>
  ),
  meta,
  tabs = DEFAULT_TABS,
  activeTab: activeTabProp,
  onTabChange,
  banner,
  bannerEffect = "none",
  search: searchProp,
  onSearchChange,
  searchPlaceholder = "Search",
  toolbar,
  hideToolbar = false,
  aside,
  asidePosition = "right",
  empty = false,
  emptyTitle = "Nothing matches",
  emptyDescription = "Try another word, or show everything.",
  emptyAction,
  loading = false,
  items = DEFAULT_ITEMS,
  onItemSelect,
  effect,
  children,
  className,
  ...props
}: PageShellProps) {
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
  const [environment, setEnvironment] = React.useState<string>("all");

  const listed = React.useMemo(() => {
    const needle = currentSearch.trim().toLowerCase();
    return items.filter(
      (item) =>
        (currentTab === "all" || item.tab === currentTab) &&
        (environment === "all" || item.environment === environment) &&
        `${item.title} ${item.summary}`.toLowerCase().includes(needle),
    );
  }, [items, currentTab, environment, currentSearch]);

  const reset = () => {
    setSearch("");
    setEnvironment("all");
    if (tabs[0]) setTab(tabs[0].id);
  };

  const list = "overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow)";
  const main = loading ? (
    <div role="status" className={cn(list, "divide-y divide-line")}>
      <span className="sr-only">Loading</span>
      {[36, 28, 42, 32].map((width) => (
        <div key={width} className="flex h-16 items-center gap-3 px-4">
          <Skeleton className="size-4 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5" style={{ width: `${width}%` }} />
            <Skeleton className="h-3" style={{ width: `${width + 20}%` }} />
          </div>
        </div>
      ))}
    </div>
  ) : empty || (!children && listed.length === 0) ? (
    <Empty className="py-20">
      <EmptyHeader>
        <EmptyTitle>{emptyTitle}</EmptyTitle>
        <EmptyDescription>{emptyDescription}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {emptyAction ?? (
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            Show everything
          </Button>
        )}
      </EmptyContent>
    </Empty>
  ) : (
    (children ?? (
      <ul data-fx-surface="" {...effectProps(effect)} className={cn(list, "divide-y divide-line", effectClass(effect))}>
        {listed.map((item) => (
          <Row key={item.id} item={item} onSelect={onItemSelect} />
        ))}
      </ul>
    ))
  );

  const body = (
    <div className="flex w-full flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
      {banner ? (
        <EffectSurface
          effect={bannerEffect}
          opacity={0.28}
          className="rounded-(--card-radius) border border-line bg-surface-raised surface-raised"
        >
          <div
            data-slot="page-shell-banner"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-pretty"
          >
            {banner}
          </div>
        </EffectSurface>
      ) : null}

      {hideToolbar ? null : (
        <div data-slot="page-shell-toolbar" className="flex items-center gap-2">
          {toolbar ?? (
            <>
              <SearchInput
                aria-label="Search"
                placeholder={searchPlaceholder}
                value={currentSearch}
                onChange={(event) => setSearch(event.target.value)}
                className="min-w-0 flex-1 @2xl/page:max-w-64"
              />
              <Select value={environment} onValueChange={setEnvironment}>
                <SelectTrigger aria-label="Environment" className="w-36 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENVIRONMENTS.map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
        </div>
      )}

      <div
        data-slot="page-shell-grid"
        className={cn(
          "grid flex-1 content-start gap-x-8 gap-y-8",
          aside &&
            (asidePosition === "left"
              ? "@4xl/page:grid-cols-[17rem_minmax(0,1fr)]"
              : "@4xl/page:grid-cols-[minmax(0,1fr)_17rem]"),
        )}
      >
        <div data-slot="page-shell-main" className="min-w-0">
          {main}
        </div>
        {aside ? (
          <aside
            data-slot="page-shell-aside"
            className={cn("min-w-0", asidePosition === "left" && "@4xl/page:-order-1")}
          >
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );

  return (
    <div
      data-slot="page-shell"
      className={cn("@container/page flex min-h-full w-full flex-col text-foreground", className)}
      {...props}
    >
      <Tabs value={currentTab} onValueChange={setTab} className="flex flex-1 flex-col gap-0">
        <PageHeader>
          {breadcrumb.length > 0 ? (
            <PageHeaderBreadcrumb>
              <Breadcrumb>
                <BreadcrumbList>
                  {breadcrumb.map((segment, index) => {
                    const crumb = typeof segment === "string" ? { label: segment, href: undefined } : segment;
                    return (
                      <React.Fragment key={`${crumb.label}-${index}`}>
                        {index > 0 ? <BreadcrumbSeparator /> : null}
                        <BreadcrumbItem>
                          {index === breadcrumb.length - 1 ? (
                            <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                          ) : crumb.href ? (
                            <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                          ) : (
                            crumb.label
                          )}
                        </BreadcrumbItem>
                      </React.Fragment>
                    );
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            </PageHeaderBreadcrumb>
          ) : null}
          <PageHeaderHeading>
            <div className="flex min-w-0 flex-col gap-1.5">
              {eyebrow ? <PageHeaderEyebrow>{eyebrow}</PageHeaderEyebrow> : null}
              {title ? <PageHeaderTitle>{title}</PageHeaderTitle> : null}
              {description ? <PageHeaderDescription>{description}</PageHeaderDescription> : null}
            </div>
            {actions ? <PageHeaderActions>{actions}</PageHeaderActions> : null}
          </PageHeaderHeading>
          {meta ? <PageHeaderMeta>{meta}</PageHeaderMeta> : null}
          {tabs.length > 0 ? (
            <PageHeaderTabs className="max-w-full overflow-x-auto">
              <TabsList variant="line" className="w-max">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id} className="gap-1.5">
                    {tab.label}
                    {tab.count ? (
                      <Badge variant="secondary" size="sm" className="min-w-4 justify-center tabular-nums">
                        {tab.count}
                      </Badge>
                    ) : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </PageHeaderTabs>
          ) : null}
        </PageHeader>
        {tabs.length > 0
          ? tabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="mt-0">
                {tab.id === currentTab ? body : null}
              </TabsContent>
            ))
          : body}
      </Tabs>
    </div>
  );
}
