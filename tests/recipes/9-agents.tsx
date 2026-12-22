/**
 * Agents screen: a team roster beside the agent editor, and a wizard to create one
 * Add: agent-roster agent-editor button
 * The roster selects; the editor edits a plain `AgentDraft` you own (save it where you like). "New agent" swaps the editor for `AgentWizard`, which starts from your templates. The two columns stack on a phone. Option lists (models, tools, skills…) are props.
 */
import * as React from "react";
import {
  type AgentDraft,
  AgentEditor,
  type AgentEditorOptions,
  AgentWizard,
  EMPTY_AGENT_DRAFT,
} from "@/registry/agents/ui/agent-editor/agent-editor";
import { AgentRoster } from "@/registry/agents/ui/agent-roster";
import { Button } from "@/registry/base/ui/button";
import { Plus } from "@/registry/core/lib/icons";

const OPTIONS: AgentEditorOptions = {
  models: [
    { id: "opus", name: "Opus" },
    { id: "sonnet", name: "Sonnet" },
  ],
  tools: [
    { value: "Read", label: "Read", group: "Files" },
    { value: "Edit", label: "Edit", group: "Files", risky: true },
    { value: "Bash", label: "Bash", group: "Shell", risky: true },
  ],
  teams: [{ value: "core", label: "Core team" }],
  templates: [
    {
      id: "reviewer",
      name: "Reviewer",
      description: "Reads diffs, changes nothing.",
      draft: { permissionMode: "plan" },
    },
  ],
};

export default function AgentsScreen() {
  const [agents, setAgents] = React.useState<Record<string, AgentDraft>>({
    builder: { ...EMPTY_AGENT_DRAFT, name: "Builder", description: "Implements tickets.", team: "core" },
  });
  const [selected, setSelected] = React.useState<string | "new">("builder");
  const teams = [
    {
      id: "core",
      name: "Core team",
      agents: Object.entries(agents).map(([id, a]) => ({
        id,
        name: a.name,
        description: a.description,
        ...(a.look ? { look: a.look } : {}),
      })),
    },
  ];

  return (
    <div className="grid gap-6 p-4 md:h-dvh md:grid-cols-[16rem_1fr] md:p-6">
      <aside className="flex flex-col gap-2">
        <Button size="sm" variant="outline" onClick={() => setSelected("new")}>
          <Plus /> New agent
        </Button>
        <AgentRoster teams={teams} value={selected === "new" ? undefined : selected} onValueChange={setSelected} />
      </aside>
      <main className="min-w-0 md:overflow-y-auto">
        {selected === "new" ? (
          <AgentWizard
            options={OPTIONS}
            onComplete={(draft) => {
              const id = crypto.randomUUID();
              setAgents((all) => ({ ...all, [id]: draft }));
              setSelected(id);
            }}
          />
        ) : agents[selected] ? (
          <AgentEditor
            key={selected}
            value={agents[selected]}
            onChange={(draft) => setAgents((all) => ({ ...all, [selected]: draft }))}
            options={OPTIONS}
            preview
          />
        ) : null}
      </main>
    </div>
  );
}
