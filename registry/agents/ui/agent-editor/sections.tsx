/**
 * The editor's sections, one per nav entry or wizard step, each reading the
 * shared draft from `AgentEditorProvider`: Identity, Appearance, Brain (Prompt
 * and Model), Tools, Permissions, Team, Template and Review (an `AgentCard`
 * preview); and the Inventory, every asset of the agent at a glance. Adapted
 * from Maestro (`features/agents/agent-tabs.tsx`), Leo's own code: the app's
 * harness layers, RPC and i18n are gone; option lists come through props.
 */
import * as React from "react";

import { AgentCardSummary, AgentCardTools, type AgentSummary } from "@/registry/agents/ui/agent-card";
import { AgentIcon, agentIconDefinition } from "@/registry/agents/ui/agent-icon";
import { AgentMascot, DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_PART_KEYS,
  Persona,
  type PersonaLook,
  personaBotLook,
} from "@/registry/agents/ui/persona/persona";
import { DEFAULT_PERSONA_CREATOR_LABELS, PersonaCreator } from "@/registry/agents/ui/persona-creator";
import { ModelSelector } from "@/registry/ai/ui/model-selector";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { MultiSelect } from "@/registry/base/ui/multi-select";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import { ArrowUpRight, Check, ShieldAlert } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

import { useAgentEditor } from "./context";
import {
  AgentColorSwatches,
  AgentEditorBlock,
  AgentEffortPicker,
  AgentLookPicker,
  AgentPermissionPicker,
  AgentRenderPicker,
  AgentToolsPicker,
} from "./parts";
import {
  AGENT_LIMITS,
  AGENT_TEAM_ROLES,
  type AgentDraft,
  type AgentEditorSection,
  type AgentTemplate,
  applyAgentTemplate,
  approximateTokens,
  draftColor,
  draftPersona,
} from "./types";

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
    </Section>
  );
}

/**
 * The look: the persona (design, kind, traits, colour); in the bitmap design, the mascot's paint
 * style and parts too. The mascot look follows the persona's colour, so older consumers agree.
 */
function AgentEditorAppearance({ className, ...props }: SectionProps) {
  const { draft, patch, labels: l } = useAgentEditor();
  const look = draft.look ?? DEFAULT_BOT_LOOK;
  const persona: PersonaLook = draftPersona(draft) ?? { ...DEFAULT_PERSONA_LOOK, color: look.color };
  const bitmap = persona.design === "bitmap";
  const setPersona = (next: PersonaLook) => {
    const reshaped = next.kind !== persona.kind || PERSONA_PART_KEYS.some((k) => next[k] !== persona[k]);
    const out: PersonaLook =
      reshaped && next.bitmap?.look
        ? { ...next, bitmap: next.bitmap.render ? { render: next.bitmap.render } : {} }
        : next;
    patch({ persona: out, look: out.design === "bitmap" ? personaBotLook(out) : { ...look, color: out.color } });
  };
  const setMascot = (nextLook: typeof look, render = draft.render) =>
    patch({
      look: nextLook,
      ...(render ? { render } : {}),
      persona: {
        ...persona,
        color: nextLook.color,
        bitmap: { look: nextLook, ...(render ? { render } : {}) },
      },
    });
  return (
    <Section data-section="appearance" className={className} {...props}>
      <AgentEditorBlock title={l.persona} hint={l.personaHint}>
        <PersonaCreator value={persona} onValueChange={setPersona} preview={false} />
      </AgentEditorBlock>
      {bitmap ? (
        <>
          <AgentEditorBlock title={l.renderStyle} hint={l.renderStyleHint}>
            <AgentRenderPicker
              value={draft.render}
              onValueChange={(render) => setMascot(look, render)}
              look={look}
              labels={{ ...l.renders, renderStyle: l.renderStyle }}
            />
          </AgentEditorBlock>
          <AgentEditorBlock title={l.look} hint={l.lookHint}>
            <AgentLookPicker
              value={draft.look}
              onValueChange={(next) => setMascot(next)}
              name={draft.name || l.namePlaceholder}
              {...(draft.render ? { render: draft.render } : {})}
              labels={l}
            />
          </AgentEditorBlock>
        </>
      ) : null}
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

/** A labelled row inside a block: the label and its hint on the left, the control on the right. */
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2 border-t border-line-subtle pt-4 first:border-t-0 first:pt-0 @xl/section:grid-cols-[11rem_minmax(0,1fr)] @xl/section:gap-6">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      <div className="flex min-w-0 items-start">{children}</div>
    </div>
  );
}

