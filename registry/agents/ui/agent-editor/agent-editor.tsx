/**
 * AgentEditor — create or edit an AI agent as a character sheet in three
 * columns: on the left the sections (Identity, Appearance, Brain, Tools,
 * Permissions, Team), each marked complete, to do or wrong; in the centre the
 * stage, the mascot in full with a row that plays each mood and its loader,
 * then the open section; on the right the inventory, every asset of the agent
 * at a glance, each one a shortcut to its section. Container queries stack the
 * columns cleanly when it is narrow. A controlled form over a plain
 * `AgentDraft`; `AgentWizard` walks the same sections step by step. Adapted
 * from Maestro (`features/agents/agent-editor.tsx`, `agent-tabs.tsx`,
 * `parts.tsx`), Leo's own code: the RPC, autosave, stores, harness layers and
 * i18n are gone; the draft, the option lists and the words are props.
 *
 *   const [draft, setDraft] = useState(EMPTY_AGENT_DRAFT);
 *   <AgentEditor value={draft} onChange={setDraft} options={{ models, tools, skills, mcpServers, teams }}
 *     onSave={(d) => save(d)} />
 *
 *   <AgentWizard options={{ templates, models, tools }} onComplete={(d) => create(d)} />
 *
 * Every part works alone: a picker with `value` / `onValueChange`
 * (`AgentLookPicker`, `AgentRenderPicker`, `AgentColorSwatches`,
 * `AgentToolsPicker`, `AgentPermissionPicker`, `AgentEffortPicker`), `AgentStage`,
 * or a section (`AgentEditorTools`, `AgentEditorInventory`…) inside an
 * `AgentEditorProvider`.
 *
 * Props: `value` / `defaultValue` / `onChange`, `options`, `labels`, `tab` /
 * `defaultTab` / `onTabChange` (the open section; `prompt` and `model` still
 * open Brain), `tabs` (which sections, in order), `inventory` (the right
 * column, default true), `preview` (a live AgentCard under the inventory),
 * `onSave` (shows Save; validates first), `actions` (more buttons in the
 * header), `layoutId` (pairs with an `AgentCard` of the same id).
 */
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import * as React from "react";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import { Button } from "@/registry/base/ui/button";
import { Brain, Check, IdCard, Palette, Shield, Users, Wrench } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

import { type AgentEditorLabelsInput, type AgentEditorOptions, AgentEditorProvider, useAgentEditor } from "./context";
import { AgentStage } from "./parts";
import {
  AgentEditorAppearance,
  AgentEditorBrain,
  AgentEditorIdentity,
  AgentEditorInventory,
  AgentEditorPermissions,
  AgentEditorPreview,
  AgentEditorTeam,
  AgentEditorTools,
} from "./sections";
import {
  AGENT_EDITOR_SECTIONS,
  type AgentDraft,
  type AgentEditorSection,
  type AgentSectionState,
  type AgentStageMood,
  agentSectionStates,
  draftColor,
} from "./types";

/** The sections, in order. Former names `prompt` and `model` open `brain`. */
export const AGENT_EDITOR_TABS = AGENT_EDITOR_SECTIONS;
export type AgentEditorTab = AgentEditorSection | "prompt" | "model";

const toSection = (tab: AgentEditorTab): AgentEditorSection => (tab === "prompt" || tab === "model" ? "brain" : tab);

const SECTION: Record<AgentEditorSection, React.ComponentType> = {
  identity: AgentEditorIdentity,
  appearance: AgentEditorAppearance,
  brain: AgentEditorBrain,
  tools: AgentEditorTools,
  permissions: AgentEditorPermissions,
  team: AgentEditorTeam,
};

const ICON: Record<AgentEditorSection, React.ComponentType<{ className?: string }>> = {
  identity: IdCard,
  appearance: Palette,
  brain: Brain,
  tools: Wrench,
  permissions: Shield,
  team: Users,
};

/** What the mascot plays while a section is open, until a mood is picked. */
const MOOD_OF_SECTION: Record<AgentEditorSection, AgentStageMood> = {
  identity: "idle",
  appearance: "celebrating",
  brain: "thinking",
  tools: "typing",
  permissions: "attention",
  team: "idle",
};

