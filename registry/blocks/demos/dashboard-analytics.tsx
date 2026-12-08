import "@/registry/data/ui/dashboard/dashboard.css";
import { DashboardAnalytics } from "@/registry/blocks/ui/dashboard-analytics";

export const layout = "fullscreen";

export default function DashboardAnalyticsDemo() {
  return (
    <div className="p-6">
      <DashboardAnalytics />
    </div>
  );
}
