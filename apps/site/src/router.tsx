import { createBrowserRouter } from "react-router";
import { Frame, Starting } from "./frame";
import { pages } from "./routes";

export const router = createBrowserRouter([
  {
    path: "/preview/:name",
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await pages.preview()).PreviewPage }),
  },
  {
    path: "/specimen",
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await pages.specimen()).SpecimenPage }),
  },
  {
    path: "/",
    Component: Frame,
    HydrateFallback: Starting,
    children: [
      { index: true, lazy: async () => ({ Component: (await pages.home()).HomePage }) },
      {
        // The shelves stay mounted while the page beside them changes.
        path: "components",
        lazy: async () => ({ Component: (await pages.browse()).BrowseLayout }),
        children: [
          { index: true, lazy: async () => ({ Component: (await pages.components()).ComponentsPage }) },
          { path: ":name", lazy: async () => ({ Component: (await pages.component()).ComponentPage }) },
        ],
      },
      { path: "blocks", lazy: async () => ({ Component: (await pages.blocks()).BlocksPage }) },
      { path: "theme", lazy: async () => ({ Component: (await pages.studio()).ThemeBuilderPage }) },
      { path: "lab", lazy: async () => ({ Component: (await pages.lab()).LabPage }) },
      { path: "icons", lazy: async () => ({ Component: (await pages.icons()).IconsPage }) },
      { path: "fonts", lazy: async () => ({ Component: (await pages.fonts()).FontsPage }) },
      { path: "personas", lazy: async () => ({ Component: (await pages.personas()).PersonasPage }) },
      { path: "changelog", lazy: async () => ({ Component: (await pages.changelog()).ChangelogPage }) },
      { path: "docs/:page?", lazy: async () => ({ Component: (await pages.docs()).DocsPage }) },
      { path: "*", lazy: async () => ({ Component: (await pages.notFound()).NotFound }) },
    ],
  },
]);
