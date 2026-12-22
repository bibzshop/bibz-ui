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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ClockIcon, ExternalLinkIcon, GitBranchIcon, PlusIcon, UsersIcon } from "@/registry/core/lib/icons";

export default function PageHeaderDemo() {
  return (
    <Tabs
      defaultValue="overview"
      className="w-full max-w-4xl gap-0 overflow-hidden rounded-(--card-radius) border border-line bg-background"
    >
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
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="tokens">Tokens</TabsTrigger>
            <TabsTrigger value="releases">Releases</TabsTrigger>
          </TabsList>
        </PageHeaderTabs>
      </PageHeader>
      <TabsContent value="overview" className="grid grid-cols-3 divide-x divide-line">
        {[
          ["Components", "184"],
          ["Tokens", "1,260"],
          ["Open issues", "7"],
        ].map(([label, value]) => (
          <div key={label} className="p-4 sm:px-6">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </TabsContent>
      <TabsContent value="tokens" className="p-4 text-sm text-muted-foreground sm:px-6">
        1,260 tokens across 19 styles, light and dark.
      </TabsContent>
      <TabsContent value="releases" className="p-4 text-sm text-muted-foreground sm:px-6">
        v7.0 shipped 14 minutes ago.
      </TabsContent>
    </Tabs>
  );
}

export const variants = {
  "Minimal (title + actions)": () => (
    <div className="w-full max-w-4xl overflow-hidden rounded-(--card-radius) border border-line bg-background">
      <PageHeader bordered={false}>
        <PageHeaderHeading>
          <div className="flex min-w-0 flex-col gap-1">
            <PageHeaderTitle>API keys</PageHeaderTitle>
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
