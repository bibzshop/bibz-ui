/**
 * AgentWizard — create an agent step by step: template, identity, appearance, model,
 * prompt, tools, permissions, then a review with the live card. Same draft
 * and sections as `AgentEditor`. "Next" checks the step before moving on;
 * the steps already seen stay clickable.
 *
 * Parts: AgentWizard, AgentWizardSteps (the step bar, usable alone with
 * `steps`, `current`, `onStepClick`). The library's `stepper` is a number
 * field, so the step bar is drawn here.
 *
 * Props: `value` / `defaultValue` / `onChange`, `options` (with `templates`
 * the first step offers them), `labels`, `steps`, `step` / `defaultStep` /
 * `onStepChange`, `onComplete(draft)`, `onCancel`.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ArrowLeft, ArrowRight, Check } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

import {
  type AgentEditorLabels,
  type AgentEditorLabelsInput,
  type AgentEditorOptions,
  AgentEditorProvider,
  useAgentEditor,
} from "./context";
import {
  AgentEditorAppearance,
  AgentEditorIdentity,
  AgentEditorModel,
  AgentEditorPermissions,
  AgentEditorPrompt,
  AgentEditorReview,
  AgentEditorTemplates,
  AgentEditorTools,
} from "./sections";
import type { AgentDraft, AgentDraftErrors } from "./types";

export const AGENT_WIZARD_STEPS = [
  "template",
  "identity",
  "appearance",
  "model",
  "prompt",
  "tools",
  "permissions",
  "review",
] as const;
export type AgentWizardStep = (typeof AGENT_WIZARD_STEPS)[number];

const BODY: Record<AgentWizardStep, React.ComponentType> = {
  template: AgentEditorTemplates,
  identity: AgentEditorIdentity,
  appearance: AgentEditorAppearance,
  model: AgentEditorModel,
  prompt: AgentEditorPrompt,
  tools: AgentEditorTools,
  permissions: AgentEditorPermissions,
  review: AgentEditorReview,
};

/** The fields a step owns: "Next" is refused while one of them is wrong. */
const STEP_FIELDS: Partial<Record<AgentWizardStep, (keyof AgentDraftErrors)[]>> = {
  identity: ["name", "description"],
  prompt: ["systemPrompt"],
};

export interface AgentWizardProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value?: AgentDraft;
  defaultValue?: AgentDraft;
  onChange?: (draft: AgentDraft) => void;
  options?: AgentEditorOptions;
  labels?: AgentEditorLabelsInput;
  /** Which steps, in order; "template" is skipped when there are no templates. */
  steps?: readonly AgentWizardStep[];
  step?: AgentWizardStep;
  defaultStep?: AgentWizardStep;
  onStepChange?: (step: AgentWizardStep) => void;
  onComplete?: (draft: AgentDraft) => void;
  /** Shows a Cancel button on the first step. */
  onCancel?: () => void;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

function AgentWizard({ value, defaultValue, onChange, options, labels, ...props }: AgentWizardProps) {
  return (
    <AgentEditorProvider
      {...(value ? { value } : {})}
      {...(defaultValue ? { defaultValue } : {})}
      {...(onChange ? { onChange } : {})}
      {...(options ? { options } : {})}
      {...(labels ? { labels } : {})}
    >
      <WizardBody {...props} />
    </AgentEditorProvider>
  );
}

