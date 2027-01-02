import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  bubbleOffset,
  MobileDock,
  MobileDockAction,
  MobileDockBar,
  MobileDockDrawer,
  MobileDockDrawerTrigger,
  MobileDockItem,
} from "@/registry/base/ui/mobile-dock";
import {
  Sidebar,
  SidebarBranch,
  SidebarBranchContent,
  SidebarBranchItem,
  SidebarBranchTrigger,
  SidebarContent,
  SidebarCustomizer,
  SidebarFlyout,
  SidebarFlyoutHeader,
  SidebarFlyoutItem,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  SidebarTriggerGroup,
  useSidebarLayout,
} from "@/registry/base/ui/sidebar";
import { Home, Inbox, Plus, Settings } from "@/registry/core/lib/icons";

afterEach(cleanup);

function OwnMenu() {
  return (
    <SidebarContent>
      <a href="/inbox">Inbox</a>
    </SidebarContent>
  );
}

function LayoutProbe() {
  const layout = useSidebarLayout();
  return (
    <output aria-label="layout">
      {`${layout.design}|${layout.collapsible}|${layout.canCollapse}|${layout.state}|${layout.showTrigger}`}
    </output>
  );
}

describe("Sidebar (modular multi-slot, animated designs & mobile dock)", () => {
  it("controls primary, secondary, and inspector slots independently", () => {
    const { container } = render(
      <SidebarProvider contained disableShortcut defaultSlots={{ primary: true, secondary: false, inspector: true }}>
        <Sidebar slot="primary" collapsible="icon">
          <SidebarContent>Primary</SidebarContent>
        </Sidebar>
        <Sidebar slot="secondary" side="left" collapsible="offcanvas">
          <SidebarContent>Secondary</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarTrigger slot="primary" aria-label="Toggle primary" />
          <SidebarTrigger slot="secondary" aria-label="Toggle secondary" />
          <SidebarTrigger slot="inspector" aria-label="Toggle inspector" />
        </SidebarInset>
        <Sidebar slot="inspector" side="right" collapsible="offcanvas">
          <SidebarContent>Inspector</SidebarContent>
        </Sidebar>
      </SidebarProvider>,
    );

    const primary = container.querySelector('[data-sidebar-slot="primary"]');
    const secondary = container.querySelector('[data-sidebar-slot="secondary"]');
    const inspector = container.querySelector('[data-sidebar-slot="inspector"]');

    expect(primary?.getAttribute("data-state")).toBe("expanded");
    expect(secondary?.getAttribute("data-state")).toBe("collapsed");
    expect(inspector?.getAttribute("data-state")).toBe("expanded");

    fireEvent.click(screen.getByLabelText("Toggle secondary"));
    expect(secondary?.getAttribute("data-state")).toBe("expanded");
    expect(primary?.getAttribute("data-state")).toBe("expanded");

    fireEvent.click(screen.getByLabelText("Toggle inspector"));
    expect(inspector?.getAttribute("data-state")).toBe("collapsed");
  });

  it("updates design, variant, collapse, hover, and mobile settings via SidebarCustomizer", () => {
    const { container } = render(
      <SidebarProvider
        contained
        disableShortcut
        defaultAppearance={{ design: "classic", variant: "sidebar", collapsible: "icon" }}
      >
        <Sidebar>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <Home />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarCustomizer />
        </SidebarInset>
      </SidebarProvider>,
    );

    const sb = container.querySelector('[data-slot="sidebar"]');
    expect(sb?.getAttribute("data-design")).toBe("classic");

    fireEvent.click(screen.getByRole("button", { name: "Organic" }));
    expect(sb?.getAttribute("data-design")).toBe("organic");

    fireEvent.click(
      within(screen.getByRole("group", { name: "Shell framing" })).getByRole("button", { name: "Floating" }),
    );
    expect(sb?.getAttribute("data-variant")).toBe("floating");

    fireEvent.click(screen.getByRole("button", { name: "Bento" }));
    expect(sb?.getAttribute("data-design")).toBe("bento");
  });

  it("hides SidebarTrigger when non-collapsible on desktop and supports drag-to-resize via SidebarRail", () => {
    const onWidthChange = vi.fn();
    const { container, rerender } = render(
      <SidebarProvider contained disableShortcut>
        <Sidebar design="flyout" collapsible="icon">
          <SidebarContent>Rail</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarTrigger aria-label="Toggle nav" />
        </SidebarInset>
      </SidebarProvider>,
    );

    expect(screen.queryByLabelText("Toggle nav")).toBeNull();

    rerender(
      <SidebarProvider contained disableShortcut>
        <Sidebar design="bento" collapsible="icon" resizable onWidthChange={onWidthChange}>
          <SidebarContent>Resizable nav</SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset>
          <SidebarTrigger aria-label="Toggle nav" />
        </SidebarInset>
      </SidebarProvider>,
    );

    expect(screen.getByLabelText("Toggle nav")).toBeTruthy();
    const rail = container.querySelector<HTMLButtonElement>('[data-slot="sidebar-rail"]')!;
    fireEvent.pointerDown(rail, { clientX: 256, button: 0 });
    fireEvent.pointerMove(document, { clientX: 320 });
    fireEvent.pointerUp(document);
    expect(onWidthChange).toHaveBeenCalledWith(320);
  });

  it("expands a collapsed icon sidebar on pointer hover when hoverMode='expand'", () => {
    const onLeave = vi.fn();
    const { container } = render(
      <SidebarProvider contained disableShortcut defaultOpen={false}>
        <Sidebar collapsible="icon" hoverMode="expand" onPointerLeave={onLeave}>
          <SidebarContent>Nav</SidebarContent>
        </Sidebar>
        <SidebarInset>Body</SidebarInset>
      </SidebarProvider>,
    );

    const sb = container.querySelector('[data-slot="sidebar"]');
    const box = container.querySelector('[data-slot="sidebar-container"]');
    expect(sb?.getAttribute("data-state")).toBe("collapsed");

    fireEvent.pointerEnter(box!);
    expect(sb?.getAttribute("data-state")).toBe("expanded");
    expect(box?.getAttribute("data-hover-expanded")).toBe("true");

    fireEvent.pointerLeave(box!);
    expect(sb?.getAttribute("data-state")).toBe("collapsed");
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("toggles branched sub-menus and flyout panels cleanly", () => {
    const onFlyoutChange = vi.fn();
    render(
      <SidebarProvider contained disableShortcut>
        <Sidebar design="branched">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarBranch defaultOpen={false}>
                  <SidebarBranchTrigger>Projects</SidebarBranchTrigger>
                  <SidebarBranchContent>
                    <SidebarBranchItem active>Design system</SidebarBranchItem>
                  </SidebarBranchContent>
                </SidebarBranch>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFlyout open onOpenChange={onFlyoutChange}>
            <SidebarFlyoutHeader>Customers</SidebarFlyoutHeader>
            <SidebarFlyoutItem title="Support" description="Open conversations" active />
          </SidebarFlyout>
        </Sidebar>
        <SidebarInset>Main</SidebarInset>
      </SidebarProvider>,
    );

    expect(screen.queryByText("Design system")).toBeNull();
    fireEvent.click(screen.getByText("Projects"));
    expect(screen.getByText("Design system")).toBeTruthy();

    expect(screen.getByText("Customers")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onFlyoutChange).toHaveBeenCalledWith(false);
  });

  it("transforms automatically into MobileDock on mobile when mobileMode='dock'", async () => {
    const onHome = vi.fn();
    const { container } = render(
      <SidebarProvider contained disableShortcut forceMobile>
        <Sidebar
          mobileMode="dock"
          mobileItems={[
            { id: "home", label: "Home", icon: <Home />, active: true, onSelect: onHome },
            { id: "inbox", label: "Inbox", icon: <Inbox />, badge: 4 },
          ]}
          mobileOverflowItems={[{ id: "settings", label: "Settings", icon: <Settings /> }]}
        >
          <SidebarContent>Full menu</SidebarContent>
        </Sidebar>
        <SidebarInset>Mobile page</SidebarInset>
      </SidebarProvider>,
    );

    expect(container.querySelector('[data-slot="mobile-dock"]')).not.toBeNull();
    // The phone rendering is loaded on demand.
    fireEvent.click(await screen.findByRole("button", { name: "Home" }));
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  it("auto-extracts SidebarMenuButton items into MobileDock with zero boilerplate", async () => {
    const onInbox = vi.fn();
    const { container } = render(
      <SidebarProvider contained disableShortcut forceMobile>
        <Sidebar mobileMode="floating-dock">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <Home />
                    <span>Overview</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={onInbox}>
                    <Inbox />
                    <span>Inbox</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <Settings />
                    <span>Settings</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>Auto mobile dock</SidebarInset>
      </SidebarProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Inbox" }));
    expect(container.querySelector('[data-slot="mobile-dock"]')?.getAttribute("data-variant")).toBe("floating");
    expect(onInbox).toHaveBeenCalledTimes(1);
  });

  it("applies 1-click presets and reorders sections in SidebarCustomizer", () => {
    const onReorder = vi.fn();
    const { container } = render(
      <SidebarProvider contained disableShortcut defaultAppearance={{ design: "classic" }}>
        <Sidebar>
          <SidebarContent>Nav</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarCustomizer
            sections={[
              { id: "header", label: "Header", enabled: true },
              { id: "footer", label: "Footer", enabled: true },
            ]}
            onToggleSection={() => {}}
            onReorderSection={onReorder}
          />
        </SidebarInset>
      </SidebarProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Apply Organic preset" }));
    expect(container.querySelector('[data-slot="sidebar"]')?.getAttribute("data-design")).toBe("organic");

    fireEvent.click(screen.getByRole("button", { name: "Move Footer up" }));
    expect(onReorder).toHaveBeenCalledWith("footer", "up");
  });

  it("supports contained swipeable mobile sheet drawer and new mobile dock styles without a '...' button", async () => {
    const { container, rerender } = render(
      <SidebarProvider contained disableShortcut forceMobile>
        <Sidebar mobileMode="sheet">
          <SidebarContent>Drawer navigation</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarTrigger aria-label="Open menu" />
        </SidebarInset>
      </SidebarProvider>,
    );

    await waitFor(() => expect(container.querySelector('[data-slot="sidebar-mobile-edge"]')).not.toBeNull());
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.getByText("Drawer navigation")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Close navigation"));

    rerender(
      <SidebarProvider contained disableShortcut forceMobile>
        <Sidebar mobileMode="glass-island" mobileTabCount={5}>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                {["One", "Two", "Three", "Four", "Five"].map((title, idx) => (
                  <SidebarMenuItem key={title}>
                    <SidebarMenuButton isActive={idx === 0}>
                      <Home />
                      <span>{title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>Island body</SidebarInset>
      </SidebarProvider>,
    );

    expect(container.querySelector('[data-slot="mobile-dock"]')?.getAttribute("data-variant")).toBe("glass-island");
    expect(container.querySelectorAll('[data-slot="mobile-dock-bar"] [data-slot="mobile-dock-item"]').length).toBe(5);
    expect(container.querySelector('[data-slot="mobile-dock-drawer-trigger"]')).toBeNull();
  });

  it("keeps the dock when the menu lives in a component of its own, and opens it from the bar", async () => {
    const { container } = render(
      <SidebarProvider contained forceMobile disableShortcut>
        <Sidebar mobileMode="dock">
          <OwnMenu />
        </Sidebar>
        <SidebarInset>Body</SidebarInset>
      </SidebarProvider>,
    );
    const open = await screen.findByRole("button", { name: "Full menu" });
    expect(container.querySelector('[data-slot="mobile-dock-bar"]')?.contains(open)).toBe(true);
    expect(screen.queryByText("Inbox")).toBeNull();
    fireEvent.click(open);
    expect(await screen.findByText("Inbox")).toBeTruthy();
  });

  it("gives a pinned sidebar its parent's height, margins included", () => {
    const pinned = (props: Partial<React.ComponentProps<typeof Sidebar>>, contained = true) => {
      const { container, unmount } = render(
        <SidebarProvider contained={contained} disableShortcut>
          <Sidebar collapsible="none" {...props}>
            <SidebarContent>Nav</SidebarContent>
          </Sidebar>
        </SidebarProvider>,
      );
      const classes = container.querySelector('[data-slot="sidebar"]')?.className.split(" ") ?? [];
      unmount();
      return classes;
    };
    expect(pinned({})).toEqual(expect.arrayContaining(["h-full", "min-h-0"]));
    expect(pinned({ variant: "floating" })).toEqual(expect.arrayContaining(["h-[calc(100%-1rem)]", "m-2"]));
    expect(pinned({ variant: "floating" }, false)).not.toContain("min-h-full");
    expect(pinned({ design: "organic" }, false)).not.toContain("min-h-full");
  });
});

describe("MobileDock standalone", () => {
  it("computes fan offsets and toggles speed-dial and overflow drawer", () => {
    const single = bubbleOffset(0, 1);
    expect(single.x).toBe(0);
    expect(single.y).toBeLessThan(0);

    const onSelect = vi.fn();
    render(
      <MobileDock contained variant="floating">
        <MobileDockBar>
          <MobileDockItem icon={<Home />} label="Home" active />
          <MobileDockAction
            label="Quick create"
            actions={[
              { id: "a", label: "Action A", icon: Plus, onSelect },
              { id: "b", label: "Action B", icon: Inbox, onSelect: () => {} },
            ]}
          />
          <MobileDockDrawerTrigger label="More" />
        </MobileDockBar>
        <MobileDockDrawer heading="Extra">
          <MobileDockItem icon={<Settings />} label="Settings" captioned />
        </MobileDockDrawer>
      </MobileDock>,
    );

    const fab = screen.getByRole("button", { name: "Quick create" });
    expect(fab.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(fab);
    expect(fab.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Action A" }));
    expect(onSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByText("Settings")).toBeTruthy();
  });

  it("exposes the effective layout and hides the trigger group with its separator in flyout", () => {
    const { container } = render(
      <SidebarProvider contained disableShortcut defaultAppearance={{ collapsible: "icon" }}>
        <Sidebar>
          <SidebarContent>Nav</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <header>
            <SidebarTriggerGroup>
              <SidebarTrigger aria-label="Toggle nav" />
              <span data-testid="separator" />
            </SidebarTriggerGroup>
          </header>
          <LayoutProbe />
          <SidebarCustomizer />
        </SidebarInset>
      </SidebarProvider>,
    );

    const wrapper = container.querySelector('[data-slot="sidebar-wrapper"]');
    expect(screen.getByLabelText("layout").textContent).toBe("classic|icon|true|expanded|true");
    expect(wrapper?.getAttribute("data-sidebar-can-collapse")).toBe("true");
    expect(screen.getByLabelText("Toggle nav")).toBeTruthy();
    expect(screen.getByTestId("separator")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Flyout" }));
    expect(screen.getByLabelText("layout").textContent).toBe("flyout|icon|false|collapsed|false");
    expect(wrapper?.getAttribute("data-sidebar-design")).toBe("flyout");
    expect(wrapper?.getAttribute("data-sidebar-can-collapse")).toBe("false");
    expect(wrapper?.getAttribute("data-sidebar-state")).toBe("collapsed");
    expect(screen.queryByLabelText("Toggle nav")).toBeNull();
    expect(screen.queryByTestId("separator")).toBeNull();
  });

  it("follows the mounted sidebar's own props and renders a default trigger + separator", () => {
    const { container } = render(
      <SidebarProvider contained disableShortcut>
        <Sidebar collapsible="none">
          <SidebarContent>Pinned</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarTriggerGroup />
          <LayoutProbe />
        </SidebarInset>
      </SidebarProvider>,
    );

    expect(screen.getByLabelText("layout").textContent).toBe("classic|none|false|expanded|false");
    expect(container.querySelector('[data-slot="sidebar-trigger-group"]')).toBeNull();

    cleanup();
    const view = render(
      <SidebarProvider contained disableShortcut>
        <Sidebar collapsible="icon">
          <SidebarContent>Nav</SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarTriggerGroup />
        </SidebarInset>
      </SidebarProvider>,
    );
    const group = view.container.querySelector('[data-slot="sidebar-trigger-group"]');
    expect(group?.querySelector('[data-slot="sidebar-trigger"]')).toBeTruthy();
    expect(group?.querySelector('[data-slot="separator"]')).toBeTruthy();
  });
});

describe("Sidebar folded to icons", () => {
  it("keeps only the icon of a link row, whose name stays for screen readers", () => {
    render(
      <SidebarProvider defaultOpen={false} disableShortcut>
        <Sidebar collapsible="icon">
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Inbox">
                  <a href="/inbox">
                    <Inbox aria-hidden />
                    <span>Inbox</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>,
    );
    const link = screen.getByRole("link", { name: "Inbox" });
    expect(link.className).toContain("[&>*:not(:first-child)]:sr-only");
  });
});

describe("Sidebar fixed beside the page", () => {
  it("takes its height from the top and bottom of the window, not from a viewport unit", () => {
    const { container } = render(
      <SidebarProvider disableShortcut>
        <Sidebar variant="floating" collapsible="icon">
          <OwnMenu />
        </Sidebar>
      </SidebarProvider>,
    );
    const bar = container.querySelector('[data-slot="sidebar-container"]');
    expect(bar?.className.split(" ")).toContain("inset-y-0");
    expect(bar?.className).not.toMatch(/\bh-[sdl]vh\b|\bh-screen\b/);
  });
});
