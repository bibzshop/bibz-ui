import * as React from "react";
import { type BotLook, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { PermissionApproval, QuestionApproval } from "@/registry/ai/ui/approval-card/approval-variants";
import {
  type CommandAgent,
  CommandCenter,
  type CommandNeed,
  type CommandResult,
  type CommandRun,
} from "@/registry/blocks/ui/command-center";

export const layout = "fullscreen";

const look = (more: Partial<BotLook>): BotLook => ({ ...DEFAULT_BOT_LOOK, ...more });
const BUILDER: CommandAgent = { id: "builder", name: "Builder", role: "Writes and tests code", look: DEFAULT_BOT_LOOK };
const REVIEWER: CommandAgent = {
  id: "reviewer",
  name: "Reviewer",
  role: "Reads every diff twice",
  look: look({ head: "tv", eyes: "visor", hat: "crown", color: "cobalt" }),
};
const OPS: CommandAgent = {
  id: "ops",
  name: "Ops",
  role: "Deploys and watches",
  look: look({ head: "capsule", eyes: "pixel", antenna: "bolt", color: "jade" }),
};
const SCOUT: CommandAgent = {
  id: "scout",
  name: "Scout",
  role: "Reads the web and the docs",
  look: look({ head: "dome", eyes: "anime", hat: "beanie", color: "gold" }),
};
const AGENTS = [BUILDER, REVIEWER, OPS, SCOUT];

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const RUNS: CommandRun[] = [
  {
    id: "r1",
    agent: BUILDER,
    title: "Export invoices as CSV",
    action: "write",
    step: "Writing the serializer",
    done: 3,
    total: 6,
    startedAt: ago(7),
  },
  {
    id: "r2",
    agent: REVIEWER,
    title: "Review pull request 482",
    action: "tool",
    step: "Reading 14 files",
    done: 1,
    total: 3,
    startedAt: ago(2),
  },
  {
    id: "r3",
    agent: SCOUT,
    title: "Compare three PDF libraries",
    action: "search",
    step: "Searching for licences",
    startedAt: ago(12),
  },
];
const RECENT: CommandResult[] = [
  { id: "d1", title: "Fix the crash on empty drafts", status: "done", result: "Merged, 3 files", at: ago(38) },
  { id: "d2", title: "Nightly dependency update", status: "failed", result: "2 tests fail on Safari", at: ago(190) },
  { id: "d3", title: "Rename currency in fixtures", status: "done", result: "Pull request 479", at: ago(260) },
  { id: "d4", title: "Draft the 4.2 release notes", status: "done", result: "620 words", at: ago(1_500) },
  { id: "d5", title: "Move images to the new bucket", status: "stopped", result: "Stopped by you", at: ago(1_640) },
];

function LiveCenter() {
  const [runs, setRuns] = React.useState(RUNS);
  const [answered, setAnswered] = React.useState<string[]>([]);
  const answer = (id: string) => setAnswered((all) => [...all, id]);
  const needs: CommandNeed[] = [
    {
      id: "migrate",
      agent: OPS,
      title: "Run the migration on staging?",
      since: ago(4),
      content: (
        <PermissionApproval
          tool="Bash"
          heading="Run a command"
          target="pnpm db:migrate --env staging"
          notes={["Adds one column to invoices", "Can be undone"]}
          onResolve={() => answer("migrate")}
        />
      ),
    },
    {
      id: "format",
      agent: BUILDER,
      title: "Which date format in the export?",
      since: ago(1),
      content: (
        <QuestionApproval
          questions={[
            {
              question: "Which date format should the export use?",
              options: [
                { label: "2026-12-22", description: "Sorts well, no doubt about the month." },
                { label: "Dec 22, 2026", description: "As on the invoice itself." },
              ],
            },
          ]}
          onResolve={() => answer("format")}
        />
      ),
    },
  ];
  return (
    <CommandCenter
      needs={needs.filter((need) => !answered.includes(need.id))}
      runs={runs}
      recent={RECENT}
      agents={AGENTS}
      locale="en-US"
      onOpen={() => {}}
      onStop={(id) => setRuns((all) => all.filter((run) => run.id !== id))}
      onSubmit={({ text, agentId }) =>
        setRuns((all) => [
          {
            id: `r${Date.now()}`,
            agent: AGENTS.find((a) => a.id === agentId) ?? BUILDER,
            title: text,
            step: "Thinking it through",
            startedAt: new Date(),
          },
          ...all,
        ])
      }
    />
  );
}

export default function CommandCenterDemo() {
  return <LiveCenter />;
}

const frame = "h-[34rem] w-full overflow-hidden rounded-(--card-radius) border border-line";
const SUGGESTIONS = [
  { title: "Find why the last build was slow", description: "Reads the logs, changes nothing" },
  { title: "Write tests for the invoice export" },
  { title: "Summarise what changed this week" },
];

export const variants = {
  "All quiet": () => (
    <div className={frame}>
      <CommandCenter agents={AGENTS} suggestions={SUGGESTIONS} locale="en-US" />
    </div>
  ),
  Offline: () => (
    <div className={frame}>
      <CommandCenter
        agents={AGENTS}
        recent={RECENT.slice(0, 3)}
        offline="Mac mini does not answer. Runs continue there; you will see them when it is back."
        locale="en-US"
      />
    </div>
  ),
  Loading: () => (
    <div className={frame}>
      <CommandCenter agents={AGENTS} loading />
    </div>
  ),
};

export const props = [
  {
    name: "needs",
    type: "{ id, agent, title, since, content }[]",
    description: "What waits for a person, oldest first. `content` answers it: an approval card, a question, a diff.",
  },
  {
    name: "runs",
    type: "{ id, agent, title, action?, step, done?, total?, startedAt }[]",
    description: "`step` is what it does right now; with `total`, the steps show as short bars.",
  },
  { name: "recent", type: '{ id, title, status: "done" | "failed" | "stopped", result?, at }[]' },
  { name: "agents", type: "{ id, name, look?, role? }[]", description: "The choice under the prompt." },
  { name: "agentId / defaultAgentId / onAgentChange", type: "string", default: "the first" },
  { name: "onSubmit", type: "({ text, agentId }) => void", description: "From the prompt, or a suggestion." },
  { name: "onOpen / onStop", type: "(id) => void", description: "Without `onStop`, no stop button." },
  { name: "suggestions", type: "{ title, description? }[]", description: "Shown when nothing runs and nothing waits." },
  { name: "offline / loading", type: "ReactNode / boolean", description: "Offline says why, and closes the prompt." },
  { name: "placeholder / locale", type: "string" },
];
