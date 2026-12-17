/**
 * The editor's shared state: the draft, how to change it, the option lists,
 * the words and the errors. `AgentEditor` and `AgentWizard` provide it; a
 * section used on its own takes an `AgentEditorProvider` around it.
 */
import * as React from "react";
import type { BotPartName, BotRender } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import type { ModelOption } from "@/registry/ai/ui/model-selector";
import {
  type AgentDraft,
  type AgentDraftErrors,
  type AgentEffort,
  type AgentOption,
  type AgentPermissionMode,
  type AgentSectionState,
  type AgentStageMood,
  type AgentTeamRole,
  type AgentTemplate,
  type AgentToolOption,
  type AgentValidationMessages,
  DEFAULT_VALIDATION_MESSAGES,
  EMPTY_AGENT_DRAFT,
  validateAgentDraft,
} from "./types";

/** The lists the form picks from; each is optional, a section without its list says so. */
export interface AgentEditorOptions {
  models?: readonly ModelOption[];
  efforts?: readonly AgentEffort[];
  tools?: readonly AgentToolOption[];
  skills?: readonly AgentOption[];
  mcpServers?: readonly AgentOption[];
  teams?: readonly AgentOption[];
  parents?: readonly AgentOption[];
  templates?: readonly AgentTemplate[];
  /** The harnesses that can run it (`value`: an `AgentIcon` kind). */
  harnesses?: readonly AgentOption[];
  permissionModes?: readonly AgentPermissionMode[];
}

export interface AgentEditorLabels {
  sections: {
    template: string;
    identity: string;
    appearance: string;
    brain: string;
    prompt: string;
    model: string;
    tools: string;
    permissions: string;
    team: string;
    review: string;
  };
  name: string;
  namePlaceholder: string;
  description: string;
  descriptionPlaceholder: string;
  look: string;
  lookHint: string;
  persona: string;
  personaHint: string;
  /** The stage's mood buttons. */
  stage: string;
  moods: Record<AgentStageMood, string>;
  /** What the loader under the mascot says for each mood. */
  moodActivity: Record<AgentStageMood, string>;
  renderStyle: string;
  renderStyleHint: string;
  renders: Record<BotRender, string>;
  parts: string;
  palette: string;
  harness: string;
  harnessHint: string;
  noHarness: string;
  /** The right column: every asset of the agent at a glance. */
  inventory: string;
  /** Accessible name of the sections' navigation. */
  navigation: string;
  promptEmpty: string;
  tokens: (count: number) => string;
  sectionState: Record<AgentSectionState, string>;
  noToolsYet: string;
  randomLook: string;
  classicLook: string;
  lookParts: Record<BotPartName | "color", string>;
  enabled: string;
  enabledHint: string;
  systemPrompt: string;
  systemPromptHint: string;
  systemPromptPlaceholder: string;
  characters: (count: number, max: number) => string;
  model: string;
  modelHint: string;
  defaultModel: string;
  effort: string;
  effortHint: string;
  efforts: Record<AgentEffort, string>;
  tools: string;
  toolsHint: string;
  allTools: string;
  noTools: string;
  toolsCount: (chosen: number, total: number) => string;
  risky: string;
  skills: string;
  skillsHint: string;
  mcpServers: string;
  mcpServersHint: string;
  emptyList: string;
  permissions: string;
  permissionsHint: string;
  modes: Record<AgentPermissionMode, { title: string; detail: string }>;
  team: string;
  teamHint: string;
  noTeam: string;
  teamRole: string;
  roles: Record<AgentTeamRole, string>;
  inherits: string;
  inheritsHint: string;
  noParent: string;
  templateHint: string;
  blankTemplate: string;
  blankTemplateDescription: string;
  preview: string;
  back: string;
  next: string;
  create: string;
  save: string;
  stepOf: (step: number, total: number) => string;
  invalid: string;
  validation: AgentValidationMessages;
}

