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
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ClockIcon, ExternalLinkIcon, GitBranchIcon, PlusIcon, UsersIcon } from "@/registry/core/lib/icons";

export const layout = "padded";

export default function PageHeaderDemo() {
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-background">
      <PageHeader>
        <PageHeaderBreadcrumb>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#workspaces">Workspaces</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#core">Core</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Design System</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </PageHeaderBreadcrumb>

        <PageHeaderHeading>
          <div className="flex min-w-0 flex-col gap-1">
            <PageHeaderEyebrow>Production · v7.0</PageHeaderEyebrow>
            <PageHeaderTitle>Design System</PageHeaderTitle>
            <PageHeaderDescription>
              Shared primitives, semantic tokens, and motion presets shipped across every Bibz application.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button variant="outline" size="sm">
              <ExternalLinkIcon />
              Preview
            </Button>
            <Button size="sm">
              <PlusIcon />
              New release
            </Button>
          </PageHeaderActions>
        </PageHeaderHeading>

        <PageHeaderMeta>
          <span className="inline-flex items-center gap-1.5">
            <GitBranchIcon aria-hidden />
            main
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UsersIcon aria-hidden />6 contributors
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon aria-hidden />
            Updated 14m ago
          </span>
          <Badge variant="secondary">Healthy</Badge>
        </PageHeaderMeta>

        <PageHeaderTabs>
          <Tabs defaultValue="overview">
            <TabsList variant="line">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="components">Components</TabsTrigger>
              <TabsTrigger value="tokens">Tokens</TabsTrigger>
              <TabsTrigger value="changelog">Changelog</TabsTrigger>
            </TabsList>
          </Tabs>
        </PageHeaderTabs>
      </PageHeader>
      <div className="grid gap-3 bg-background p-4 sm:grid-cols-3 sm:p-6">
        {[
          ["Components", "184"],
          ["Tokens", "1,260"],
          ["Open issues", "7"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-(--card-radius) border border-line bg-surface-raised p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const variants = {
  "Minimal (title + actions)": () => (
    <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-background">
      <PageHeader>
        <PageHeaderHeading>
          <div className="flex min-w-0 flex-col gap-1">
            <PageHeaderTitle>API Keys</PageHeaderTitle>
            <PageHeaderDescription>Create and revoke scoped tokens for automated deployments.</PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button size="sm">
              <PlusIcon />
              Create key
            </Button>
          </PageHeaderActions>
        </PageHeaderHeading>
      </PageHeader>
    </div>
  ),
};

export const props = [
  { name: "bordered", type: "boolean", default: "true", description: "Render the crisp hairline bottom divider." },
  { name: "padded", type: "boolean", default: "true", description: "Apply standard responsive header padding." },
  {
    name: "sticky",
    type: "boolean",
    default: "false",
    description: "Stick the header to the top of its scroll container.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Available on PageHeaderTitle and PageHeaderEyebrow.",
  },
];
