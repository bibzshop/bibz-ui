import * as React from "react";

import {
  type AgentDraft,
  AgentEditor,
  type AgentEditorOptions,
  AgentLookPicker,
  type AgentPermissionMode,
  AgentPermissionPicker,
  AgentStage,
  type AgentStageMood,
  AgentToolsPicker,
  AgentWizard,
  EMPTY_AGENT_DRAFT,
} from "@/registry/agents/ui/agent-editor/agent-editor";
import { type BotLook, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { DEFAULT_PERSONA_LOOK } from "@/registry/agents/ui/persona/persona";
import { Button } from "@/registry/base/ui/button";

const OPTIONS: AgentEditorOptions = {
  harnesses: [
    { value: "claude", label: "Claude Code" },
    { value: "codex", label: "Codex" },
    { value: "opencode", label: "OpenCode" },
  ],
  models: [
    { id: "opus-5.5", name: "Opus 5.5", description: "Deepest reasoning", contextTokens: 200_000 },
    { id: "sonnet-5.5", name: "Sonnet 5.5", description: "Fast and capable", contextTokens: 1_000_000 },
    { id: "haiku-5.5", name: "Haiku 5.5", description: "Quick tasks", contextTokens: 200_000 },
  ],
  tools: [
    { value: "Read", label: "Read", group: "Files" },
    { value: "Grep", label: "Grep", group: "Files" },
    { value: "Glob", label: "Glob", group: "Files" },
    { value: "Edit", label: "Edit", group: "Files", risky: true },
    { value: "Write", label: "Write", group: "Files", risky: true },
    { value: "Bash", label: "Bash", group: "Shell", risky: true },
    { value: "WebFetch", label: "WebFetch", group: "Web" },
    { value: "WebSearch", label: "WebSearch", group: "Web" },
    { value: "Task", label: "Task", group: "Agents" },
  ],
  skills: [
    { value: "tdd", label: "tdd" },
    { value: "code-review", label: "code-review" },
    { value: "security", label: "security" },
    { value: "release-notes", label: "release-notes" },
  ],
  mcpServers: [
    { value: "git", label: "Git host" },
    { value: "db", label: "Postgres" },
    { value: "docs", label: "Docs search" },
  ],
  teams: [
    { value: "core", label: "Core team" },
    { value: "docs", label: "Docs team" },
  ],
  parents: [
    { value: "builder", label: "Builder" },
    { value: "reviewer", label: "Reviewer" },
  ],
  templates: [
    {
      id: "reviewer",
      name: "Reviewer",
      description: "Reads diffs and comments, changes nothing.",
      look: { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" },
      persona: {
        ...DEFAULT_PERSONA_LOOK,
        design: "lowpoly",
        kind: "robot",
        eyes: "visor",
        hat: "crown",
        color: "cobalt",
      },
      draft: {
        tools: ["Read", "Grep", "Glob"],
        skills: ["code-review"],
        permissionMode: "plan",
        effort: "high",
        systemPrompt: "You review every change before it merges. Point at bugs, never rewrite.",
      },
    },
    {
      id: "builder",
      name: "Builder",
      description: "Implements a ticket end to end, tests first.",
      look: DEFAULT_BOT_LOOK,
      persona: {
        ...DEFAULT_PERSONA_LOOK,
        design: "clay",
        kind: "creature",
        eyes: "wide",
        hat: "sprout",
        color: "ember",
      },
      draft: {
        tools: ["Read", "Grep", "Glob", "Edit", "Write", "Bash"],
        skills: ["tdd"],
        permissionMode: "acceptEdits",
        model: "opus-5.5",
      },
    },
    {
      id: "writer",
      name: "Docs writer",
      description: "Keeps the README and the changelog true.",
      look: { ...DEFAULT_BOT_LOOK, head: "round", ears: "cat", face: "glasses", color: "flamingo" },
      persona: {
        ...DEFAULT_PERSONA_LOOK,
        design: "paper",
        kind: "humanoid",
        eyes: "dots",
        hat: "headphones",
        color: "flamingo",
      },
      draft: { tools: ["Read", "Edit"], skills: ["release-notes"], effort: "low", model: "sonnet-5.5" },
    },
  ],
};

const REVIEWER: AgentDraft = {
  ...EMPTY_AGENT_DRAFT,
  name: "Reviewer",
  description: "Reads every diff before it merges.",
  look: { ...DEFAULT_BOT_LOOK, head: "tv", eyes: "visor", hat: "crown", color: "cobalt" },
  persona: { ...DEFAULT_PERSONA_LOOK, design: "lowpoly", kind: "robot", eyes: "visor", hat: "crown", color: "cobalt" },
  render: "dots",
  harness: "claude",
  model: "opus-5.5",
  effort: "high",
  systemPrompt: [
    "You review every change before it merges.",
    "Read the whole diff first, then the files it touches; run the tests when you are unsure.",
    "Point at bugs, risks and missing tests, with the file and the line. Never rewrite the code yourself.",
    "Approve only when you would ship it on a Friday evening.",
  ].join("\n"),
  tools: ["Read", "Grep", "Glob"],
  permissionMode: "plan",
  skills: ["code-review", "security"],
  mcpServers: ["git"],
  team: "core",
  teamRole: "member",
};

export const layout = "fullscreen";

export default function AgentEditorDemo() {
  const [draft, setDraft] = React.useState(REVIEWER);
  return (
    <div className="p-4 sm:p-6">
      <AgentEditor
        value={draft}
        onChange={setDraft}
        options={OPTIONS}
        defaultTab="appearance"
        onSave={() => {}}
        actions={
          <Button size="sm" variant="ghost">
            Discard
          </Button>
        }
      />
    </div>
  );
}

function Wizard() {
  const [created, setCreated] = React.useState<AgentDraft | null>(null);
  return created ? (
    <p className="text-sm">
      Created <strong>{created.name}</strong> with {created.tools.length} tools.{" "}
      <button type="button" className="underline" onClick={() => setCreated(null)}>
        Again
      </button>
    </p>
  ) : (
    <AgentWizard options={OPTIONS} onComplete={setCreated} />
  );
}

function ToolsOnly() {
  const [tools, setTools] = React.useState<string[]>(["Read", "Grep"]);
  return (
    <div className="w-full max-w-lg">
      <AgentToolsPicker value={tools} onValueChange={setTools} options={OPTIONS.tools ?? []} />
    </div>
  );
}

function LookOnly() {
  const [look, setLook] = React.useState<BotLook>(DEFAULT_BOT_LOOK);
  return <AgentLookPicker value={look} onValueChange={setLook} name="My agent" className="w-full max-w-2xl" />;
}

function StageOnly() {
  const [mood, setMood] = React.useState<AgentStageMood>("thinking");
  return (
    <AgentStage
      look={REVIEWER.look ?? DEFAULT_BOT_LOOK}
      mood={mood}
      onMoodChange={setMood}
      className="w-full max-w-xl"
    />
  );
}

function LegacyMascot() {
  const [draft, setDraft] = React.useState<AgentDraft>(() => {
    const { persona: _persona, ...rest } = REVIEWER;
    return rest;
  });
  return <AgentEditor value={draft} onChange={setDraft} options={OPTIONS} tabs={["appearance"]} inventory={false} />;
}

function PermissionsOnly() {
  const [mode, setMode] = React.useState<AgentPermissionMode>("normal");
  return <AgentPermissionPicker value={mode} onValueChange={setMode} className="w-full max-w-xl" />;
}

export const variants = {
  "Create, step by step": Wizard,
  "Only the tools picker": ToolsOnly,
  "Only the mascot designer": LookOnly,
  "Only the permission modes": PermissionsOnly,
  "Uncontrolled, three sections, no inventory": () => (
    <AgentEditor
      defaultValue={EMPTY_AGENT_DRAFT}
      options={OPTIONS}
      tabs={["identity", "appearance", "brain"]}
      inventory={false}
    />
  ),
  "Only the stage": StageOnly,
  "A saved mascot look, no persona yet": LegacyMascot,
};

export const props = [
  {
    name: "value / defaultValue / onChange",
    type: "AgentDraft",
    description: "The draft: controlled with value + onChange, or uncontrolled from defaultValue.",
  },
  {
    name: "options",
    type: "{ models?, efforts?, tools?, skills?, mcpServers?, teams?, parents?, templates?, permissionModes? }",
    description: "The lists the form picks from; a section without its list says so.",
  },
  { name: "labels", type: "Partial<AgentEditorLabels>", description: "Every word, English by default." },
  {
    name: "AgentEditor tab / defaultTab / onTabChange",
    type: '"identity" | "appearance" | "brain" | "tools" | "permissions" | "team"',
    default: '"identity"',
    description: 'The open section; the former "prompt" and "model" open brain.',
  },
  { name: "AgentEditor tabs", type: "AgentEditorTab[]", description: "Which sections the navigation lists, in order." },
  {
    name: "AgentEditor inventory",
    type: "boolean",
    default: "true",
    description:
      "The right column: palette, paint style, tools, prompt, model, rights and team, each opening its section.",
  },
  {
    name: "AgentEditor preview",
    type: "boolean",
    default: "false",
    description: "A live AgentCard under the inventory.",
  },
  {
    name: "AgentEditor layoutId",
    type: "string",
    description: "Shared layout with an AgentCard of the same id: the card expands into the editor.",
  },
  {
    name: "AgentEditor onSave",
    type: "(draft) => void",
    description: "Shows Save; validates first and opens the section with the error.",
  },
  {
    name: "AgentWizard steps",
    type: "AgentWizardStep[]",
    default: "template → review",
    description: "Template is skipped without templates.",
  },
  {
    name: "AgentWizard step / defaultStep / onStepChange",
    type: "AgentWizardStep",
    description: "The current step; Next checks it first.",
  },
  { name: "AgentWizard onComplete", type: "(draft) => void", description: "Called by Create on the last step." },
  {
    name: "validateAgentDraft(draft)",
    type: "(draft, messages?) => AgentDraftErrors",
    description: "The checks, usable on the server too.",
  },
];