export const DEFAULT_AGENT_EDITOR_LABELS: AgentEditorLabels = {
  sections: {
    template: "Template",
    identity: "Identity",
    appearance: "Appearance",
    brain: "Brain",
    prompt: "Prompt",
    model: "Model",
    tools: "Tools",
    permissions: "Permissions",
    team: "Team",
    review: "Review",
  },
  name: "Name",
  namePlaceholder: "Reviewer",
  description: "Role",
  descriptionPlaceholder: "What this agent is for, in one line",
  look: "Mascot",
  lookHint: "The bitmap design's parts.",
  persona: "Persona",
  personaHint: "A design and a kind: the agent takes this style wherever it appears.",
  stage: "Play a mood",
  moods: {
    idle: "Idle",
    thinking: "Think",
    typing: "Type",
    attention: "Attention",
    celebrating: "Celebrate",
    error: "Error",
    sleeping: "Sleep",
  },
  moodActivity: {
    idle: "Ready when you are",
    thinking: "Thinking it through",
    typing: "Writing the patch",
    attention: "Waiting for your approval",
    celebrating: "All checks passed",
    error: "The tests failed",
    sleeping: "Asleep until called",
  },
  renderStyle: "Paint style",
  renderStyleHint: "How the mascot is drawn.",
  renders: { dots: "Dots", dither: "Dither", pixel: "Pixel", morph: "Morph", lowpoly: "Low poly", crt: "CRT" },
  parts: "Parts",
  palette: "Palette",
  harness: "Harness",
  harnessHint: "The tool that runs it.",
  noHarness: "Any",
  inventory: "Loadout",
  navigation: "Sections",
  promptEmpty: "No system prompt yet.",
  tokens: (count) => `~${count.toLocaleString("en")} tokens`,
  sectionState: { done: "Complete", todo: "To do", error: "Needs a fix", optional: "Optional" },
  noToolsYet: "No tools yet",
  randomLook: "Random",
  classicLook: "Classic",
  lookParts: {
    color: "Colour",
    head: "Head",
    eyes: "Eyes",
    mouth: "Mouth",
    antenna: "Antenna",
    ears: "Ears",
    hat: "Hat",
    face: "Face",
    neck: "Neck",
    body: "Body",
    dots: "Dots",
    trait: "Trait",
    kind: "Kind",
    plate: "Face plate",
    arms: "Arms",
    item: "Item",
    legs: "Legs",
    pattern: "Pattern",
    back: "Back",
    aura: "Aura",
  },
  enabled: "Enabled",
  enabledHint: "A disabled agent stays here but cannot be launched.",
  systemPrompt: "System prompt",
  systemPromptHint: "How the agent works: its role, its rules, what it must never do.",
  systemPromptPlaceholder: "You review every change before it merges…",
  characters: (count, max) => `${count} / ${max}`,
  model: "Model",
  modelHint: "Empty: the provider's default model.",
  defaultModel: "Default model",
  effort: "Effort",
  effortHint: "How long it thinks before it acts.",
  efforts: { low: "Low", medium: "Medium", high: "High", max: "Max" },
  tools: "Tools",
  toolsHint: "What the agent may call. Nothing chosen: no tool.",
  allTools: "All",
  noTools: "None",
  toolsCount: (chosen, total) => `${chosen} of ${total}`,
  risky: "Writes or runs things",
  skills: "Skills",
  skillsHint: "Procedures it can load when the task calls for them.",
  mcpServers: "MCP servers",
  mcpServersHint: "Outside tools it connects to.",
  emptyList: "Nothing to choose from yet.",
  permissions: "Permissions",
  permissionsHint: "What it may do without asking.",
  modes: {
    normal: { title: "Normal", detail: "Asks before acting" },
    plan: { title: "Plan", detail: "Reads and proposes, changes nothing" },
    acceptEdits: { title: "Auto-edit", detail: "Edits files without asking" },
    bypassPermissions: { title: "No guard rails", detail: "Everything is allowed: be careful" },
  },
  team: "Team",
  teamHint: "Agents of a team see each other and can hand work over.",
  noTeam: "No team",
  teamRole: "Role in the team",
  roles: { lead: "Lead", member: "Member", solo: "Solo" },
  inherits: "Inherits from",
  inheritsHint: "Starts from another agent's settings; its own fields win.",
  noParent: "Nothing",
  templateHint: "Start from a template, or from scratch.",
  blankTemplate: "Blank",
  blankTemplateDescription: "Every field empty.",
  preview: "Preview",
  back: "Back",
  next: "Next",
  create: "Create agent",
  save: "Save",
  stepOf: (step, total) => `Step ${step} of ${total}`,
  invalid: "Fix the highlighted fields first.",
  validation: DEFAULT_VALIDATION_MESSAGES,
};

/** Labels as a caller may give them: any subset, nested records merged. */
export type AgentEditorLabelsInput = Partial<
  Omit<
    AgentEditorLabels,
    | "sections"
    | "lookParts"
    | "efforts"
    | "modes"
    | "roles"
    | "validation"
    | "moods"
    | "moodActivity"
    | "renders"
    | "sectionState"
  >
