import { createBrowserRouter } from "react-router";
import { Layout } from "./layout";
import { ComponentPage } from "./pages/component";
import { ComponentsPage } from "./pages/components";
import { DocsPage } from "./pages/docs";
import { HomePage } from "./pages/home";
import { NotFound } from "./pages/not-found";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: "components", Component: ComponentsPage },
      { path: "components/:name", Component: ComponentPage },
      { path: "theme", lazy: { Component: async () => (await import("./pages/theme-builder")).ThemeBuilderPage } },
      { path: "docs", Component: DocsPage },
      { path: "*", Component: NotFound },
    ],
  },
]);
