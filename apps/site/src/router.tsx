import { createBrowserRouter } from "react-router";
import { Frame } from "./frame";
import { DocsPage } from "./pages/docs";
import { HomePage } from "./pages/home";
import { NotFound } from "./pages/not-found";

export const router = createBrowserRouter([
  { path: "/persona-lab", lazy: { Component: async () => (await import("./pages/persona-lab")).PersonaLabPage } },
  {
    path: "/preview/:name",
    lazy: { Component: async () => (await import("./pages/preview")).PreviewPage },
  },
  {
    path: "/",
    Component: Frame,
    children: [
      { index: true, Component: HomePage },
      {
        // The components menu stays mounted while the page beside it changes.
        path: "components",
        lazy: { Component: async () => (await import("./components-sidebar")).ComponentsLayout },
        children: [
          { index: true, lazy: { Component: async () => (await import("./pages/components")).ComponentsPage } },
          { path: ":name", lazy: { Component: async () => (await import("./pages/component")).ComponentPage } },
        ],
      },
      { path: "theme", lazy: { Component: async () => (await import("./pages/theme-builder")).ThemeBuilderPage } },
      { path: "lab", lazy: { Component: async () => (await import("./pages/lab")).LabPage } },
      { path: "icons", lazy: { Component: async () => (await import("./pages/icons")).IconsPage } },
      { path: "fonts", lazy: { Component: async () => (await import("./pages/fonts")).FontsPage } },
      { path: "personas", lazy: { Component: async () => (await import("./pages/personas")).PersonasPage } },
      { path: "changelog", lazy: { Component: async () => (await import("./pages/changelog")).ChangelogPage } },
      { path: "docs", Component: DocsPage },
      { path: "*", Component: NotFound },
    ],
  },
]);