export interface AgentEditorProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value?: AgentDraft;
  defaultValue?: AgentDraft;
  onChange?: (draft: AgentDraft) => void;
  options?: AgentEditorOptions;
  labels?: AgentEditorLabelsInput;
  tab?: AgentEditorTab;
  defaultTab?: AgentEditorTab;
  onTabChange?: (tab: AgentEditorSection) => void;
  tabs?: readonly AgentEditorTab[];
  /** The right column, every asset at a glance. Default true. */
  inventory?: boolean;
  /** A live AgentCard under the inventory. */
  preview?: boolean;
  onSave?: (draft: AgentDraft) => void;
  actions?: React.ReactNode;
  /** A shared-layout id: an `AgentCard` with the same id expands into the editor. */
  layoutId?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

function AgentEditor({ value, defaultValue, onChange, options, labels, ...props }: AgentEditorProps) {
  return (
    <AgentEditorProvider
      {...(value ? { value } : {})}
      {...(defaultValue ? { defaultValue } : {})}
      {...(onChange ? { onChange } : {})}
      {...(options ? { options } : {})}
      {...(labels ? { labels } : {})}
      // A blank draft is not wrong yet: its errors wait for Save.
      validateOnMount={Boolean((value ?? defaultValue)?.name.trim())}
    >
      <AgentEditorTabs {...props} />
    </AgentEditorProvider>
  );
}

const firstError = (states: Record<AgentEditorSection, AgentSectionState>, among: readonly AgentEditorSection[]) =>
  among.find((s) => states[s] === "error");