function AgentEditorModel({ className, ...props }: SectionProps) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  return (
    <Section data-section="model" className={className} {...props}>
      <AgentEditorBlock title={l.sections.model}>
        {options.harnesses?.length ? (
          <Row label={l.harness} hint={l.harnessHint}>
            <div role="radiogroup" aria-label={l.harness} className="flex flex-wrap gap-1.5">
              {[{ value: "", label: l.noHarness }, ...options.harnesses].map((h) => {
                const on = (draft.harness ?? "") === h.value;
                return (
                  <button
                    key={h.value || "none"}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => patch({ harness: h.value })}
                    className={cn(
                      "inline-flex h-8 items-center gap-2 rounded-(--field-radius) border border-line px-3 text-sm outline-none",
                      "transition-colors duration-fast hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      on && "border-primary bg-primary/8",
                    )}
                  >
                    {h.value ? <AgentIcon agent={h.value} size="sm" /> : null}
                    {h.label}
                  </button>
                );
              })}
            </div>
          </Row>
        ) : null}
        <Row label={l.model} hint={l.modelHint}>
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
        </Row>
        <Row label={l.effort} hint={l.effortHint}>
          <AgentEffortPicker
            value={draft.effort}
            onValueChange={(effort) => patch({ effort })}
            {...(options.efforts ? { efforts: options.efforts } : {})}
            labels={{ ...l.efforts, effort: l.effort }}
            className="w-fit"
          />
        </Row>
      </AgentEditorBlock>
    </Section>
  );
}

/** The brain: harness, model and effort, then the system prompt. */
function AgentEditorBrain({ className, ...props }: SectionProps) {
  return (
    <Section data-section="brain" className={className} {...props}>
      <AgentEditorModel />
      <AgentEditorPrompt />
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
                "relative flex items-center gap-3 rounded-(--card-radius) border border-line bg-card surface-card p-3 text-start text-card-foreground outline-none",
                "transition-colors duration-fast ease-standard hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                "aria-checked:border-primary aria-checked:bg-primary/8",
                !template && "border-dashed",
              )}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-(--field-radius) bg-muted">
                {template?.persona ? (
                  <Persona
                    look={template.persona}
                    mood={checked ? "celebrating" : "idle"}
                    framing="head"
                    size={44}
                    frozen
                  />
                ) : (
                  <AgentMascot
                    look={template?.look ?? DEFAULT_BOT_LOOK}
                    mood={checked ? "celebrating" : "idle"}
                    framing="head"
                    size={34}
                    frozen
                    seed={id.length}
                    className={template ? undefined : "opacity-40"}
                  />
                )}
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
    ...(draft.persona ? { persona: draft.persona } : {}),
    ...(draft.render ? { render: draft.render } : {}),
    ...(draft.harness ? { provider: draft.harness } : {}),
    ...(draft.avatarSrc ? { avatarSrc: draft.avatarSrc } : {}),
    ...(draft.model || modelName ? { model: modelName ?? draft.model } : {}),
    effort: draft.effort,
    status: "idle",
    tools: draft.tools,
    skills: draft.skills,
    connectors: draft.mcpServers,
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

/** One asset of the inventory: a kicker, a body, and a click that opens its section. */
function InventoryItem({
  label,
  onOpen,
  action,
  className,
  children,
}: {
  label: React.ReactNode;
  onOpen?: () => void;
  /** Controls beside the kicker (they stay clickable on their own). */
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      data-slot="agent-editor-inventory-item"
      className={cn(
        "group/asset relative flex min-w-0 flex-col gap-2 rounded-(--field-radius) border border-line-subtle bg-card surface-card px-3 py-2.5",
        "transition-[border-color,background-color,translate] duration-base ease-enter",
        onOpen && "has-[[data-asset-open]:hover]:-translate-y-px has-[[data-asset-open]:hover]:border-line",
        className,
      )}
    >
      {onOpen ? (
        <button
          type="button"
          data-asset-open=""
          onClick={onOpen}
          className="absolute inset-0 z-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="sr-only">{label}</span>
        </button>
      ) : null}
      <div className="pointer-events-none relative flex items-center gap-2">
        <span className="font-mono text-[0.625rem] font-medium tracking-[0.08em] text-muted-foreground uppercase">
          {label}
        </span>
        {action ? <div className="pointer-events-auto relative z-10 ms-auto">{action}</div> : null}
        {onOpen && !action ? (
          <ArrowUpRight
            aria-hidden="true"
            className="ms-auto size-3.5 -translate-x-0.5 text-muted-foreground opacity-0 transition-[opacity,translate] duration-base group-has-[[data-asset-open]:hover]/asset:translate-x-0 group-has-[[data-asset-open]:hover]/asset:opacity-100"
          />
        ) : null}
      </div>
      <div className="pointer-events-none relative min-w-0 text-sm">{children}</div>
    </div>
  );
}

/**
 * The inventory: every asset of the agent at a glance, always in view — palette, paint style,
 * tools and connectors, the prompt's first lines and its size, model and harness, rights, team.
 * Each asset opens its section through `onNavigate`.
 */
