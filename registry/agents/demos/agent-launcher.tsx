import * as React from "react";

import {
  type AgentLaunch,
  AgentLauncher,
  AgentLauncherPanel,
  type LaunchableAgent,
} from "@/registry/agents/ui/agent-launcher";
import { DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { Play } from "@/registry/core/lib/icons";

const AGENTS: LaunchableAgent[] = [
  {
    id: "builder",
    name: "Builder",
    description: "Implements a ticket end to end, tests first.",
    look: DEFAULT_BOT_LOOK,
    model: "opus-4.5",
    permissionMode: "acceptEdits",
  },
  {
    id: "reviewer",
    name: "Reviewer",
    description: "Reads every diff before it merges.",
    look: { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" },
    model: "gpt-5-codex",
    permissionMode: "plan",
  },
  {
    id: "writer",
    name: "Docs writer",
    description: "Keeps the README and the changelog true.",
    look: { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" },
  },
  { id: "ada", name: "Ada", description: "No mascot: initials." },
];

const PROJECTS = [
  { value: "web", label: "acme/web" },
  { value: "api", label: "acme/api" },
];

const MODELS = [
  { id: "opus-4.5", name: "Opus 4.5" },
  { id: "sonnet-4.5", name: "Sonnet 4.5" },
];

export const layout = "padded";

export default function AgentLauncherDemo() {
  const [last, setLast] = React.useState<AgentLaunch | null>(null);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Card className="gap-0 overflow-hidden p-0">
        <AgentLauncherPanel agents={AGENTS} projects={PROJECTS} models={MODELS} onLaunch={setLast} />
      </Card>
      {last ? (
        <p className="m-0 text-xs text-muted-foreground">
          onLaunch: {last.agentId} · {last.projectId} · {last.permissionMode} · “{last.prompt}”
        </p>
      ) : null}
    </div>
  );
}

function InDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Play /> Launch an agent
      </Button>
      <AgentLauncher
        open={open}
        onOpenChange={setOpen}
        agents={AGENTS}
        projects={PROJECTS}
        models={MODELS}
        defaultAgentId="reviewer"
        onLaunch={() => setOpen(false)}
      />
    </>
  );
}

export const variants = {
  "In a dialog": InDialog,
  Launching: () => (
    <Card className="w-full max-w-xl gap-0 overflow-hidden p-0">
      <AgentLauncherPanel agents={AGENTS.slice(0, 2)} projects={PROJECTS} pending />
    </Card>
  ),
};

export const props = [
  {
    name: "agents",
    type: "(AgentSummary & { permissionMode? })[]",
    description: "The strip of faces; the first is chosen by default.",
  },
  { name: "agentId / defaultAgentId / onAgentChange", type: "string", description: "The chosen agent." },
  { name: "projects", type: "{ value; label }[]", description: "The project chip's choices." },
  { name: "defaultProjectId", type: "string", description: "The project chosen at first." },
  { name: "models", type: "{ id; name }[]", description: "The model chip's choices; empty keeps the agent's." },
  {
    name: "onLaunch",
    type: "({ agentId, projectId, prompt, model, permissionMode }) => void",
    description: "Enter or the button; nothing runs here.",
  },
  { name: "pending", type: "boolean", default: "false", description: "Shows Launching… and blocks a second launch." },
  { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "AgentLauncher only: the Dialog." },
  { name: "labels", type: "Partial<AgentLauncherLabels>", description: "Every word, English by default." },
];
