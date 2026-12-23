/**
 * App shell: sidebar, view header, content
 * Add: sidebar view-header button empty
 * `SidebarInset` is the page and `ViewHeader` titles it: one main action, no second title inside the page. The sidebar folds to icons, and becomes a sheet on a phone. With workspaces, notifications and a user menu already wired: the `app-shell` template.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/base/ui/empty";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/registry/base/ui/sidebar";
import { ViewHeader } from "@/registry/base/ui/view-header";
import { Home, Inbox, Plus, Settings } from "@/registry/core/lib/icons";

const NAV = [
  { id: "home", title: "Home", icon: Home },
  { id: "inbox", title: "Inbox", icon: Inbox },
  { id: "settings", title: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children?: React.ReactNode }) {
  const [page, setPage] = React.useState("home");
  const current = NAV.find((item) => item.id === page) ?? NAV[0]!;
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="px-4 py-3 font-semibold">Acme</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton isActive={item.id === page} tooltip={item.title} onClick={() => setPage(item.id)}>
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
        <ViewHeader
          icon={<current.icon />}
          title={current.title}
          actions={
            <Button size="sm">
              <Plus /> New
            </Button>
          }
        />
        <div className="p-4 md:p-6">
          {children ?? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Nothing here yet</EmptyTitle>
                <EmptyDescription>What you create shows up here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
