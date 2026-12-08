/**
 * The editor's sections, one per tab or wizard step, each reading the shared
 * draft from `AgentEditorProvider`: Identity, Prompt, Model, Tools,
 * Permissions, Team, Template and Review (an `AgentCard` preview). Adapted
 * from Maestro (`features/agents/agent-tabs.tsx`), Leo's own code: the app's
 * harness layers, RPC and i18n are gone; option lists come through props.
 */
import * as React from "react";

import { AgentCardSummary, type AgentSummary } from "@/registry/agents/ui/agent-card";
import { AgentMascot, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { ModelSelector } from "@/registry/ai/ui/model-selector";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { MultiSelect } from "@/registry/base/ui/multi-select";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import { Check } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

import { useAgentEditor } from "./context";
import { AgentEditorBlock, AgentEffortPicker, AgentLookPicker, AgentPermissionPicker, AgentToolsPicker } from "./parts";
import { AGENT_LIMITS, AGENT_TEAM_ROLES, type AgentDraft, type AgentTemplate, applyAgentTemplate } from "./types";

type SectionProps = Omit<React.ComponentProps<"div">, "children">;

function Section({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="agent-editor-section"
      className={cn("@container/section flex min-w-0 flex-col gap-4", className)}
      {...props}
    />
  );
}

function AgentEditorIdentity({ className, ...props }: SectionProps) {
  const { draft, patch, labels: l, errors, showErrors, idPrefix } = useAgentEditor();
  const nameError = showErrors ? errors.name : undefined;
  const descriptionError = showErrors ? errors.description : undefined;
  return (
    <Section data-section="identity" className={className} {...props}>
      <AgentEditorBlock title={l.sections.identity}>
        <div className="grid gap-4 @md/section:grid-cols-2">
          <Field data-invalid={nameError ? true : undefined}>
            <FieldLabel htmlFor={`${idPrefix}-name`}>{l.name}</FieldLabel>
            <Input
              id={`${idPrefix}-name`}
              value={draft.name}
              placeholder={l.namePlaceholder}
              maxLength={AGENT_LIMITS.name + 20}
              aria-invalid={nameError ? true : undefined}
              onChange={(event) => patch({ name: event.target.value })}
            />
            {nameError ? <FieldError>{nameError}</FieldError> : null}
          </Field>
          <Field data-invalid={descriptionError ? true : undefined}>
            <FieldLabel htmlFor={`${idPrefix}-description`}>{l.description}</FieldLabel>
            <Input
              id={`${idPrefix}-description`}
              value={draft.description}
              placeholder={l.descriptionPlaceholder}
              aria-invalid={descriptionError ? true : undefined}
              onChange={(event) => patch({ description: event.target.value })}
            />
            {descriptionError ? <FieldError>{descriptionError}</FieldError> : null}
          </Field>
        </div>
        <Field orientation="horizontal" className="border-t border-line-subtle pt-4">
          <div className="flex flex-1 flex-col gap-0.5">
            <FieldLabel htmlFor={`${idPrefix}-enabled`}>{l.enabled}</FieldLabel>
            <FieldDescription>{l.enabledHint}</FieldDescription>
          </div>
          <Switch
            id={`${idPrefix}-enabled`}
            checked={draft.enabled}
            onCheckedChange={(enabled) => patch({ enabled })}
          />
        </Field>
      </AgentEditorBlock>
      <AgentEditorBlock title={l.look} hint={l.lookHint}>
        <AgentLookPicker
          value={draft.look}
          onValueChange={(look) => patch({ look })}
          name={draft.name || l.namePlaceholder}
          labels={l}
        />
      </AgentEditorBlock>
    </Section>
  );
}

function AgentEditorPrompt({ className, ...props }: SectionProps) {
  const { draft, patch, labels: l, errors, showErrors, idPrefix } = useAgentEditor();
  const error = showErrors ? errors.systemPrompt : undefined;
  return (
    <Section data-section="prompt" className={className} {...props}>
      <AgentEditorBlock title={l.systemPrompt} hint={l.systemPromptHint}>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor={`${idPrefix}-prompt`} className="sr-only">
            {l.systemPrompt}
          </FieldLabel>
          <Textarea
            id={`${idPrefix}-prompt`}
            value={draft.systemPrompt}
            rows={10}
            placeholder={l.systemPromptPlaceholder}
            aria-invalid={error ? true : undefined}
            className="min-h-48 font-mono text-sm"
            onChange={(event) => patch({ systemPrompt: event.target.value })}
          />
          <div className="flex items-center gap-2">
            {error ? <FieldError>{error}</FieldError> : null}
            <span className="ms-auto text-xs text-muted-foreground tabular-nums">
              {l.characters(draft.systemPrompt.length, AGENT_LIMITS.systemPrompt)}
            </span>
          </div>
        </Field>
      </AgentEditorBlock>
    </Section>
  );
}

function AgentEditorModel({ className, ...props }: SectionProps) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  return (
    <Section data-section="model" className={className} {...props}>
      <AgentEditorBlock title={l.model} hint={l.modelHint}>
        {options.models && options.models.length > 0 ? (
          <ModelSelector
            models={options.models}
            selectedModelId={draft.model || undefined}
            onSelectModel={(model) => patch({ model: model ?? "" })}
            defaultOption={{ label: l.defaultModel }}
            labels={{ trigger: l.model }}
            className="w-fit"
          />
        ) : (
          <Input
            aria-label={l.model}
            value={draft.model}
            placeholder={l.defaultModel}
            className="max-w-xs font-mono"
            onChange={(event) => patch({ model: event.target.value })}
          />
        )}
      </AgentEditorBlock>
      <AgentEditorBlock title={l.effort} hint={l.effortHint}>
        <AgentEffortPicker
          value={draft.effort}
          onValueChange={(effort) => patch({ effort })}
          {...(options.efforts ? { efforts: options.efforts } : {})}
          labels={{ ...l.efforts, effort: l.effort }}
        />
      </AgentEditorBlock>
    </Section>
  );
}

