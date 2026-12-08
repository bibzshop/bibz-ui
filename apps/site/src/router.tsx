import { createBrowserRouter } from "react-router";
import { ComponentsLayout } from "./components-sidebar";
import { Frame } from "./frame";
import { ComponentPage } from "./pages/component";
import { ComponentsPage } from "./pages/components";
import { DocsPage } from "./pages/docs";
import { HomePage } from "./pages/home";
import { NotFound } from "./pages/not-found";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Frame,
    children: [
      { index: true, Component: HomePage },
      {
        // The components menu stays mounted while the page beside it changes.
        path: "components",
        Component: ComponentsLayout,
        children: [
          { index: true, Component: ComponentsPage },
          { path: ":name", Component: ComponentPage },
        ],
      },
      { path: "theme", lazy: { Component: async () => (await import("./pages/theme-builder")).ThemeBuilderPage } },
      { path: "lab", lazy: { Component: async () => (await import("./pages/lab")).LabPage } },
      { path: "icons", lazy: { Component: async () => (await import("./pages/icons")).IconsPage } },
      { path: "fonts", lazy: { Component: async () => (await import("./pages/fonts")).FontsPage } },
      { path: "docs", Component: DocsPage },
      { path: "*", Component: NotFound },
    ],
  },
]);
