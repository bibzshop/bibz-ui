import { PageShell } from "@/registry/blocks/ui/page-shell";

export const layout = "fullscreen";

export default function PageShellDemo() {
  return (
    <div className="min-h-[42rem] w-full">
      <PageShell bannerEffect="grainient" />
    </div>
  );
}

export const variants = {
  "Empty state": () => (
    <div className="min-h-[34rem] w-full">
      <PageShell
        eyebrow="Workspace"
        title="Webhooks"
        description="Deliver signed event payloads to your downstream endpoints."
        aside={null}
        empty
        emptyTitle="No webhook endpoints configured"
        emptyDescription="Create an endpoint to receive real-time notifications for deployments and billing events."
      />
    </div>
  ),
  "Left aside with Dither banner": () => (
    <div className="min-h-[36rem] w-full">
      <PageShell bannerEffect="dither" asidePosition="left" />
    </div>
  ),
};

export const props = [
  { name: "breadcrumb", type: "string[]", description: "Breadcrumb path segments displayed above the page heading." },
  { name: "eyebrow", type: "ReactNode", description: "Small uppercase context label above the title." },
  { name: "title", type: "ReactNode", description: "Main display heading rendered in PageHeader." },
  { name: "description", type: "ReactNode", description: "Supporting summary copy under the title." },
  { name: "actions", type: "ReactNode", description: "Right-aligned header actions." },
  {
    name: "tabs / activeTab / onTabChange",
    type: "PageShellTab[] / string / (id) => void",
    description: "Header tab bar items and selection state.",
  },
  {
    name: "banner / bannerEffect",
    type: "ReactNode / EffectSurfaceKind",
    default: '"none"',
    description: "Optional announcement banner wrapped in an EffectSurface.",
  },
  {
    name: "aside / asidePosition",
    type: "ReactNode | null / 'left' | 'right'",
    default: '"right"',
    description: "Optional responsive sidebar rail beside the main content.",
  },
  { name: "empty", type: "boolean", default: "false", description: "Renders the built-in Empty state view." },
];
