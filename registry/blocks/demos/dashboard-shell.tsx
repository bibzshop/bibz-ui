import { DashboardShell } from "@/registry/blocks/ui/dashboard-shell";

export const layout = "fullscreen";

export default function DashboardShellDemo() {
  return (
    <div className="h-svh min-h-[44rem] w-full">
      <DashboardShell contained />
    </div>
  );
}

export const variants = {
  "Dot chart mode": () => (
    <div className="h-[46rem] w-full">
      <DashboardShell contained defaultChartMode="dot" defaultPeriod="7d" />
    </div>
  ),
  "Dither mode on Revenue Flow": () => (
    <div className="h-[46rem] w-full">
      <DashboardShell contained defaultChartMode="dither" defaultTab="flow" />
    </div>
  ),
  "Service Uptime view": () => (
    <div className="h-[46rem] w-full">
      <DashboardShell contained defaultTab="uptime" />
    </div>
  ),
  "Flyout sidebar": () => (
    <div className="h-[46rem] w-full">
      <DashboardShell contained sidebarAppearance={{ design: "flyout", variant: "floating" }} />
    </div>
  ),
};

export const props = [
  {
    name: "brand",
    type: "string",
    default: '"Halden Telemetry"',
    description: "Workspace brand label shown in the sidebar header.",
  },
  {
    name: "defaultPeriod",
    type: '"7d" | "30d" | "90d" | "12m"',
    default: '"30d"',
    description: "Initial reporting period for KPI cards and charts.",
  },
  {
    name: "defaultChartMode",
    type: '"default" | "dot" | "dither"',
    default: '"default"',
    description: "Initial visual mode for Recharts and Sankey panels.",
  },
  {
    name: "defaultTab",
    type: '"overview" | "flow" | "uptime"',
    default: '"overview"',
    description: "Initial active analytics panel.",
  },
  {
    name: "contained",
    type: "boolean",
    default: "false",
    description: "Keeps the collapsible sidebar contained inside its parent box.",
  },
  {
    name: "sidebarAppearance / onSidebarAppearanceChange",
    type: "Partial<SidebarAppearance> / (appearance) => void",
    default: '{ collapsible: "icon" }',
    description:
      "The sidebar's design, collapse, hover and mobile modes; the toggle and its separator hide when it cannot fold.",
  },
  {
    name: "onChartModeChange",
    type: "(mode: ChartMode) => void",
    description: "Fires when the user toggles Default, Dot, or Dither mode.",
  },
  {
    name: "onPeriodChange",
    type: "(period: DashboardPeriod) => void",
    description: "Fires when the user selects a new reporting period.",
  },
];