function WizardBody({
  steps: stepsProp = AGENT_WIZARD_STEPS,
  step,
  defaultStep,
  onStepChange,
  onComplete,
  onCancel,
  effect = "inherit",
  className,
  ...props
}: Omit<AgentWizardProps, "value" | "defaultValue" | "onChange" | "options" | "labels">) {
  const { draft, options, labels: l, errors, setShowErrors } = useAgentEditor();
  const steps = stepsProp.filter((s) => s !== "template" || (options.templates?.length ?? 0) > 0);
  const [own, setOwn] = React.useState<AgentWizardStep>(defaultStep ?? steps[0] ?? "identity");
  const current = step ?? own;
  const index = Math.max(0, steps.indexOf(current));
  const [reached, setReached] = React.useState(index);
  const panel = React.useRef<HTMLDivElement>(null);
  const go = (next: AgentWizardStep) => {
    if (step === undefined) setOwn(next);
    onStepChange?.(next);
    setReached((r) => Math.max(r, steps.indexOf(next)));
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  };
  const blocked = (s: AgentWizardStep) => (STEP_FIELDS[s] ?? []).some((f) => errors[f] !== undefined);
  const next = () => {
    if (blocked(current)) {
      setShowErrors(true);
      return;
    }
    const after = steps[index + 1];
    if (after) go(after);
    else {
      const firstBad = steps.find(blocked);
      if (firstBad) {
        setShowErrors(true);
        go(firstBad);
      } else onComplete?.(draft);
    }
  };
  const Body = BODY[current];
  const last = index === steps.length - 1;
  return (
    <div
      data-slot="agent-wizard"
      {...effectProps(effect)}
      className={cn("@container/wizard flex min-w-0 flex-col gap-5", effectClass(effect), className)}
      {...props}
    >
      <AgentWizardSteps
        steps={steps}
        current={current}
        reached={reached}
        labels={l}
        onStepClick={(s) => {
          if (steps.indexOf(s) <= reached) go(s);
        }}
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="group"
        aria-label={`${l.stepOf(index + 1, steps.length)}: ${l.sections[current]}`}
        data-slot="agent-wizard-panel"
        data-step={current}
        className="min-w-0 outline-none"
      >
        {current === "template" ? <p className="m-0 mb-3 text-sm text-muted-foreground">{l.templateHint}</p> : null}
        <Body />
      </div>
      <div data-slot="agent-wizard-footer" className="flex items-center gap-2 border-t border-line pt-4">
        {index > 0 ? (
          <Button type="button" variant="ghost" onClick={() => go(steps[index - 1] ?? current)}>
            <ArrowLeft /> {l.back}
          </Button>
        ) : onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {l.back}
          </Button>
        ) : null}
        <span className="ms-auto text-xs text-muted-foreground tabular-nums">{l.stepOf(index + 1, steps.length)}</span>
        <Button type="button" onClick={next}>
          {last ? (
            <>
              <Check /> {l.create}
            </>
          ) : (
            <>
              {l.next} <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export interface AgentWizardStepsProps extends Omit<React.ComponentProps<"ol">, "children"> {
  steps: readonly AgentWizardStep[];
  current: AgentWizardStep;
  /** The furthest step seen: it and the ones before are clickable. */
  reached?: number;
  labels?: Pick<AgentEditorLabels, "sections">;
  onStepClick?: (step: AgentWizardStep) => void;
}

/** The step bar: numbered dots, done ones checked, the current one filled. Labels hide on narrow screens. */
function AgentWizardSteps({
  steps,
  current,
  reached,
  labels,
  onStepClick,
  className,
  ...props
}: AgentWizardStepsProps) {
  const at = steps.indexOf(current);
  const furthest = reached ?? at;
  return (
    <ol
      data-slot="agent-wizard-steps"
      className={cn("m-0 flex list-none items-center gap-1 p-0", className)}
      {...props}
    >
      {steps.map((s, i) => {
        const state = i < at ? "done" : i === at ? "current" : "upcoming";
        const word = labels?.sections[s] ?? s;
        return (
          <li
            key={s}
            data-state={state}
            className={cn("flex min-w-0 items-center gap-1", state === "current" ? "flex-none" : i > 0 && "flex-1")}
          >
            {i > 0 ? (
              <span aria-hidden="true" className={cn("h-px min-w-2 flex-1", i <= at ? "bg-primary" : "bg-line")} />
            ) : null}
            <button
              type="button"
              disabled={i > furthest}
              aria-current={state === "current" ? "step" : undefined}
              aria-label={word}
              onClick={() => onStepClick?.(s)}
              className={cn(
                "flex min-w-0 shrink-0 items-center gap-1.5 rounded-(--button-radius) px-1 py-0.5 text-xs outline-none",
                "focus-visible:ring-[3px] focus-visible:ring-ring/50 enabled:cursor-pointer disabled:cursor-default",
                state === "upcoming" ? "text-muted-foreground" : "text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border text-xs font-medium tabular-nums",
                  state === "current" && "border-primary bg-primary text-primary-foreground",
                  state === "done" && "border-primary text-primary",
                  state === "upcoming" && "border-line",
                )}
              >
                {state === "done" ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("hidden truncate font-medium @2xl/wizard:inline", state === "current" && "inline")}>
                {word}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export { AgentWizard, AgentWizardSteps };