function SectionMark({ state, label }: { state: AgentSectionState; label: string }) {
  return (
    <span
      data-state={state}
      title={label}
      className={cn(
        "ms-auto grid size-4 shrink-0 place-items-center rounded-full",
        state === "done" && "bg-[color-mix(in_oklab,var(--success)_16%,transparent)] text-success",
        state === "todo" && "border border-dashed border-line-strong",
        state === "error" && "bg-[color-mix(in_oklab,var(--destructive)_16%,transparent)]",
        state === "optional" && "border border-line",
      )}
    >
      {state === "done" ? <Check aria-hidden="true" className="size-2.5" /> : null}
      {state === "error" ? <span aria-hidden="true" className="size-1.5 rounded-full bg-destructive" /> : null}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** The character-sheet layout alone, for use inside your own `AgentEditorProvider`. */
function AgentEditorTabs({
  tab,
  defaultTab,
  onTabChange,
  tabs: tabsProp = AGENT_EDITOR_SECTIONS,
  inventory = true,
  preview = false,
  onSave,
  actions,
  layoutId,
  effect = "inherit",
  className,
  style,
  ...props
}: Omit<AgentEditorProps, "value" | "defaultValue" | "onChange" | "options" | "labels">) {
  const { draft, labels: l, errors, setShowErrors, showErrors } = useAgentEditor();
  const preset = useMotionPreset();
  const navId = React.useId();
  const sections = React.useMemo(() => [...new Set(tabsProp.map(toSection))], [tabsProp]);
  const [own, setOwn] = React.useState<AgentEditorSection>(
    defaultTab ? toSection(defaultTab) : (sections[0] ?? "identity"),
  );
  const current = tab ? toSection(tab) : own;
  const [picked, setPicked] = React.useState<{ section: AgentEditorSection; mood: AgentStageMood } | null>(null);
  const mood = picked?.section === current ? picked.mood : MOOD_OF_SECTION[current];
  const states = agentSectionStates(draft, errors);
  const go = (next: AgentEditorSection) => {
    if (tab === undefined) setOwn(next);
    onTabChange?.(next);
  };
  const save = () => {
    setShowErrors(true);
    const bad = firstError(agentSectionStates(draft, errors), sections);
    if (bad) go(bad);
    else onSave?.(draft);
  };
  const look = draft.look;
  const Body = SECTION[current];
  const name = draft.name.trim() || l.namePlaceholder;
  const rest = props as React.ComponentProps<typeof motion.div>;
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-slot="agent-editor"
        {...(layoutId ? { layoutId } : {})}
        {...effectProps(effect)}
        className={cn("@container/editor flex min-w-0 flex-col gap-6", effectClass(effect), className)}
        style={{ "--agent-color": draftColor(draft), ...style } as React.CSSProperties}
        {...rest}
      >
        <header
          data-slot="agent-editor-header"
          className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-subtle pb-5"
        >
          <AgentAvatar
            name={name}
            effect={effect}
            {...(look ? { look } : {})}
            {...(draft.persona ? { persona: draft.persona } : {})}
            {...(draft.render ? { render: draft.render } : {})}
            {...(draft.avatarSrc ? { src: draft.avatarSrc } : {})}
            size="xl"
          />
          <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
            <h2
              className={cn(
                "m-0 truncate text-xl font-semibold tracking-tight",
                !draft.name.trim() && "text-muted-foreground",
              )}
            >
              {name}
            </h2>
            <p className="m-0 truncate text-sm text-muted-foreground">
              {draft.description || l.descriptionPlaceholder}
            </p>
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
        </header>
        <div
          className={cn(
            "grid min-w-0 items-start gap-6",
            "@3xl/editor:grid-cols-[10.5rem_minmax(0,1fr)]",
            inventory && "@5xl/editor:grid-cols-[11rem_minmax(0,1fr)_17rem]",
          )}
        >
          <nav
            aria-label={l.navigation}
            data-slot="agent-editor-nav"
            className="-mx-1 flex min-w-0 gap-0.5 overflow-x-auto ps-1 pe-8 pb-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] @3xl/editor:sticky @3xl/editor:[mask-image:none] @3xl/editor:top-4 @3xl/editor:mx-0 @3xl/editor:flex-col @3xl/editor:overflow-visible @3xl/editor:px-0"
          >
            {sections.map((s) => {
              const Icon = ICON[s];
              const on = s === current;
              const state = states[s];
              return (
                <button
                  key={s}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  data-state={state}
                  onClick={(event) => {
                    go(s);
                    event.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest" });
                  }}
                  className={cn(
                    "relative flex shrink-0 items-center gap-2.5 rounded-(--field-radius) px-2.5 py-2 text-sm whitespace-nowrap text-muted-foreground outline-none",
                    "transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    on && "font-medium text-foreground",
                  )}
                >
                  {on ? (
                    <motion.span
                      layoutId={navId}
                      className="absolute inset-0 rounded-(--field-radius) bg-accent"
                      transition={preset.spring.snappy}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 start-0 hidden w-0.5 rounded-full bg-(--agent-color) @3xl/editor:block"
                      />
                    </motion.span>
                  ) : null}
                  <Icon className="relative hidden size-4 shrink-0 @3xl/editor:block" />
                  <span className="relative">{l.sections[s]}</span>
                  <span className="relative ms-auto ps-1">
                    <SectionMark
                      state={state === "error" && !showErrors ? "todo" : state}
                      label={l.sectionState[state]}
                    />
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="flex min-w-0 flex-col gap-5">
            <AgentStage
              {...(look ? { look } : {})}
              {...(draft.persona ? { persona: draft.persona } : {})}
              {...(draft.render ? { render: draft.render } : {})}
              mood={mood}
              onMoodChange={(m) => setPicked({ section: current, mood: m })}
              name={name}
              labels={l}
            />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current}
                data-slot="agent-editor-panel"
                data-section={current}
                variants={preset.variants.exit}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="min-w-0"
              >
                <Body />
              </motion.div>
            </AnimatePresence>
          </div>
          {inventory || preview ? (
            <div className="flex min-w-0 flex-col gap-3 @3xl/editor:col-start-2 @5xl/editor:sticky @5xl/editor:top-4 @5xl/editor:col-start-3 @5xl/editor:row-start-1">
              {inventory ? (
                <>
                  <span className="px-0.5 text-xs font-semibold tracking-tight">{l.inventory}</span>
                  <AgentEditorInventory onNavigate={go} />
                </>
              ) : null}
              {preview ? <AgentEditorPreview /> : null}
            </div>
          ) : null}
        </div>
      </motion.div>
    </MotionConfig>
  );
}

export {
  AGENT_WIZARD_STEPS,
  AgentWizard,
  type AgentWizardProps,
  type AgentWizardStep,
  AgentWizardSteps,
  type AgentWizardStepsProps,
} from "./agent-wizard";
export {
  type AgentEditorLabels,
  type AgentEditorLabelsInput,
  type AgentEditorOptions,
  AgentEditorProvider,
  type AgentEditorProviderProps,
  DEFAULT_AGENT_EDITOR_LABELS,
  useAgentEditor,
} from "./context";
export {
  AgentColorSwatches,
  AgentEditorBlock,
  AgentEffortPicker,
  AgentLookPicker,
  AgentPermissionPicker,
  AgentRenderPicker,
  AgentStage,
  type AgentStageProps,
  AgentToolsPicker,
} from "./parts";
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
  summaryOfDraft,
} from "./sections";
export * from "./types";
export { AgentEditor, AgentEditorTabs };
