import { DashboardShell } from "@/registry/blocks/ui/dashboard-shell";

export const layout = "fullscreen";

const frame = "h-[36rem] w-full";

export default function DashboardShellDemo() {
  return (
    <div className="h-svh w-full">
      <DashboardShell contained onExport={() => {}} />
    </div>
  );
}

export const variants = {
  Sources: () => (
    <div className={frame}>
      <DashboardShell contained defaultView="sources" />
    </div>
  ),
  Uptime: () => (
    <div className={frame}>
      <DashboardShell contained defaultView="uptime" />
    </div>
  ),
  "Dithered chart, floating sidebar": () => (
    <div className={frame}>
      <DashboardShell
        contained
        chartMode="dither"
        defaultMetric="customers"
        sidebarAppearance={{ design: "flyout", variant: "floating" }}
      />
    </div>
  ),
  Loading: () => (
    <div className={frame}>
      <DashboardShell contained loading />
    </div>
  ),
};

export const props = [
  {
    name: "data",
    type: "Partial<Record<DashboardPeriod, DashboardMetric[]>>",
    description: "Per period: label, value, delta, format, `lowerIsBetter`, and the points of the chart.",
  },
  {
    name: "period / defaultPeriod / onPeriodChange",
    type: '"7d" | "30d" | "90d" | "12m"',
    default: '"30d"',
    description: "The period of the top bar.",
  },
  {
    name: "sources / uptime",
    type: "DashboardSources / DashboardUptime",
    description: "The two other views; with your own `data`, a view without its prop is not shown.",
  },
  { name: "defaultView", type: '"overview" | "sources" | "uptime"', default: '"overview"' },
  { name: "defaultMetric", type: "string", description: "The metric drawn first; default the first one." },
  {
    name: "chartMode",
    type: '"default" | "dot" | "dither"',
    default: '"default"',
    description: "How the charts are filled.",
  },
  { name: "loading", type: "boolean", default: "false", description: "Skeletons in place of the figures." },
  { name: "onExport", type: "(period) => void", description: "Adds the export button." },
  { name: "locale / currency", type: "string", default: '"en-US" / "USD"' },
  { name: "brand", type: "string", default: '"Halden"' },
  { name: "contained", type: "boolean", default: "false", description: "Keeps the sidebar inside its parent box." },
  {
    name: "sidebarAppearance / onSidebarAppearanceChange",
    type: "Partial<SidebarAppearance> / (appearance) => void",
    default: '{ collapsible: "icon" }',
    description: "The sidebar's design, collapse, hover and mobile modes.",
  },
];
