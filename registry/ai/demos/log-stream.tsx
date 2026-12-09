import { useEffect, useState } from "react";

import { LogStream, type LogStreamEntry } from "@/registry/ai/ui/log-stream";

const SEED_ENTRIES: LogStreamEntry[] = [
  {
    id: "evt-01",
    timestamp: "2026-04-10T14:20:01.104Z",
    level: "info",
    service: "gateway",
    message: "POST /v2/agent/runs accepted",
    durationMs: 24,
    statusCode: 202,
    metadata: { runId: "run_9f2a1", model: "claude-sonnet-4", region: "eu-west-1" },
  },
  {
    id: "evt-02",
    timestamp: "2026-04-10T14:20:01.248Z",
    level: "debug",
    service: "planner",
    message: "Loaded 14 workspace rules from cache",
    durationMs: 8,
    metadata: { cacheHit: true, rulesBytes: 4280 },
  },
  {
    id: "evt-03",
    timestamp: "2026-04-10T14:20:01.612Z",
    level: "info",
    service: "tool-runner",
    message: "Executed sql.explain on orders_replica",
    durationMs: 142,
    statusCode: 200,
    metadata: { rowsScanned: 1840, indexUsed: "idx_orders_tenant_created" },
  },
  {
    id: "evt-04",
    timestamp: "2026-04-10T14:20:02.094Z",
    level: "warn",
    service: "payments-api",
    message: "Webhook delivery slow — retrying with exponential backoff",
    durationMs: 486,
    statusCode: 429,
    metadata: { attempt: 2, maxAttempts: 5, retryAfterMs: 1200, endpoint: "stripe.webhooks" },
  },
  {
    id: "evt-05",
    timestamp: "2026-04-10T14:20:02.310Z",
    level: "info",
    service: "embeddings",
    message: "Indexed 32 document chunks into vector store",
    durationMs: 96,
    statusCode: 200,
    metadata: { chunks: 32, dimensions: 1536, namespace: "docs-v7" },
  },
  {
    id: "evt-06",
    timestamp: "2026-04-10T14:20:02.885Z",
    level: "error",
    service: "payments-api",
    message: "Upstream ledger timeout after 1200ms",
    durationMs: 1204,
    statusCode: 504,
    metadata: {
      traceId: "tr_88b2e19c",
      upstream: "ledger-eu-02.internal",
      timeoutMs: 1200,
      idempotencyKey: "idem_4410a",
    },
  },
  {
    id: "evt-07",
    timestamp: "2026-04-10T14:20:03.112Z",
    level: "debug",
    service: "circuit-breaker",
    message: "Half-open probe scheduled for ledger-eu-02",
    durationMs: 4,
    metadata: { failureRate: 0.18, windowSec: 30 },
  },
  {
    id: "evt-08",
    timestamp: "2026-04-10T14:20:03.402Z",
    level: "info",
    service: "payments-api",
    message: "Failover routed to ledger-eu-01",
    durationMs: 68,
    statusCode: 200,
    metadata: { failoverMs: 19, primary: "ledger-eu-01" },
  },
  {
    id: "evt-09",
    timestamp: "2026-04-10T14:20:03.918Z",
    level: "warn",
    service: "auth-edge",
    message: "JWKS key rotation approaching expiry window",
    durationMs: 312,
    statusCode: 200,
    metadata: { kid: "key_2026_q2", expiresInHours: 6 },
  },
  {
    id: "evt-10",
    timestamp: "2026-04-10T14:20:04.220Z",
    level: "info",
    service: "gateway",
    message: "Streamed final agent response (412 tokens)",
    durationMs: 184,
    statusCode: 200,
    metadata: { runId: "run_9f2a1", inputTokens: 1920, outputTokens: 412, costUsd: 0.011 },
  },
];

const STREAM_BATCH: LogStreamEntry[] = [
  {
    id: "evt-11",
    timestamp: "2026-04-10T14:20:05.012Z",
    level: "debug",
    service: "planner",
    message: "Compacted conversation checkpoint to 2.1 KB",
    durationMs: 11,
    metadata: { checkpointId: "chk_190" },
  },
  {
    id: "evt-12",
    timestamp: "2026-04-10T14:20:05.640Z",
    level: "info",
    service: "tool-runner",
    message: "GET /v2/deployments/latest",
    durationMs: 54,
    statusCode: 200,
    metadata: { sha: "a83c91d", env: "staging" },
  },
  {
    id: "evt-13",
    timestamp: "2026-04-10T14:20:06.190Z",
    level: "warn",
    service: "search-index",
    message: "Shard replica lag exceeded 250ms threshold",
    durationMs: 348,
    metadata: { shard: "orders-04", lagMs: 348 },
  },
  {
    id: "evt-14",
    timestamp: "2026-04-10T14:20:06.920Z",
    level: "error",
    service: "worker-pdf",
    message: "Failed to render invoice template: missing font subset",
    durationMs: 890,
    statusCode: 500,
    metadata: { invoiceId: "inv_7721", font: "GeistMono-Medium" },
  },
  {
    id: "evt-15",
    timestamp: "2026-04-10T14:20:07.410Z",
    level: "info",
    service: "gateway",
    message: "Health check passed across 6 pods",
    durationMs: 18,
    statusCode: 200,
    metadata: { healthyPods: 6, totalPods: 6 },
  },
  {
    id: "evt-16",
    timestamp: "2026-04-10T14:20:08.155Z",
    level: "info",
    service: "tool-runner",
    message: "Completed git.diff inspection on 4 files",
    durationMs: 73,
    statusCode: 200,
    metadata: { filesChanged: 4, insertions: 128, deletions: 19 },
  },
];

export default function LogStreamDemo() {
  const [entries, setEntries] = useState<LogStreamEntry[]>(SEED_ENTRIES);

  useEffect(() => {
    let index = 0;
    const id = window.setInterval(() => {
      const next = STREAM_BATCH[index];
      if (!next) {
        window.clearInterval(id);
        return;
      }
      index += 1;
      setEntries((prev) => [...prev, next]);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return <LogStream entries={entries} className="h-[26rem] w-[46rem] max-w-full" />;
}

export const variants = {
  "Warnings & Errors": () => (
    <LogStream entries={SEED_ENTRIES} defaultLevels={["warn", "error"]} className="h-72 w-[46rem] max-w-full" />
  ),
  Paused: () => <LogStream entries={SEED_ENTRIES} defaultFollow={false} className="h-72 w-[46rem] max-w-full" />,
  Empty: () => <LogStream entries={[]} className="h-44 w-[40rem] max-w-full" />,
};

export const props = [
  {
    name: "entries",
    type: "readonly LogStreamEntry[]",
    description:
      "Structured log events with id, timestamp, level, message, and optional service, durationMs, statusCode, metadata.",
  },
  {
    name: "follow / defaultFollow / onFollowChange",
    type: "boolean",
    default: "true",
    description: "Follows incoming events live; pausing freezes the view and buffers arriving entries.",
  },
  {
    name: "query / defaultQuery / onQueryChange",
    type: "string",
    default: '""',
    description: "Full-text search across message, service, level, statusCode, and metadata JSON.",
  },
  {
    name: "defaultLevels",
    type: 'readonly ("debug" | "info" | "warn" | "error")[]',
    description: "Initial active level filter; omit to show all levels.",
  },
  {
    name: "formatTimestamp",
    type: "(value: string | number | Date) => string",
    description: "Custom timestamp formatter (defaults to deterministic HH:MM:SS.mmm).",
  },
  {
    name: "labels",
    type: "Partial<LogStreamLabels>",
    description: "Override any UI copy or aria labels.",
  },
];
