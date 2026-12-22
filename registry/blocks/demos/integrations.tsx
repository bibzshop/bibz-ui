import { DEFAULT_INTEGRATIONS, type IntegrationItem, Integrations } from "@/registry/blocks/ui/integrations";

export const layout = "padded";

const test = async (item: IntegrationItem) => ({ ok: true, detail: `${item.name} answered in 84 ms.` });

export default function IntegrationsDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <Integrations onTestConnection={test} />
    </div>
  );
}

export const variants = {
  "Settings open": () => (
    <div className="mx-auto w-full max-w-5xl">
      <Integrations defaultSelectedId="github-actions" onTestConnection={test} />
    </div>
  ),
  "All working": () => (
    <div className="mx-auto w-full max-w-5xl">
      <Integrations
        defaultItems={DEFAULT_INTEGRATIONS.map((item) => (item.connected ? { ...item, status: "connected" } : item))}
      />
    </div>
  ),
  "Nothing connected": () => (
    <div className="mx-auto w-full max-w-5xl">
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
  Loading: () => (
    <div className="mx-auto w-full max-w-5xl">
      <Integrations loading />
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
    description: "Runs behind “Test connection”; no button without it.",
  },
  {
    name: "defaultSelectedId",
    type: "string | null",
    default: "null",
    description: "The integration whose settings are open at first.",
  },
  { name: "loading", type: "boolean", default: "false", description: "Placeholders instead of the catalogue." },
];
