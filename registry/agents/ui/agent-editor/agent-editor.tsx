/**
 * AgentEditor — create or edit an AI agent: a controlled form over a plain
 * `AgentDraft` (name, role, mascot, model, effort, system prompt, tools,
 * permissions, skills, MCP servers, team, inheritance). Two layouts share the
 * same sections: `AgentEditor`, in tabs, to edit; `AgentWizard`, step by step,
 * to create (from a template). Adapted from Maestro (`features/agents/agent-editor.tsx`,
 * `agent-tabs.tsx`, `parts.tsx`), Leo's own code: the RPC, autosave, stores,
 * harness layers and i18n are gone; the draft, the option lists and the words
 * are props.
 *
 *   const [draft, setDraft] = useState(EMPTY_AGENT_DRAFT);
 *   <AgentEditor value={draft} onChange={setDraft} options={{ models, tools, skills, mcpServers, teams }}
 *     onSave={(d) => save(d)} preview />
 *
 *   <AgentWizard options={{ templates, models, tools }} onComplete={(d) => create(d)} />
 *
 * Every part works alone: a picker with `value` / `onValueChange`
 * (`AgentToolsPicker`, `AgentLookPicker`, `AgentPermissionPicker`,
 * `AgentEffortPicker`), or a section (`AgentEditorTools`…) inside an
 * `AgentEditorProvider`.
 *
 * Props: `value` / `defaultValue` / `onChange`, `options`, `labels`, `tab` /
 * `defaultTab` / `onTabChange`, `tabs` (which sections, in order), `preview`
 * (a live AgentCard beside the form), `onSave` (shows Save; validates first),
 * `actions` (more buttons in the header).
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { cn } from "@/registry/core/lib/utils";

import {
  type AgentEditorLabels,
  type AgentEditorLabelsInput,
  type AgentEditorOptions,
  AgentEditorProvider,
  useAgentEditor,
} from "./context";
import {
  AgentEditorIdentity,
  AgentEditorModel,
  AgentEditorPermissions,
  AgentEditorPreview,
  AgentEditorPrompt,
  AgentEditorTeam,
  AgentEditorTools,
} from "./sections";
import type { AgentDraft } from "./types";

export const AGENT_EDITOR_TABS = ["identity", "prompt", "model", "tools", "permissions", "team"] as const;
export type AgentEditorTab = (typeof AGENT_EDITOR_TABS)[number];

const SECTION: Record<AgentEditorTab, React.ComponentType> = {
  identity: AgentEditorIdentity,
  prompt: AgentEditorPrompt,
  model: AgentEditorModel,
  tools: AgentEditorTools,
  permissions: AgentEditorPermissions,
  team: AgentEditorTeam,
};

export interface AgentEditorProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value?: AgentDraft;
  defaultValue?: AgentDraft;
  onChange?: (draft: AgentDraft) => void;
  options?: AgentEditorOptions;
  labels?: AgentEditorLabelsInput;
  tab?: AgentEditorTab;
  defaultTab?: AgentEditorTab;
  onTabChange?: (tab: AgentEditorTab) => void;
  tabs?: readonly AgentEditorTab[];
  preview?: boolean;
  onSave?: (draft: AgentDraft) => void;
  actions?: React.ReactNode;
}

function AgentEditor({ value, defaultValue, onChange, options, labels, ...props }: AgentEditorProps) {
  return (
    <AgentEditorProvider
      {...(value ? { value } : {})}
      {...(defaultValue ? { defaultValue } : {})}
      {...(onChange ? { onChange } : {})}
      {...(options ? { options } : {})}
      {...(labels ? { labels } : {})}
      validateOnMount={value !== undefined || defaultValue !== undefined}
    >
      <AgentEditorTabs {...props} />
    </AgentEditorProvider>
  );
}

const tabFirstError = (errors: object): AgentEditorTab | undefined =>
  "name" in errors || "description" in errors ? "identity" : "systemPrompt" in errors ? "prompt" : undefined;

/** The tabs layout alone, for use inside your own `AgentEditorProvider`. */
function AgentEditorTabs({
  tab,
  defaultTab,
  onTabChange,
  tabs = AGENT_EDITOR_TABS,
  preview = false,
  onSave,
  actions,
  className,
  ...props
}: Omit<AgentEditorProps, "value" | "defaultValue" | "onChange" | "options" | "labels">) {
  const { draft, labels: l, errors, setShowErrors } = useAgentEditor();
  const [ownTab, setOwnTab] = React.useState<AgentEditorTab>(defaultTab ?? tabs[0] ?? "identity");
  const current = tab ?? ownTab;
  const go = (next: AgentEditorTab) => {
    if (tab === undefined) setOwnTab(next);
    onTabChange?.(next);
  };
  const save = () => {
    setShowErrors(true);
    const bad = tabFirstError(errors);
    if (bad) go(bad);
    else onSave?.(draft);
  };
  return (
    <div
      data-slot="agent-editor"
      className={cn("flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start", className)}
      {...props}
    >
      <Tabs value={current} onValueChange={(next) => go(next as AgentEditorTab)} className="min-w-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 pb-1">
            <TabsList data-slot="agent-editor-tabs" variant="line" className="justify-start">
              {tabs.map((t) => (
                <TabsTrigger key={t} value={t} className="flex-none">
                  {sectionLabel(l, t)}
                  {t === tabFirstError(errors) ? (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-destructive" />
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {actions || onSave ? (
            <div data-slot="agent-editor-actions" className="flex shrink-0 items-center gap-2">
              {actions}
              {onSave ? (
                <Button size="sm" onClick={save}>
                  {l.save}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {tabs.map((t) => {
          const Body = SECTION[t];
          return (
            <TabsContent key={t} value={t}>
              <Body />
            </TabsContent>
          );
        })}
      </Tabs>
      {preview ? <AgentEditorPreview className="lg:sticky lg:top-4 lg:w-80 lg:shrink-0" /> : null}
    </div>
  );
}

const sectionLabel = (l: AgentEditorLabels, key: keyof AgentEditorLabels["sections"]) => l.sections[key];

export { AgentEditor, AgentEditorTabs };
export {
  AGENT_WIZARD_STEPS,
  AgentWizard,
  type AgentWizardProps,
  type AgentWizardStep,
  AgentWizardSteps,
  type AgentWizardStepsProps,
} from "./agent-wizard";
export {
  AgentEditorProvider,
  type AgentEditorProviderProps,
  type AgentEditorOptions,
  type AgentEditorLabels,
  type AgentEditorLabelsInput,
  DEFAULT_AGENT_EDITOR_LABELS,
  useAgentEditor,
} from "./context";
export {
  AgentEditorBlock,
  AgentEffortPicker,
  AgentLookPicker,
  AgentPermissionPicker,
  AgentToolsPicker,
} from "./parts";
export {
  AgentEditorIdentity,
  AgentEditorModel,
  AgentEditorPermissions,
  AgentEditorPreview,
  AgentEditorPrompt,
  AgentEditorReview,
  AgentEditorTeam,
  AgentEditorTemplates,
  AgentEditorTools,
  summaryOfDraft,
} from "./sections";
export * from "./types";