function AgentEditorTools({ className, ...props }: SectionProps) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  return (
    <Section data-section="tools" className={className} {...props}>
      <AgentEditorBlock title={l.tools} hint={l.toolsHint}>
        <AgentToolsPicker
          value={draft.tools}
          onValueChange={(tools) => patch({ tools })}
          options={options.tools ?? []}
          labels={l}
        />
      </AgentEditorBlock>
      <div className="grid gap-4 @2xl/section:grid-cols-2">
        <AgentEditorBlock title={l.skills} hint={l.skillsHint}>
          {options.skills?.length ? (
            <MultiSelect
              label={l.skills}
              options={options.skills}
              value={draft.skills}
              onValueChange={(skills) => patch({ skills })}
            />
          ) : (
            <p className="m-0 text-sm text-muted-foreground">{l.emptyList}</p>
          )}
        </AgentEditorBlock>
        <AgentEditorBlock title={l.mcpServers} hint={l.mcpServersHint}>
          {options.mcpServers?.length ? (
            <MultiSelect
              label={l.mcpServers}
              options={options.mcpServers}
              value={draft.mcpServers}
              onValueChange={(mcpServers) => patch({ mcpServers })}
            />
          ) : (
            <p className="m-0 text-sm text-muted-foreground">{l.emptyList}</p>
          )}
        </AgentEditorBlock>
      </div>
    </Section>
  );
}

function AgentEditorPermissions({ className, ...props }: SectionProps) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  return (
    <Section data-section="permissions" className={className} {...props}>
      <AgentEditorBlock title={l.permissions} hint={l.permissionsHint}>
        <AgentPermissionPicker
          value={draft.permissionMode}
          onValueChange={(permissionMode) => patch({ permissionMode })}
          {...(options.permissionModes ? { modes: options.permissionModes } : {})}
          labels={{ ...l.modes, permissions: l.permissions }}
        />
      </AgentEditorBlock>
    </Section>
  );
}