> & {
  moods?: Partial<AgentEditorLabels["moods"]>;
  moodActivity?: Partial<AgentEditorLabels["moodActivity"]>;
  renders?: Partial<AgentEditorLabels["renders"]>;
  sectionState?: Partial<AgentEditorLabels["sectionState"]>;
  sections?: Partial<AgentEditorLabels["sections"]>;
  lookParts?: Partial<AgentEditorLabels["lookParts"]>;
  efforts?: Partial<AgentEditorLabels["efforts"]>;
  modes?: Partial<AgentEditorLabels["modes"]>;
  roles?: Partial<AgentEditorLabels["roles"]>;
  validation?: Partial<AgentValidationMessages>;
};

export function mergeAgentEditorLabels(input?: AgentEditorLabelsInput): AgentEditorLabels {
  const d = DEFAULT_AGENT_EDITOR_LABELS;
  if (!input) return d;
  return {
    ...d,
    ...input,
    sections: { ...d.sections, ...input.sections },
    lookParts: { ...d.lookParts, ...input.lookParts },
    efforts: { ...d.efforts, ...input.efforts },
    modes: { ...d.modes, ...input.modes },
    roles: { ...d.roles, ...input.roles },
    validation: { ...d.validation, ...input.validation },
    moods: { ...d.moods, ...input.moods },
    moodActivity: { ...d.moodActivity, ...input.moodActivity },
    renders: { ...d.renders, ...input.renders },
    sectionState: { ...d.sectionState, ...input.sectionState },
  };
}

interface AgentEditorContextValue {
  draft: AgentDraft;
  patch: (next: Partial<AgentDraft>) => void;
  options: AgentEditorOptions;
  labels: AgentEditorLabels;
  errors: AgentDraftErrors;
  /** Errors are shown once the user has tried to go on or save. */
  showErrors: boolean;
  setShowErrors: (show: boolean) => void;
  idPrefix: string;
}

const AgentEditorContext = React.createContext<AgentEditorContextValue | null>(null);

export function useAgentEditor(): AgentEditorContextValue {
  const ctx = React.useContext(AgentEditorContext);
  if (!ctx) throw new Error("Agent editor sections must be inside <AgentEditorProvider> (or AgentEditor/AgentWizard).");
  return ctx;
}

/** Controlled when `value` is given, else it keeps its own draft from `defaultValue`. */
export function useControllableDraft(
  value: AgentDraft | undefined,
  defaultValue: AgentDraft,
  onChange: ((draft: AgentDraft) => void) | undefined,
): [AgentDraft, (next: Partial<AgentDraft>) => void] {
  const [own, setOwn] = React.useState(defaultValue);
  const draft = value ?? own;
  const latest = React.useRef(draft);
  latest.current = draft;
  const patch = React.useCallback(
    (next: Partial<AgentDraft>) => {
      const merged = { ...latest.current, ...next };
      latest.current = merged;
      if (value === undefined) setOwn(merged);
      onChange?.(merged);
    },
    [value, onChange],
  );
  return [draft, patch];
}

export interface AgentEditorProviderProps {
  value?: AgentDraft;
  defaultValue?: AgentDraft;
  onChange?: (draft: AgentDraft) => void;
  options?: AgentEditorOptions;
  labels?: AgentEditorLabelsInput;
  /** Shows errors from the start (an existing agent being edited). */
  validateOnMount?: boolean;
  children: React.ReactNode;
}

export function AgentEditorProvider({
  value,
  defaultValue,
  onChange,
  options = {},
  labels: labelsInput,
  validateOnMount = false,
  children,
}: AgentEditorProviderProps) {
  const [draft, patch] = useControllableDraft(value, defaultValue ?? EMPTY_AGENT_DRAFT, onChange);
  const labels = React.useMemo(() => mergeAgentEditorLabels(labelsInput), [labelsInput]);
  const errors = React.useMemo(() => validateAgentDraft(draft, labels.validation), [draft, labels.validation]);
  const [showErrors, setShowErrors] = React.useState(validateOnMount);
  const idPrefix = React.useId();
  const ctx = React.useMemo(
    () => ({ draft, patch, options, labels, errors, showErrors, setShowErrors, idPrefix }),
    [draft, patch, options, labels, errors, showErrors, idPrefix],
  );
  return <AgentEditorContext.Provider value={ctx}>{children}</AgentEditorContext.Provider>;
}
