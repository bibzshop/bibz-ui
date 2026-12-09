/**
 * App shell: sidebar, view header, content
 * Add: sidebar view-header button
 * `SidebarInset` is the page; `ViewHeader` titles each view and carries its tabs and actions.
 */
import { Button } from "@/registry/base/ui/button";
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
  { title: "Home", icon: Home },
  { title: "Inbox", icon: Inbox },
  { title: "Settings", icon: Settings },
];

export default function AppShell({ children }: { children?: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="px-4 py-3 font-semibold">Acme</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {NAV.map((item, i) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton isActive={i === 0} tooltip={item.title}>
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
          icon={<Home />}
          title="Home"
          subtitle="3 things need you"
          actions={
            <Button size="sm">
              <Plus /> New
            </Button>
          }
        />
        <div className="p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
