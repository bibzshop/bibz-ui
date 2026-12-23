/** Each page is a chunk of its own; `preload` asks for it before the click. */
export const pages = {
  home: () => import("./pages/home"),
  browse: () => import("./browse-layout"),
  components: () => import("./pages/components"),
  component: () => import("./pages/component"),
  blocks: () => import("./pages/blocks"),
  studio: () => import("./pages/theme-builder"),
  lab: () => import("./pages/lab"),
  icons: () => import("./pages/icons"),
  fonts: () => import("./pages/fonts"),
  personas: () => import("./pages/personas"),
  changelog: () => import("./pages/changelog"),
  docs: () => import("./pages/docs"),
  notFound: () => import("./pages/not-found"),
  preview: () => import("./pages/preview"),
  specimen: () => import("./pages/specimen"),
};

const asked = new Set<string>();

/** Fetches the code of a page (and the demo of a component page) while the pointer is on its link. */
export function preload(to: string) {
  const path = to.split(/[?#]/)[0] ?? "";
  if (asked.has(path)) return;
  asked.add(path);
  const [, first = "", second] = path.split("/");
  const ignore = () => asked.delete(path);
  if (first === "components") {
    void Promise.all([pages.browse(), second ? pages.component() : pages.components()]).catch(ignore);
    if (second)
      void import("./catalog")
        .then(({ entry, loadDemo }) => {
          const item = entry(second);
          return item && loadDemo(item);
        })
        .catch(ignore);
    return;
  }
  const key = first === "" ? "home" : first === "theme" ? "studio" : first;
  if (key in pages) void pages[key as keyof typeof pages]().catch(ignore);
}
