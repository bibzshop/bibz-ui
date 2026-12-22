"use client";
/**
 * Onboarding — a multi-step welcome flow: welcome, a choice step with cards
 * (what the workspace is for), a form step (workspace name, address, team
 * size), an invite step (emails in a `tags-input`, a role, a share link) and
 * a done step with a summary. Step dots, Back, Next and
 * "Skip this step", "Skip setup" in the corner; Escape skips a step. The
 * structure follows Maestro's onboarding flow (`features/onboarding/
 * onboarding-flow.tsx`, `ui.tsx`): header, one screen at a time, footer with
 * Back and the progress pills. Controlled: `step` and `values` may come from
 * outside; nothing is saved here.
 *
 *   <Onboarding onFinish={(values) => api.createWorkspace(values)} onSkipAll={() => navigate("/")} />
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { CopyButton } from "@/registry/base/ui/copy-button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/registry/base/ui/input-group";
import { Kbd } from "@/registry/base/ui/kbd";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { TagsInput } from "@/registry/base/ui/tags-input";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code,
  NotebookPen,
  Palette,
  PartyPopper,
  Rocket,
  Sparkles,
  User,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

// ── Data ────────────────────────────────────────────────────────────────────

export type OnboardingStep = "welcome" | "use" | "workspace" | "invite" | "done";

export interface OnboardingValues {
  use: string;
  workspace: string;
  slug: string;
  size: string;
  invites: string[];
  role: string;
}

export interface OnboardingChoice {
  value: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CHOICES: OnboardingChoice[] = [
  { value: "product", label: "Product team", description: "Specs, roadmaps and decision logs.", icon: Rocket },
  { value: "engineering", label: "Engineering", description: "RFCs, runbooks and post-mortems.", icon: Code },
  { value: "design", label: "Design", description: "Research notes, critiques and handoffs.", icon: Palette },
  { value: "personal", label: "Just me", description: "A private notebook for work in progress.", icon: User },
];

const DEFAULT_VALUES: OnboardingValues = {
  use: "product",
  workspace: "",
  slug: "",
  size: "2-10",
  invites: [],
  role: "editor",
};

const STEPS: OnboardingStep[] = ["welcome", "use", "workspace", "invite", "done"];

// ── Presentation ────────────────────────────────────────────────────────────

export interface OnboardingProps {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  step?: OnboardingStep;
  defaultStep?: OnboardingStep;
  onStepChange?: (step: OnboardingStep) => void;
  values?: OnboardingValues;
  defaultValues?: Partial<OnboardingValues>;
  onValuesChange?: (values: OnboardingValues) => void;
  /** The choice step's cards. */
  choices?: OnboardingChoice[];
  /** The person's first name for the welcome. */
  name?: string;
  /** The address prefix shown before the slug. */
  domain?: string;
  /** "Open my workspace" on the last step. */
  onFinish?: (values: OnboardingValues) => void;
  /** "Skip setup" in the corner. */
  onSkipAll?: () => void;
  brand?: React.ReactNode;
  className?: string;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Onboarding({
  step: stepProp,
  defaultStep = "welcome",
  onStepChange,
  values: valuesProp,
  defaultValues,
  onValuesChange,
  choices = CHOICES,
  name = "Camille",
  domain = "fieldnote.app/",
  onFinish,
  onSkipAll,
  brand,
  effect = "inherit",
  className,
}: OnboardingProps) {
  const [innerStep, setInnerStep] = React.useState(defaultStep);
  const step = stepProp ?? innerStep;
  const [innerValues, setInnerValues] = React.useState<OnboardingValues>({ ...DEFAULT_VALUES, ...defaultValues });
  const values = valuesProp ?? innerValues;
  const [workspaceError, setWorkspaceError] = React.useState<string | undefined>(undefined);
  const [skipped, setSkipped] = React.useState<OnboardingStep[]>([]);
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const index = STEPS.indexOf(step);

  const go = (next: OnboardingStep) => {
    if (stepProp === undefined) setInnerStep(next);
    onStepChange?.(next);
  };
  const set = (patch: Partial<OnboardingValues>) => {
    const next = { ...values, ...patch };
    if (valuesProp === undefined) setInnerValues(next);
    onValuesChange?.(next);
  };

  const next = () => {
    if (step === "workspace") {
      if (!values.workspace.trim()) {
        setWorkspaceError("Give your workspace a name.");
        return;
      }
      setWorkspaceError(undefined);
    }
    setSkipped((s) => s.filter((x) => x !== step));
    const following = STEPS[index + 1];
    if (following) go(following);
  };
  const back = () => {
    const previous = STEPS[index - 1];
    if (previous) go(previous);
  };
  const skip = () => {
    const following = STEPS[index + 1];
    if (!following || step === "welcome" || step === "workspace") return;
    setSkipped((s) => [...s.filter((x) => x !== step), step]);
    go(following);
  };

  // After a step change (not on mount), move focus to the new screen's title,
  // so a screen reader hears where it is.
  const shownStep = React.useRef(step);
  React.useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  const skippable = step === "use" || step === "invite";

  return (
    <div
      data-slot="onboarding"
      {...effectProps(effect)}
      data-step={step}
      className={cn(
        "@container/onboarding flex min-h-full w-full flex-col text-foreground",
        effectClass(effect),
        className,
      )}
      onKeyDown={(e) => {
        if (e.key === "Escape" && skippable && !e.defaultPrevented) {
          e.preventDefault();
          skip();
        }
      }}
    >
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 @md/onboarding:px-6">
        {brand ?? (
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex size-7 items-center justify-center rounded-(--button-radius) bg-primary text-primary-foreground">
              <NotebookPen className="size-3.5" />
            </span>
            Fieldnote
          </span>
        )}
        {step !== "done" && onSkipAll ? (
          <Button variant="ghost" size="sm" onClick={onSkipAll}>
            Skip setup
          </Button>
        ) : null}
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-10 @md/onboarding:px-6">
        <form
          key={step}
          data-slot="onboarding-step"
          noValidate
          className="m-auto flex w-full max-w-xl animate-enter flex-col gap-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (step === "done") onFinish?.(values);
            else next();
          }}
        >
          {step === "welcome" ? (
            <StepHeader
              ref={titleRef}
              icon={<Sparkles />}
              title={`Hi ${name}, let’s set up your workspace.`}
              description="Three questions, about a minute."
            />
          ) : null}

          {step === "use" ? (
            <>
              <StepHeader
                ref={titleRef}
                title="What will you use Fieldnote for?"
                description="You start with templates that fit."
              />
              <RadioGroup
                value={values.use}
                onValueChange={(use) => set({ use })}
                aria-label="Use"
                className="grid gap-3 @md/onboarding:grid-cols-2"
              >
                {choices.map((choice) => (
                  <label
                    key={choice.value}
                    htmlFor={`onboarding-use-${choice.value}`}
                    data-slot="onboarding-choice"
                    className="surface-card flex cursor-pointer items-start gap-3 rounded-(--card-radius) border border-line bg-card p-4 shadow-(--card-shadow) transition-colors hover:border-line-strong has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-(--button-radius) bg-muted text-foreground">
                      <choice.icon className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-medium">{choice.label}</span>
                      <span className="text-sm text-muted-foreground">{choice.description}</span>
                    </span>
                    <RadioGroupItem id={`onboarding-use-${choice.value}`} value={choice.value} className="mt-0.5" />
                  </label>
                ))}
              </RadioGroup>
            </>
          ) : null}

          {step === "workspace" ? (
            <>
              <StepHeader ref={titleRef} title="Name your workspace" description="Teammates see it when they join." />
              <FieldGroup className="gap-5">
                <Field data-invalid={workspaceError ? true : undefined}>
                  <FieldLabel htmlFor="onboarding-workspace">Workspace name</FieldLabel>
                  <Input
                    id="onboarding-workspace"
                    placeholder="Halden"
                    value={values.workspace}
                    aria-invalid={workspaceError ? true : undefined}
                    onChange={(e) => {
                      const workspace = e.target.value;
                      const auto = values.slug === "" || values.slug === slugify(values.workspace);
                      set(auto ? { workspace, slug: slugify(workspace) } : { workspace });
                    }}
                  />
                  {workspaceError ? <FieldError>{workspaceError}</FieldError> : null}
                </Field>
                <Field>
                  <FieldLabel htmlFor="onboarding-slug">Address</FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>{domain}</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="onboarding-slug"
                      placeholder="halden"
                      value={values.slug}
                      onChange={(e) => set({ slug: slugify(e.target.value) })}
                    />
                  </InputGroup>
                </Field>
                <Field>
                  <FieldLabel htmlFor="onboarding-size">Team size</FieldLabel>
                  <Select value={values.size} onValueChange={(size) => set({ size })}>
                    <SelectTrigger id="onboarding-size" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Just me</SelectItem>
                      <SelectItem value="2-10">2–10 people</SelectItem>
                      <SelectItem value="11-50">11–50 people</SelectItem>
                      <SelectItem value="51-200">51–200 people</SelectItem>
                      <SelectItem value="200+">More than 200</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </>
          ) : null}

          {step === "invite" ? (
            <>
              <StepHeader
                ref={titleRef}
                title="Invite your teammates"
                description="They get an email with a link to join."
              />
              <FieldGroup className="gap-5">
                <Field>
                  <FieldLabel htmlFor="onboarding-invites">Email addresses</FieldLabel>
                  <TagsInput
                    id="onboarding-invites"
                    label="Email addresses"
                    placeholder="name@company.com, then Enter"
                    value={values.invites}
                    onValueChange={(invites) => set({ invites })}
                    delimiters={[",", " ", ";"]}
                    addOnBlur
                    max={20}
                    validate={(tag) => (EMAIL.test(tag) ? undefined : `“${tag}” isn’t an email address.`)}
                  />
                  <FieldDescription>You can paste a whole list.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="onboarding-role">They join as</FieldLabel>
                  <Select value={values.role} onValueChange={(role) => set({ role })}>
                    <SelectTrigger id="onboarding-role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin: manage members and billing</SelectItem>
                      <SelectItem value="editor">Editor: write and comment</SelectItem>
                      <SelectItem value="viewer">Viewer: read and comment</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="onboarding-link">Or share an invite link</FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      id="onboarding-link"
                      readOnly
                      value={`https://${domain}${values.slug || "halden"}/join/7Kq2-vX9p`}
                    />
                    <InputGroupAddon align="inline-end">
                      <CopyButton value={`https://${domain}${values.slug || "halden"}/join/7Kq2-vX9p`} />
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              </FieldGroup>
            </>
          ) : null}

          {step === "done" ? (
            <>
              <StepHeader
                ref={titleRef}
                icon={<PartyPopper />}
                title={`${values.workspace.trim() || "Your workspace"} is ready.`}
                description="A few starter pages are waiting for you."
              />
              <ul data-slot="onboarding-summary" className="flex flex-col border-y border-line text-sm">
                <SummaryRow
                  label="Used for"
                  value={
                    skipped.includes("use")
                      ? "Skipped"
                      : (choices.find((c) => c.value === values.use)?.label ?? values.use)
                  }
                  onEdit={() => go("use")}
                />
                <SummaryRow
                  label="Address"
                  value={`${domain}${values.slug || slugify(values.workspace) || "—"}`}
                  onEdit={() => go("workspace")}
                />
                <SummaryRow
                  label="Invited"
                  value={
                    values.invites.length && !skipped.includes("invite")
                      ? `${values.invites.length} ${values.invites.length === 1 ? "person" : "people"} as ${values.role}`
                      : "No one yet"
                  }
                  onEdit={() => go("invite")}
                />
              </ul>
            </>
          ) : null}

          <div data-slot="onboarding-actions" className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" className="group/next">
              {step === "welcome" ? "Get started" : step === "done" ? "Open my workspace" : "Continue"}
              <ArrowRight
                aria-hidden
                className="transition-transform duration-base group-hover/next:translate-x-0.5 motion-reduced:transition-none"
              />
            </Button>
            {skippable ? (
              <Button type="button" variant="ghost" size="lg" onClick={skip}>
                Skip this step
                <Kbd className="ms-1 hidden @md/onboarding:inline-flex">Esc</Kbd>
              </Button>
            ) : null}
          </div>
        </form>
      </main>

      <footer className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 @md/onboarding:px-6">
        <span>
          {index > 0 && step !== "done" ? (
            <Button variant="ghost" size="sm" onClick={back}>
              <ArrowLeft aria-hidden />
              Back
            </Button>
          ) : null}
        </span>
        <nav aria-label={`Step ${index + 1} of ${STEPS.length}`} className="flex items-center">
          {STEPS.map((id, i) => (
            <button
              key={id}
              type="button"
              aria-label={`Go to step ${i + 1}`}
              aria-current={id === step ? "step" : undefined}
              disabled={i > index}
              onClick={() => go(id)}
              className="group/dot grid h-8 min-w-6 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default"
            >
              <span
                aria-hidden
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-base",
                  id === step
                    ? "w-6 bg-primary"
                    : i < index
                      ? "w-1.5 bg-muted-foreground group-hover/dot:bg-foreground"
                      : "w-1.5 bg-line-strong",
                )}
              />
            </button>
          ))}
        </nav>
        <span />
      </footer>
    </div>
  );
}

function StepHeader({
  icon,
  title,
  description,
  ref,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  ref?: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <div data-slot="onboarding-header" className="flex flex-col gap-3">
      {icon ? (
        <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary [&_svg]:size-6">
          {icon}
        </span>
      ) : null}
      <h1
        ref={ref}
        tabIndex={-1}
        className="type-display text-3xl leading-tight font-semibold tracking-tight text-balance outline-none @md/onboarding:text-4xl"
      >
        {title}
      </h1>
      <p className="max-w-prose text-base text-pretty text-muted-foreground">{description}</p>
    </div>
  );
}

function SummaryRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
      <Check aria-hidden className="size-4 shrink-0 text-success" />
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{value}</span>
      <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
        Edit
      </Button>
    </li>
  );
}
