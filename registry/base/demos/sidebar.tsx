import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/registry/base/ui/sidebar";
import { Calendar, Home, Inbox, Search, Settings } from "@/registry/core/lib/icons";

const items = [
  { title: "Home", icon: Home, active: true },
  { title: "Inbox", icon: Inbox, badge: 4 },
  { title: "Calendar", icon: Calendar },
  { title: "Search", icon: Search },
  { title: "Settings", icon: Settings },
];

export default function SidebarDemo() {
  return (
    <SidebarProvider className="h-full min-h-0">
      <Sidebar collapsible="none" className="border-r">
        <SidebarHeader className="px-4 py-3 text-sm font-semibold">Acme Inc.</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Application</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton isActive={item.active}>
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="px-4 py-3 text-xs text-muted-foreground">v0.1.0</SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-6 text-sm text-muted-foreground">Page content</SidebarInset>
    </SidebarProvider>
  );
}

export const layout = "fullscreen";

export const props = [
  { name: "side", type: '"left" | "right"', default: '"left"', description: "On Sidebar." },
  { name: "variant", type: '"sidebar" | "floating" | "inset"', default: '"sidebar"', description: "On Sidebar." },
  { name: "collapsible", type: '"offcanvas" | "icon" | "none"', default: '"offcanvas"', description: "On Sidebar." },
  { name: "defaultOpen", type: "boolean", default: "true", description: "On SidebarProvider." },
];
