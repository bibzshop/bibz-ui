"use client";
/**
 * Onboarding — a multi-step welcome flow: welcome, a choice step with cards
 * (what the workspace is for), a form step (workspace name, address, team
 * size), an invite step (emails in a `tags-input`, a role, a share link) and
 * a done step with a summary. Beside the questions, the workspace builds itself: its name, its first
 * pages and its people appear on a card laid on a landscape, as they are given. Step dots, Back, Next
 * and "Skip this step", "Skip setup" in the corner; Escape skips a step. The
 * structure follows Maestro's onboarding flow (`features/onboarding/
 * onboarding-flow.tsx`, `ui.tsx`): header, one screen at a time, footer with
 * Back and the progress pills. Controlled: `step` and `values` may come from
 * outside; nothing is saved here.
 *
 *   <Onboarding onFinish={(values) => api.createWorkspace(values)} onSkipAll={() => navigate("/")} />
 */
import * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { AvatarStack } from "@/registry/base/ui/avatar-group";
import { Button } from "@/registry/base/ui/button";
import { ChoiceCards } from "@/registry/base/ui/choice-cards";
import { CopyButton } from "@/registry/base/ui/copy-button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/registry/base/ui/input-group";
import { Kbd } from "@/registry/base/ui/kbd";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { TagsInput } from "@/registry/base/ui/tags-input";
import { AuthScene } from "@/registry/blocks/ui/auth-scene";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code,
  FileText,
  NotebookPen,
  Palette,
  Rocket,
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
  /** The first pages of the workspace, shown on the preview card. */
  pages?: string[];
}

const CHOICES: OnboardingChoice[] = [
  {
    value: "product",
    label: "Product team",
    description: "Specs, roadmaps and decision logs.",
    icon: Rocket,
    pages: ["Decision log", "Roadmap, first quarter", "Interview notes"],
  },
  {
    value: "engineering",
    label: "Engineering",
    description: "RFCs, runbooks and post-mortems.",
    icon: Code,
    pages: ["On-call guide", "RFC, first draft", "Post-mortem template"],
  },
  {
    value: "design",
    label: "Design",
    description: "Research notes, critiques and handoffs.",
    icon: Palette,
    pages: ["Friday critique", "Research library", "Handoff checklist"],
  },
  {
    value: "personal",
    label: "Just me",
    description: "A private notebook for work in progress.",
    icon: User,
    pages: ["Today", "Reading list", "Half-formed ideas"],
  },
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
  /** The side of the page, from a wide screen up; `null` for none. The workspace taking shape by default. */
  aside?: React.ReactNode;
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
  aside,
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
      <div className={cn("grid flex-1", aside !== null && "@5xl/onboarding:grid-cols-2")}>
        <div className="flex min-w-0 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 @md/onboarding:px-6">
            {brand ?? (
              <span className="flex items-center gap-2 type-display text-sm font-heading">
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

          <main className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-10 @md/onboarding:px-6 @5xl/onboarding:items-start @5xl/onboarding:px-16">
            <form
              key={step}
              data-slot="onboarding-step"
              noValidate
              className="m-auto flex w-full max-w-lg animate-enter flex-col gap-8 @5xl/onboarding:mx-0"
              onSubmit={(e) => {
                e.preventDefault();
                if (step === "done") onFinish?.(values);
                else next();
              }}
            >
              {step === "welcome" ? (
                <StepHeader
                  ref={titleRef}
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
                  <ChoiceCards
                    aria-label="Use"
                    value={values.use}
                    onValueChange={(use) => set({ use })}
                    items={choices.map(({ value, label, description, icon: Icon }) => ({
                      value,
                      title: label,
                      description,
                      icon: <Icon />,
                    }))}
                  />
                </>
              ) : null}

              {step === "workspace" ? (
                <>
                  <StepHeader
                    ref={titleRef}
                    title="Name your workspace"
                    description="Teammates see it when they join."
                  />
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
            <nav aria-label={`Step ${index + 1} of ${STEPS.length}`} className="relative flex items-center">
              <SelectionMark
                active="[aria-current=step]"
                className="before:absolute before:inset-x-0 before:top-1/2 before:h-1.5 before:-translate-y-1/2 before:rounded-(--progress-radius) before:bg-primary"
              />
              {STEPS.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`Go to step ${i + 1}`}
                  aria-current={id === step ? "step" : undefined}
                  disabled={i > index}
                  onClick={() => go(id)}
                  className="group/dot grid h-8 min-w-6 cursor-pointer place-items-center rounded-(--button-radius) outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default pointer-coarse:min-w-8"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 rounded-(--progress-radius) transition-colors duration-base",
                      id === step
                        ? "opacity-0"
                        : i < index
                          ? "bg-muted-foreground group-hover/dot:bg-foreground"
                          : "bg-line-strong",
                    )}
                  />
                </button>
              ))}
            </nav>
            <span />
          </footer>
        </div>
        {aside === null ? null : (
          <div className="hidden @5xl/onboarding:block">
            {aside ?? (
              <WorkspacePreview
                name={values.workspace.trim()}
                address={`${domain}${values.slug || "…"}`}
                choice={choices.find((c) => c.value === values.use)}
                started={index > 0}
                people={[name, ...(skipped.includes("invite") ? [] : values.invites)]}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The workspace as it stands: what is not known yet is a blank line. */
function WorkspacePreview({
  name,
  address,
  choice,
  started,
  people,
}: {
  name: string;
  address: string;
  choice: OnboardingChoice | undefined;
  started: boolean;
  people: string[];
}) {
  return (
    <AuthScene
      scene="balloon"
      data-slot="onboarding-preview"
      title={
        <span className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-(--button-radius) bg-primary text-base text-primary-foreground"
          >
            {name ? name.slice(0, 1).toUpperCase() : <NotebookPen className="size-4" />}
          </span>
          <span className="grid min-w-0">
            <span className={cn("truncate", !name && "text-muted-foreground")}>{name || "Your workspace"}</span>
            <span className="truncate font-sans text-xs font-normal tracking-normal text-muted-foreground normal-case">
              {address}
            </span>
          </span>
        </span>
      }
    >
      <ul className="mt-2.5 grid gap-1 border-t border-line pt-3">
        {(started ? (choice?.pages ?? []) : ["", "", ""]).map((page, i) => (
          <li
            key={page || i}
            className="flex h-7 animate-enter items-center gap-2.5 text-foreground"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <FileText aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            {page ? (
              <span className="truncate">{page}</span>
            ) : (
              <span className="h-2 rounded-(--progress-radius) bg-muted" style={{ width: `${62 - i * 14}%` }} />
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2.5 text-xs">
        <AvatarStack size="sm" max={5} tooltip={false} people={people.map((person) => ({ name: person }))} />
        {people.length === 1 ? "Only you, for now" : `${people.length} people`}
      </div>
    </AuthScene>
  );
}

function StepHeader({
  title,
  description,
  ref,
}: {
  title: string;
  description: string;
  ref?: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <div data-slot="onboarding-header" className="flex flex-col gap-3">
      <h1
        ref={ref}
        tabIndex={-1}
        className="type-display text-[clamp(2rem,4cqi,3.25rem)] leading-[1.05] font-heading text-balance outline-none"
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