function AgentEditorInventory({
  onNavigate,
  className,
  ...props
}: SectionProps & { onNavigate?: (section: AgentEditorSection) => void }) {
  const { draft, patch, options, labels: l } = useAgentEditor();
  const look = draft.look ?? DEFAULT_BOT_LOOK;
  const color = draft.persona?.color ?? look.color;
  const go = (section: AgentEditorSection) => (onNavigate ? () => onNavigate(section) : undefined);
  const model = options.models?.find((m) => m.id === draft.model)?.name ?? (draft.model || l.defaultModel);
  const harness = draft.harness ? agentIconDefinition(draft.harness).label : undefined;
  const assets = [
    ...draft.tools.map((name) => ({ name, kind: "tool" as const })),
    ...draft.mcpServers.map((name) => ({
      name,
      kind: "connector" as const,
      label: options.mcpServers?.find((o) => o.value === name)?.label ?? name,
    })),
    ...draft.skills.map((name) => ({ name, kind: "skill" as const })),
  ];
  const danger = draft.permissionMode === "bypassPermissions";
  const team = options.teams?.find((t) => t.value === draft.team)?.label;
  const parent = options.parents?.find((t) => t.value === draft.inherits)?.label;
  return (
    <aside
      data-slot="agent-editor-inventory"
      aria-label={l.inventory}
      className={cn("flex min-w-0 flex-col gap-2", className)}
      style={{ "--agent-color": draftColor(draft) } as React.CSSProperties}
      {...props}
    >
      <InventoryItem
        label={l.palette}
        onOpen={go("appearance")}
        action={<span className="text-xs text-muted-foreground capitalize">{color}</span>}
      >
        <AgentColorSwatches
          value={color}
          onValueChange={(next) =>
            patch({
              look: { ...look, color: next },
              ...(draft.persona ? { persona: { ...draft.persona, color: next } } : {}),
            })
          }
          label={l.palette}
          size="sm"
          className="pointer-events-auto relative z-10 w-fit"
        />
      </InventoryItem>
      <InventoryItem label={draft.persona ? l.persona : l.renderStyle} onOpen={go("appearance")}>
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-[calc(var(--field-radius)-0.125rem)] border border-line-subtle"
            style={{ background: "color-mix(in oklab, var(--agent-color) 12%, var(--muted))" }}
          >
            {draft.persona ? (
              <Persona look={draft.persona} framing="head" size={34} frozen />
            ) : (
              <AgentMascot
                look={look}
                mood="idle"
                framing="head"
                size={22}
                frozen
                {...(draft.render ? { render: draft.render } : {})}
              />
            )}
          </span>
          {draft.persona ? (
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{DEFAULT_PERSONA_CREATOR_LABELS.designs[draft.persona.design]}</span>
              <span className="text-xs text-muted-foreground">
                {DEFAULT_PERSONA_CREATOR_LABELS.kinds[draft.persona.kind]}
                {draft.persona.design === "bitmap" ? ` · ${l.renders[draft.render ?? "dots"]}` : ""}
              </span>
            </span>
          ) : (
            <span className="font-medium">{l.renders[draft.render ?? "dots"]}</span>
          )}
        </div>
      </InventoryItem>
      <InventoryItem label={l.tools} onOpen={go("tools")}>
        {assets.length > 0 ? (
          <AgentCardTools items={assets} max={7} className="flex-wrap" />
        ) : (
          <span className="text-muted-foreground">{l.noToolsYet}</span>
        )}
      </InventoryItem>
      <InventoryItem label={l.systemPrompt} onOpen={go("brain")}>
        {draft.systemPrompt.trim() ? (
          <>
            <p className="m-0 line-clamp-3 font-mono text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
              {draft.systemPrompt}
            </p>
            <span className="mt-1.5 block font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
              {l.tokens(approximateTokens(draft.systemPrompt))}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">{l.promptEmpty}</span>
        )}
      </InventoryItem>
      <InventoryItem label={`${l.model} · ${l.harness}`} onOpen={go("brain")}>
        <div className="flex min-w-0 items-center gap-2">
          {draft.harness ? <AgentIcon agent={draft.harness} size="sm" /> : null}
          <span className="truncate font-mono text-xs">{model}</span>
          <span className="ms-auto shrink-0 rounded-full border border-line px-1.5 py-px text-[0.625rem] text-muted-foreground">
            {l.efforts[draft.effort]}
          </span>
        </div>
        {harness ? <span className="mt-1 block text-xs text-muted-foreground">{harness}</span> : null}
      </InventoryItem>
      <InventoryItem label={l.permissions} onOpen={go("permissions")}>
        <div className={cn("flex items-start gap-2", danger && "text-destructive")}>
          {danger ? <ShieldAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" /> : null}
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{l.modes[draft.permissionMode].title}</span>
            <span className={cn("text-xs", danger ? "opacity-80" : "text-muted-foreground")}>
              {l.modes[draft.permissionMode].detail}
            </span>
          </div>
        </div>
      </InventoryItem>
      <InventoryItem label={l.team} onOpen={go("team")}>
        <span className={cn(!team && "text-muted-foreground")}>
          {team ? `${team} · ${l.roles[draft.teamRole]}` : l.noTeam}
        </span>
        {parent ? (
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {l.inherits} {parent}
          </span>
        ) : null}
      </InventoryItem>
    </aside>
  );
}

export {
  AgentEditorAppearance,
  AgentEditorBrain,
  AgentEditorIdentity,
  AgentEditorInventory,
  AgentEditorModel,
  AgentEditorPermissions,
  AgentEditorPreview,
  AgentEditorPrompt,
  AgentEditorReview,
  AgentEditorTeam,
  AgentEditorTemplates,
  AgentEditorTools,
};
