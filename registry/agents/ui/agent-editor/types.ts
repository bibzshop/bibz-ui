/**
 * The agent draft the editor edits: a plain object, no app types. Adapted from
 * Maestro's agent fields and checks (`features/agents/model.ts`,
 * `packages/contract/src/domains/agents.ts`), Leo's own code.
 */
import type { BotLook } from "@/registry/agents/ui/agent-mascot/agent-mascot";

export const AGENT_PERMISSION_MODES = ["normal", "plan", "acceptEdits", "bypassPermissions"] as const;
export type AgentPermissionMode = (typeof AGENT_PERMISSION_MODES)[number];

export const AGENT_EFFORTS = ["low", "medium", "high", "max"] as const;
export type AgentEffort = (typeof AGENT_EFFORTS)[number];

export const AGENT_TEAM_ROLES = ["lead", "member", "solo"] as const;
export type AgentTeamRole = (typeof AGENT_TEAM_ROLES)[number];

export interface AgentDraft {
  name: string;
  /** One line: what the agent is for. */
  description: string;
  /** The mascot's look; without it the avatar shows `avatarSrc` or initials. */
  look?: BotLook;
  avatarSrc?: string;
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
    ...template.draft,
  };
}