function AgentEditorTeam({ className, ...props }: SectionProps) {
  const { draft, patch, options, labels: l, idPrefix } = useAgentEditor();
  return (
    <Section data-section="team" className={className} {...props}>
      <AgentEditorBlock title={l.team} hint={l.teamHint}>
        <div className="flex flex-wrap items-end gap-4">
          <Field className="w-auto min-w-48">
            <FieldLabel htmlFor={`${idPrefix}-team`}>{l.team}</FieldLabel>
            <NativeSelect
              id={`${idPrefix}-team`}
              value={draft.team}
              onChange={(event) =>
                patch({ team: event.target.value, ...(event.target.value === "" ? { teamRole: "solo" } : {}) })
              }
            >
              <NativeSelectOption value="">{l.noTeam}</NativeSelectOption>
              {(options.teams ?? []).map((team) => (
                <NativeSelectOption key={team.value} value={team.value}>
                  {team.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <SegmentedControl
            label={l.teamRole}
            value={draft.teamRole}
            disabled={draft.team === ""}
            options={AGENT_TEAM_ROLES.map((role) => ({ value: role, label: l.roles[role] }))}
            onValueChange={(teamRole) => patch({ teamRole })}
          />
        </div>
      </AgentEditorBlock>
      <AgentEditorBlock title={l.inherits} hint={l.inheritsHint}>
        <NativeSelect
          aria-label={l.inherits}
          className="min-w-48"
          value={draft.inherits}
          onChange={(event) => patch({ inherits: event.target.value })}
        >
          <NativeSelectOption value="">{l.noParent}</NativeSelectOption>
          {(options.parents ?? []).map((parent) => (
            <NativeSelectOption key={parent.value} value={parent.value}>
              {parent.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </AgentEditorBlock>
    </Section>
  );
}

const BLANK_ID = "";

/** The templates as radio cards; choosing one applies it to the draft. Blank clears it. */
function AgentEditorTemplates({
  className,
  initial,
  ...props
}: SectionProps & {
  /** The draft "Blank" resets to; empty by default. */
  initial?: AgentDraft;
}) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  const [chosen, setChosen] = React.useState<string>(BLANK_ID);
  const base = React.useRef(initial ?? draft);
  const templates: (AgentTemplate | null)[] = [null, ...(options.templates ?? [])];
  const choose = (template: AgentTemplate | null) => {
    setChosen(template?.id ?? BLANK_ID);
    patch(template ? applyAgentTemplate(base.current, template) : base.current);
  };
  return (
    <Section data-section="template" className={className} {...props}>
      <div
        role="radiogroup"
        aria-label={l.sections.template}
        className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3"
        onKeyDown={(event) => {
          if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) return;
          event.preventDefault();
          const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
          const at = templates.findIndex((t) => (t?.id ?? BLANK_ID) === chosen);
          const next = templates[(at + step + templates.length) % templates.length] ?? null;
          choose(next);
          (
            event.currentTarget.querySelector(`[data-template="${next?.id ?? BLANK_ID}"]`) as HTMLElement | null
          )?.focus();
        }}
      >
        {templates.map((template) => {
          const id = template?.id ?? BLANK_ID;
          const checked = chosen === id;
          return (
            <button
              key={id || "blank"}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              data-template={id}
              onClick={() => choose(template)}
              className={cn(
                "relative flex items-center gap-3 rounded-(--card-radius) border border-line bg-card p-3 text-start text-card-foreground outline-none",
                "transition-colors duration-fast ease-standard hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                "aria-checked:border-primary aria-checked:bg-primary/8",
                !template && "border-dashed",
              )}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-(--field-radius) bg-muted">
                <AgentMascot
                  look={template?.look ?? DEFAULT_BOT_LOOK}
                  mood={checked ? "celebrating" : "idle"}
                  framing="head"
                  size={34}
                  frozen
                  seed={id.length}
                  className={template ? undefined : "opacity-40"}
                />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-medium">{template?.name ?? l.blankTemplate}</span>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {template?.description ?? l.blankTemplateDescription}
                </span>
              </span>
              {checked ? <Check aria-hidden="true" className="absolute end-2.5 top-2.5 size-4 text-primary" /> : null}
            </button>
          );
        })}
      </div>
    </Section>
  );
}

/** The draft as an `AgentSummary`, for a preview card. */
export function summaryOfDraft(draft: AgentDraft, modelName?: string, placeholder = "Untitled agent"): AgentSummary {
  return {
    id: "draft",
    name: draft.name.trim() || placeholder,
    ...(draft.description ? { description: draft.description } : {}),
    look: draft.look ?? DEFAULT_BOT_LOOK,
    ...(draft.avatarSrc ? { avatarSrc: draft.avatarSrc } : {}),
    ...(draft.model || modelName ? { model: modelName ?? draft.model } : {}),
    effort: draft.effort,
    status: "idle",
    tools: draft.tools,
    skills: draft.skills,
    disabled: !draft.enabled,
  };
}

/** The agent as it will look: an `AgentCard`, live. */
function AgentEditorPreview({ className, ...props }: SectionProps) {
  const { draft, options, labels: l } = useAgentEditor();
  const modelName = options.models?.find((m) => m.id === draft.model)?.name;
  const effortWord = l.efforts[draft.effort];
  const summary = summaryOfDraft(draft, modelName ?? (draft.model ? undefined : l.defaultModel), l.namePlaceholder);
  return (
    <div data-slot="agent-editor-preview" className={cn("flex flex-col gap-2", className)} {...props}>
      <span className="text-xs font-medium text-muted-foreground">{l.preview}</span>
      <AgentCardSummary agent={{ ...summary, effort: effortWord }} animate="always" />
    </div>
  );
}

/** The last wizard step: the preview card and what was chosen. */
function AgentEditorReview({ className, ...props }: SectionProps) {
  const { draft, options, labels: l } = useAgentEditor();
  const find = (list: readonly { value: string; label: string }[] | undefined, values: readonly string[]) =>
    values.map((v) => list?.find((o) => o.value === v)?.label ?? v).join(", ") || "—";
  const rows: [string, string][] = [
    [l.model, options.models?.find((m) => m.id === draft.model)?.name ?? (draft.model || l.defaultModel)],
    [l.effort, l.efforts[draft.effort]],
    [l.tools, find(options.tools, draft.tools)],
    [l.skills, find(options.skills, draft.skills)],
    [l.mcpServers, find(options.mcpServers, draft.mcpServers)],
    [l.permissions, l.modes[draft.permissionMode].title],
    [l.team, draft.team ? `${find(options.teams, [draft.team])} · ${l.roles[draft.teamRole]}` : l.noTeam],
  ];
  return (
    <Section data-section="review" className={className} {...props}>
      <div className="flex flex-col gap-4 @3xl/section:flex-row @3xl/section:items-start">
        <AgentEditorPreview className="@3xl/section:w-80 @3xl/section:shrink-0" />
        <dl className="m-0 grid flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-(--card-radius) border border-line p-4 text-sm">
          {rows.map(([term, detail]) => (
            <React.Fragment key={term}>
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="m-0 min-w-0 break-words">{detail}</dd>
            </React.Fragment>
          ))}
        </dl>
      </div>
    </Section>
  );
}

export {
  AgentEditorIdentity,
  AgentEditorPrompt,
  AgentEditorModel,
  AgentEditorTools,
  AgentEditorPermissions,
  AgentEditorTeam,
  AgentEditorTemplates,
  AgentEditorPreview,
  AgentEditorReview,
};
