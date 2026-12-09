import { DEFAULT_INTEGRATIONS, Integrations } from "@/registry/blocks/ui/integrations";

export const layout = "padded";

export default function IntegrationsDemo() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <Integrations />
    </div>
  );
}

export const variants = {
  "Configuration drawer open": () => (
    <div className="mx-auto w-full max-w-6xl">
      <Integrations defaultSelectedId="postgres-cdc" />
    </div>
  ),
  "All healthy": () => (
    <div className="mx-auto w-full max-w-6xl">
      <Integrations
        defaultItems={DEFAULT_INTEGRATIONS.map((item) => (item.connected ? { ...item, status: "connected" } : item))}
      />
    </div>
  ),
  "Fresh workspace": () => (
    <div className="mx-auto w-full max-w-6xl">
      <Integrations
        defaultItems={DEFAULT_INTEGRATIONS.map((item) => ({
          ...item,
          connected: false,
          status: "disconnected",
          lastSyncAt: undefined,
        }))}
      />
    </div>
  ),
};

export const props = [
  {
    name: "items / defaultItems",
    type: "IntegrationItem[]",
    default: "DEFAULT_INTEGRATIONS",
    description: "Controlled or initial catalog of third-party integrations.",
  },
  {
    name: "onItemsChange",
    type: "(items: IntegrationItem[]) => void",
    description: "Fires when an integration is connected, disconnected, or reconfigured.",
  },
  {
    name: "onTestConnection",
    type: "(item) => Promise<{ ok, detail }>",
    description: "Optional custom async probe for the 'Test connection' button.",
  },
  {
    name: "defaultSelectedId",
    type: "string | null",
    default: "null",
    description: "Optional integration ID whose configuration panel starts open.",
  },
];
