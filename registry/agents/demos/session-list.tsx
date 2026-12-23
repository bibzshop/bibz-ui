import * as React from "react";

import { type BotLook, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { SessionList, type SessionSummary } from "@/registry/agents/ui/session-list/session-list";
import { Card } from "@/registry/base/ui/card";

const NOW = Date.now();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const look = (patch: Partial<BotLook>): BotLook => ({ ...DEFAULT_BOT_LOOK, ...patch });
const BUILDER = { name: "Builder", look: DEFAULT_BOT_LOOK };
const REVIEWER = { name: "Reviewer", look: look({ head: "tv", eyes: "visor", hat: "crown", color: "cobalt" }) };
const WRITER = { name: "Docs writer", look: look({ head: "round", ears: "cat", face: "glasses", color: "flamingo" }) };

const SESSIONS: SessionSummary[] = [
  {
    id: "s1",
    title: "Add the billing webhook",
    agent: BUILDER,
    status: "working",
    startedAt: NOW - 4 * MIN - 12_000,
    updatedAt: NOW - 5_000,
    preview: "Running the test suite…",
  },
  {
    id: "s2",
    title: "Review PR #482",
    agent: REVIEWER,
    status: "waiting",
    startedAt: NOW - 40 * MIN,
    updatedAt: NOW - 12 * MIN,
    attention: true,
    preview: "May I run the migration?",
  },
  {
    id: "s3",
    title: "Changelog for 2.4",
    agent: WRITER,
    status: "done",
    startedAt: NOW - 3 * HOUR,
    updatedAt: NOW - 2 * HOUR,
    unread: true,
  },
  {
    id: "s4",
    title: "Flaky login test",
    agent: BUILDER,
    status: "error",
    startedAt: NOW - DAY - 2 * HOUR,
    updatedAt: NOW - DAY - HOUR,
    preview: "API error",
  },
  {
    id: "s5",
    title: "Translate the onboarding",
    agent: WRITER,
    status: "idle",
    startedAt: NOW - 4 * DAY,
    updatedAt: NOW - 4 * DAY,
  },
  { id: "s6", title: "", status: "idle", startedAt: NOW - 20 * DAY, updatedAt: NOW - 20 * DAY },
  {
    id: "s7",
    title: "Spike: local embeddings",
    agent: REVIEWER,
    status: "done",
    startedAt: NOW - 70 * DAY,
    updatedAt: NOW - 70 * DAY,
  },
];

export default function SessionListDemo() {
  const [sessions, setSessions] = React.useState(SESSIONS);
  const [current, setCurrent] = React.useState("s1");
  return (
    <Card className="w-full max-w-sm gap-0 p-2">
      <SessionList
        sessions={sessions}
        value={current}
        onValueChange={setCurrent}
        onRename={(id, title) => setSessions((all) => all.map((s) => (s.id === id ? { ...s, title } : s)))}
        onDelete={(id) => setSessions((all) => all.filter((s) => s.id !== id))}
      />
    </Card>
  );
}

export const variants = {
  "Filtered by a query": () => <SessionList className="w-full max-w-sm" sessions={SESSIONS} defaultQuery="review" />,
  "Narrow, no search, read-only": () => (
    <div className="w-60 rounded-(--card-radius) border border-line p-1">
      <SessionList sessions={SESSIONS.slice(0, 4)} searchable={false} defaultValue="s2" />
    </div>
  ),
  Empty: () => <SessionList className="w-full max-w-sm" sessions={[]} />,
};

export const props = [
  {
    name: "sessions",
    type: "{ id; title; agent?; status?; startedAt; updatedAt; unread?; attention?; preview? }[]",
    description: "Grouped by the date of updatedAt, newest first.",
  },
  { name: "value / defaultValue / onValueChange", type: "string", description: "The open session." },
  { name: "query / defaultQuery / onQueryChange", type: "string", description: "Filters on title, agent and preview." },
  { name: "searchable", type: "boolean", default: "true", description: "Shows the search field." },
  { name: "onRename", type: "(id, title) => void", description: "Adds Rename to the menu (and F2)." },
  { name: "onDelete", type: "(id) => void", description: "Adds Delete to the menu." },
  { name: "now", type: "number", description: "A fixed clock for ages; live by default." },
  { name: "labels", type: "Partial<SessionListLabels>", description: "Every word, English by default." },
  {
    name: "ElapsedText",
    type: "{ active; format(now); intervalMs? }",
    description: "The live leaf: its own clock, paused while the page is hidden.",
  },
];
