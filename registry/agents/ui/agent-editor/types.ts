/**
 * The agent draft the editor edits: a plain object, no app types. Adapted from
 * Maestro's agent fields and checks (`features/agents/model.ts`,
 * `packages/contract/src/domains/agents.ts`), Leo's own code.
 */
import type { BotLook, BotRender } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { type PersonaLook, personaColorOf, personaFromBotLook } from "@/registry/agents/ui/persona/persona";

export const AGENT_PERMISSION_MODES = ["normal", "plan", "acceptEdits", "bypassPermissions"] as const;
export type AgentPermissionMode = (typeof AGENT_PERMISSION_MODES)[number];

export const AGENT_EFFORTS = ["low", "medium", "high", "max"] as const;
export type AgentEffort = (typeof AGENT_EFFORTS)[number];

/** The moods the editor's stage can play: the mascot's, with `working` split in two. */
export const AGENT_STAGE_MOODS = [
  "idle",
  "thinking",
  "typing",
  "attention",
  "celebrating",
  "error",
  "sleeping",
] as const;
export type AgentStageMood = (typeof AGENT_STAGE_MOODS)[number];

/** The editor's sections, in the order of its navigation. */
export const AGENT_EDITOR_SECTIONS = ["identity", "appearance", "brain", "tools", "permissions", "team"] as const;
export type AgentEditorSection = (typeof AGENT_EDITOR_SECTIONS)[number];

/** Where a section of the editor stands. */
export type AgentSectionState = "done" | "todo" | "error" | "optional";

export const AGENT_TEAM_ROLES = ["lead", "member", "solo"] as const;
export type AgentTeamRole = (typeof AGENT_TEAM_ROLES)[number];

export interface AgentDraft {
  name: string;
  /** One line: what the agent is for. */
  description: string;
  /**
   * The agent's character: a design (low poly, morph, clay, paper, line, bitmap), a kind and a
   * few traits. Every preview of the agent draws it. Without it, the mascot `look` is used.
   */
  persona?: PersonaLook;
  /** The mascot's look (the bitmap design); without it or a persona, `avatarSrc` or initials. */
  look?: BotLook;
  /** How the mascot is painted; `dots` by default. */
  render?: BotRender;
  avatarSrc?: string;
  /** The harness that runs it (an `AgentIcon` kind from `options.harnesses`); empty: none chosen. */
  harness?: string;
  /** A model id from `options.models`; empty: the provider's default. */
  model: string;
  effort: AgentEffort;
  systemPrompt: string;
  /** The tools the agent may call (an allow-list of `options.tools` values). */
  tools: string[];
  permissionMode: AgentPermissionMode;
  skills: string[];
  mcpServers: string[];
  /** A team id from `options.teams`; empty: no team. */
  team: string;
  teamRole: AgentTeamRole;
  /** The agent or template it inherits from (`options.parents`); empty: none. */
  inherits: string;
  enabled: boolean;
}

export const EMPTY_AGENT_DRAFT: AgentDraft = {
  name: "",
  description: "",
  model: "",
  effort: "medium",
  systemPrompt: "",
  tools: [],
  permissionMode: "normal",
  skills: [],
  mcpServers: [],
  team: "",
  teamRole: "solo",
  inherits: "",
  enabled: true,
};

/** A starting point for a new agent: a name, a line, and the fields it sets. */
export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  look?: BotLook;
  persona?: PersonaLook;
  draft: Partial<AgentDraft>;
}

export interface AgentOption {
  value: string;
  label: string;
  description?: string;
}

/** A tool the agent may be allowed: grouped in the picker by `group`. */
export interface AgentToolOption extends AgentOption {
  group?: string;
  /** Marks a tool that writes or runs things. */
  risky?: boolean;
}

/** The limits Maestro applies to an agent's fields. */
export const AGENT_LIMITS = { name: 60, description: 200, systemPrompt: 8000 } as const;

export type AgentDraftField = "name" | "description" | "systemPrompt" | "model" | "tools";
export type AgentDraftErrors = Partial<Record<AgentDraftField, string>>;

export interface AgentValidationMessages {
  nameRequired: string;
  nameTooLong: (max: number) => string;
  descriptionTooLong: (max: number) => string;
  promptTooLong: (max: number) => string;
}

export const DEFAULT_VALIDATION_MESSAGES: AgentValidationMessages = {
  nameRequired: "Give the agent a name.",
  nameTooLong: (max) => `Keep the name under ${max} characters.`,
  descriptionTooLong: (max) => `Keep the description under ${max} characters.`,
  promptTooLong: (max) => `The system prompt is limited to ${max} characters.`,
};

/** The problems of a draft, by field; empty when it can be saved. */
export function validateAgentDraft(
  draft: AgentDraft,
  messages: AgentValidationMessages = DEFAULT_VALIDATION_MESSAGES,
): AgentDraftErrors {
  const errors: AgentDraftErrors = {};
  const name = draft.name.trim();
  if (name === "") errors.name = messages.nameRequired;
  else if (name.length > AGENT_LIMITS.name) errors.name = messages.nameTooLong(AGENT_LIMITS.name);
  if (draft.description.length > AGENT_LIMITS.description)
    errors.description = messages.descriptionTooLong(AGENT_LIMITS.description);
  if (draft.systemPrompt.length > AGENT_LIMITS.systemPrompt)
    errors.systemPrompt = messages.promptTooLong(AGENT_LIMITS.systemPrompt);
  return errors;
}

/** A template applied over a draft: its fields win, the rest is kept. */
export function applyAgentTemplate(draft: AgentDraft, template: AgentTemplate): AgentDraft {
  return {
    ...draft,
    name: draft.name === "" ? template.name : draft.name,
    description: draft.description === "" ? template.description : draft.description,
    ...(template.look ? { look: template.look } : {}),
    ...(template.persona ? { persona: template.persona } : {}),
    ...template.draft,
  };
}

/** Where each section stands: complete, to do, wrong, or optional and empty. Pure. */
export function agentSectionStates(
  draft: AgentDraft,
  errors: AgentDraftErrors = validateAgentDraft(draft),
): Record<AgentEditorSection, AgentSectionState> {
  return {
    identity:
      errors.name || errors.description ? "error" : draft.name.trim() && draft.description.trim() ? "done" : "todo",
    appearance: draft.persona || draft.look ? "done" : "todo",
    brain: errors.systemPrompt ? "error" : draft.systemPrompt.trim() ? "done" : "todo",
    tools: draft.tools.length + draft.skills.length + draft.mcpServers.length > 0 ? "done" : "todo",
    permissions: "done",
    team: draft.team || draft.inherits ? "done" : "optional",
  };
}

/** A rough token count for a prompt: four characters a token. */
export const approximateTokens = (text: string) => Math.ceil(text.trim().length / 4);

/** The persona a draft shows: its own, else its mascot look as a bitmap persona. Pure. */
export function draftPersona(draft: Pick<AgentDraft, "persona" | "look" | "render">): PersonaLook | undefined {
  return draft.persona ?? (draft.look ? personaFromBotLook(draft.look, draft.render) : undefined);
}

/** The identity colour of a draft (a theme role). Pure. */
export function draftColor(draft: Pick<AgentDraft, "persona" | "look">): string {
  return personaColorOf(draft.persona ?? draft.look);
}
