import "@/registry/data/ui/dashboard/dashboard.css";
import { DashboardAnalytics } from "@/registry/blocks/ui/dashboard-analytics";

export const layout = "padded";

export default function DashboardAnalyticsDemo() {
  return <DashboardAnalytics />;
}

export const variants = {
  Loading: () => <DashboardAnalytics loading />,
  "Read only": () => <DashboardAnalytics interaction="static" variant="plain" />,
};

export const props = [
  { name: "data", type: "Record<string, WidgetData>", description: "One payload per tile (see `dashboard`)." },
  { name: "channels", type: "AnalyticsChannel[]", description: "{ channel, visits, conversions } per source." },
  { name: "loading", type: "boolean", default: "false", description: "Every tile shows its skeleton." },
  { name: "layout", type: "DashboardGridLayout", description: "Saved placements." },
  { name: "onLayoutChange", type: "(layout) => void", description: "Every move or resize." },
  {
    name: "interaction",
    type: '"free" | "reorder" | "resize" | "static"',
    default: '"free"',
    description: "What Customize unlocks; `static` hides the button.",
  },
  { name: "title / description", type: "ReactNode", description: "Heading and the line under it." },
];
