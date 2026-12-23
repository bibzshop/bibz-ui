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
  PageHeaderHeading,
  PageHeaderMeta,
  PageHeaderTabs,
  PageHeaderTitle,
} from "@/registry/base/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ClockIcon, ExternalLinkIcon, GitBranchIcon, PlusIcon, RocketIcon, UsersIcon } from "@/registry/core/lib/icons";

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
                <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#web">Web</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Checkout</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </PageHeaderBreadcrumb>

        <PageHeaderHeading>
          <div className="flex min-w-0 flex-col gap-1">
            <PageHeaderTitle>Checkout</PageHeaderTitle>
            <PageHeaderDescription>
              Cart, address and payment, in one page. Ships to production every weekday.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button variant="outline" size="sm">
              <ExternalLinkIcon />
              Preview
            </Button>
            <Button size="sm">
              <RocketIcon />
              Deploy
            </Button>
          </PageHeaderActions>
        </PageHeaderHeading>

        <PageHeaderMeta>
          <Badge variant="success" dot>
            Live
          </Badge>
          <span className="inline-flex items-center gap-1.5">
            <GitBranchIcon aria-hidden />
            main
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UsersIcon aria-hidden />6 contributors
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon aria-hidden />
            Deployed 14 minutes ago
          </span>
        </PageHeaderMeta>

        <PageHeaderTabs>
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
            <TabsTrigger value="deploys">Deploys</TabsTrigger>
          </TabsList>
        </PageHeaderTabs>
      </PageHeader>
      <TabsContent value="overview" className="grid grid-cols-3 divide-x divide-line">
        {[
          ["Orders today", "1,284"],
          ["Conversion", "3.9%"],
          ["Errors", "2"],
        ].map(([label, value]) => (
          <div key={label} className="p-4 sm:px-6">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 type-display text-xl font-heading tabular-nums">{value}</p>
          </div>
        ))}
      </TabsContent>
      <TabsContent value="logs" className="p-4 text-sm text-muted-foreground sm:px-6">
        Two warnings in the last hour, both from the address lookup.
      </TabsContent>
      <TabsContent value="deploys" className="p-4 text-sm text-muted-foreground sm:px-6">
        Deployed by Inès 14 minutes ago, from main.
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
