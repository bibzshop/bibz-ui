import * as React from "react";
import { JsonInspector } from "@/registry/data/ui/json-inspector";

export const layout = "padded";

const WEBHOOK_PAYLOAD = {
  id: "evt_1P9xK2LkdIwHu7ix90mN",
  type: "invoice.paid",
  api_version: "2026-04-01",
  livemode: true,
  created: 1775829140,
  data: {
    object: {
      id: "in_1P9xK1LkdIwHu7ixA4eR",
      customer: "cus_Q8mL29vP0x",
      currency: "eur",
      amount_paid: 4900,
      status: "paid",
      auto_advance: true,
      discount: null,
      lines: [
        {
          id: "il_1001",
          description: "Bibz Pro · Monthly seat",
          quantity: 2,
          unit_amount: 2450,
          proration: false,
        },
        {
          id: "il_1002",
          description: "Edge telemetry overage",
          quantity: 1,
          unit_amount: 0,
          proration: false,
        },
      ],
      metadata: {
        workspace_id: "ws_9182",
        region: "eu-west-3",
      },
    },
  },
};

const CONFIG_V1 = {
  service: "billing-worker",
  replicas: 2,
  timeoutMs: 5000,
  retry: {
    attempts: 3,
    backoff: "linear",
  },
  features: {
    webhooksV2: false,
    legacyExport: true,
  },
  regions: ["eu-west-3", "us-east-1"],
};

const CONFIG_V2 = {
  service: "billing-worker",
  replicas: 4,
  timeoutMs: 5000,
  retry: {
    attempts: 5,
    backoff: "exponential",
    jitter: true,
  },
  features: {
    webhooksV2: true,
    auditStream: true,
  },
  regions: ["eu-west-3", "us-east-1", "ap-northeast-1"],
};

export default function JsonInspectorDemo() {
  const [copiedNote, setCopiedNote] = React.useState<string | null>(null);

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Stripe-style webhook payload · hover any row to copy path or value</span>
        {copiedNote && <span className="font-mono text-primary">{copiedNote}</span>}
      </div>
      <JsonInspector
        data={WEBHOOK_PAYLOAD}
        defaultExpandDepth={3}
        maxHeight={360}
        onCopy={(text, kind) => setCopiedNote(`Copied ${kind}: ${text.slice(0, 42)}`)}
      />
    </div>
  );
}

export const variants = {
  DiffMode: () => <JsonInspector data={CONFIG_V2} compareWith={CONFIG_V1} defaultExpandDepth={3} rootName="config" />,
  CollapsedDefault: () => <JsonInspector data={WEBHOOK_PAYLOAD} defaultExpandDepth={1} />,
  MinimalNoToolbar: () => <JsonInspector data={CONFIG_V2} showToolbar={false} defaultExpandDepth={2} />,
};

export const props = [
  {
    name: "data",
    type: "unknown",
    description: "Primary JSON-compatible object, array, or primitive to inspect.",
  },
  {
    name: "compareWith",
    type: "unknown",
    description:
      "Optional baseline snapshot; activates structural diff mode highlighting added, removed, and changed keys.",
  },
  {
    name: "defaultExpandDepth",
    type: "number",
    default: "2",
    description: "Number of tree depth levels expanded on initial render.",
  },
  {
    name: "searchable",
    type: "boolean",
    default: "true",
    description: "Enables live key and value filtering with match counts.",
  },
  {
    name: "showToolbar",
    type: "boolean",
    default: "true",
    description: "Shows the toolbar with search, diff counters, and expand/collapse controls.",
  },
  {
    name: "rootName",
    type: "string",
    default: '"$"',
    description: "Root prefix used when copying JSONPath expressions.",
  },
  {
    name: "maxHeight",
    type: "number | string",
    description: "Optional maximum height of the scrollable tree viewport.",
  },
  {
    name: "onCopy",
    type: '(text: string, kind: "path" | "value") => void',
    description: "Callback invoked when a user copies a node path or formatted value.",
  },
];
