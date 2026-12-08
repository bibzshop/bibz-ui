import { createBrowserRouter } from "react-router";
import { Layout } from "./layout";
import { ComponentPage } from "./pages/component";
import { ComponentsPage } from "./pages/components";
import { DocsPage } from "./pages/docs";
import { HomePage } from "./pages/home";
import { NotFound } from "./pages/not-found";

// The three proposals for the showcase's art direction render full-screen, outside the layout.
const direction = (id: "a" | "b" | "c") => ({
  path: `/directions/${id}`,
  lazy: {
    Component: async () =>
      (id === "a"
        ? await import("./directions/a")
        : id === "b"
          ? await import("./directions/b")
          : await import("./directions/c")
      ).default,
  },
});

export const router = createBrowserRouter([
  direction("a"),
  direction("b"),
  direction("c"),
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: HomePage },
      { path: "components", Component: ComponentsPage },
      { path: "components/:name", Component: ComponentPage },
      { path: "theme", lazy: { Component: async () => (await import("./pages/theme-builder")).ThemeBuilderPage } },
      { path: "lab", lazy: { Component: async () => (await import("./pages/lab")).LabPage } },
      { path: "icons", lazy: { Component: async () => (await import("./pages/icons")).IconsPage } },
      { path: "fonts", lazy: { Component: async () => (await import("./pages/fonts")).FontsPage } },
      { path: "docs", Component: DocsPage },
      { path: "directions", lazy: { Component: async () => (await import("./directions")).DirectionsIndex } },
      { path: "*", Component: NotFound },
    ],
  },
]);
