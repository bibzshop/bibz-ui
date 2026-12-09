"use client";

/**
 * Ready-made approval cards, composed from the ApprovalCard parts. Copied from Maestro
 * (`apps/web/src/features/decisions/{permission,plan,question}-card.tsx`), detached from its
 * contract, i18n and third-party content renderer: texts come in as props, `labels` holds the UI words.
 *
 * - PermissionApproval: a tool call to allow — `tool`, `target` (command, path, URL; hidden characters
 *   shown as ⟨U+XXXX⟩), `input` (arguments, shown as JSON), `notes`, `review` (a reason to read it all:
 *   the allow buttons wait for "View all"), `proposedRule` ("Always allow" shows the rule first).
 * - PlanApproval: `plan` (text or nodes), `readable` (false hides Approve), feedback sent with
 *   "Keep planning" as `feedback`.
 * - QuestionApproval: `questions` ({ question, header?, options: { label, description? }[],
 *   multiSelect? }), one page each, "Other…" free text; sends `answers` ({ [question]: answer }).
 */
import type * as React from "react";
import { useId, useState } from "react";

import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardArmIndicator,
  ApprovalCardContent,
  ApprovalCardEyebrow,
  ApprovalCardHeader,
  ApprovalCardHint,
  type ApprovalCardProps,
  ApprovalCardTitle,
  type ApprovalOption,
  type ApprovalResolution,
  permissionOptions,
} from "@/registry/ai/ui/approval-card/approval-card";
import { collapse, revealHidden } from "@/registry/ai/ui/approval-card/reveal";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Textarea } from "@/registry/base/ui/textarea";
import { cn } from "@/registry/core/lib/utils";

type CardBase = Omit<ApprovalCardProps, "options" | "onResolve" | "children" | "title">;

const previewBox = "max-h-48 overflow-auto rounded-(--field-radius) border border-line bg-surface-sunken px-3 py-2";

// ── Permission ────────────────────────────────────────────────────────────────

export interface PermissionApprovalLabels {
  eyebrow: string;
  title: string;
  tool: (tool: string) => string;
  noTarget: string;
  arguments: string;
  viewAll: string;
  collapse: string;
  always: string;
  alwaysCancel: string;
  alwaysRule: (pattern: string) => string;
}

const permissionLabels: PermissionApprovalLabels = {
  eyebrow: "Permission",
  title: "Run a tool",
  tool: (tool) => `Tool: ${tool}`,
  noTarget: "No target given.",
  arguments: "Arguments",
  viewAll: "View all",
  collapse: "Collapse",
  always: "Always allow…",
  alwaysCancel: "Not always",
  alwaysRule: (pattern) => `Rule added: ${pattern}`,
};

export interface PermissionApprovalProps extends CardBase {
  /** The tool name ("Bash", "Edit"…). */
  tool: string;
  /** What the tool acts on: the command, the path, the URL. */
  target?: string;
  /** The call's arguments, shown as JSON. */
  input?: unknown;
  /** Where the request comes from (a session, an agent). */
  source?: React.ReactNode;
  /** Small facts under the target ("−3 +12 lines"). */
  notes?: readonly string[];
  /** A reason the whole target must be read first; the allow options wait for "View all". */
  review?: string;
  /** The rule "Always allow" would add; the option shows once the person opens it. */
  proposedRule?: string;
  options?: readonly ApprovalOption[];
  onResolve: (resolution: ApprovalResolution) => void;
  /** The card title; defaults to `labels.title`. */
  heading?: React.ReactNode;
  permissionLabels?: Partial<PermissionApprovalLabels>;
}

function PermissionApproval({
  tool,
  target,
  input,
  source,
  notes,
  review,
  proposedRule,
  options = permissionOptions,
  onResolve,
  heading,
  permissionLabels: labelsProp,
  ...props
}: PermissionApprovalProps) {
  const l = { ...permissionLabels, ...labelsProp };
  const [expanded, setExpanded] = useState(false);
  const [alwaysOpen, setAlwaysOpen] = useState(false);
  const gated = review !== undefined && !expanded;
  const shownOptions = options.filter((option) => {
    if (gated && (option.id === "allow" || option.id === "allow-always")) return false;
    if (option.id === "allow-always" && proposedRule !== undefined) return alwaysOpen;
    return true;
  });
  const full = revealHidden(target ?? "");
  const shown = gated ? collapse(full) : { text: full, cut: false };
  const canToggleAlways = !gated && proposedRule !== undefined && options.some((o) => o.id === "allow-always");

  return (
    <ApprovalCard data-variant="permission" options={shownOptions} onResolve={onResolve} {...props}>
      <ApprovalCardHeader>
        <ApprovalCardEyebrow>{l.eyebrow}</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>{heading ?? l.title}</ApprovalCardTitle>
      <ApprovalCardContent>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {source ? <span className="min-w-0 truncate">{source}</span> : null}
          <Badge variant="secondary">{l.tool(tool)}</Badge>
        </div>
        <div className={previewBox}>
          {full === "" ? (
            <span className="text-subtle-foreground text-xs italic">{l.noTarget}</span>
          ) : (
            <pre
              data-slot="approval-card-target"
              className="whitespace-pre-wrap break-all font-mono text-foreground text-xs"
            >
              {shown.cut ? `${shown.text}…` : shown.text}
            </pre>
          )}
        </div>
        {input !== undefined ? (
          <details className="group text-xs">
            <summary className="cursor-pointer select-none text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
              {l.arguments}
            </summary>
            <pre className={cn(previewBox, "mt-1.5 whitespace-pre-wrap break-all font-mono text-foreground")}>
              {JSON.stringify(input, null, 2)}
            </pre>
          </details>
        ) : null}
        {notes && notes.length > 0 ? (
          <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
            {notes.map((note) => (
              <li key={note} className="max-w-full">
                <Badge variant="outline" className="h-auto max-w-full whitespace-normal py-0.5 text-left">
                  {note}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
        {review !== undefined ? (
          <div className="flex flex-wrap items-center gap-2 font-medium text-warning-ink text-xs">
            <span>{review}</span>
            <Button size="xs" variant="outline" type="button" onClick={() => setExpanded((v) => !v)}>
              {expanded ? l.collapse : l.viewAll}
            </Button>
          </div>
        ) : null}
        {canToggleAlways ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Button
              size="xs"
              variant={alwaysOpen ? "secondary" : "ghost"}
              type="button"
              aria-pressed={alwaysOpen}
              onClick={() => setAlwaysOpen((v) => !v)}
            >
              {alwaysOpen ? l.alwaysCancel : l.always}
            </Button>
            {alwaysOpen ? <code className="font-mono text-foreground">{l.alwaysRule(proposedRule)}</code> : null}
          </div>
        ) : null}
      </ApprovalCardContent>
      <ApprovalCardActions />
      <ApprovalCardHint />
    </ApprovalCard>
  );
}

// ── Plan ──────────────────────────────────────────────────────────────────────

export interface PlanApprovalLabels {
  eyebrow: string;
  title: string;
  unreadable: string;
  feedback: string;
  feedbackPlaceholder: string;
}

const planLabels: PlanApprovalLabels = {
  eyebrow: "Plan",
  title: "Approve this plan?",
  unreadable: "The plan could not be read, so it cannot be approved.",
  feedback: "Feedback for the agent",
  feedbackPlaceholder: "What to change (sent with Keep planning)",
};

export const planOptions: ApprovalOption[] = [
  { id: "keep-planning", label: "Keep planning", tone: "neutral", shortcut: "k" },
  { id: "approve", label: "Approve", tone: "primary", shortcut: "y" },
];

export interface PlanApprovalProps extends CardBase {
  plan?: React.ReactNode;
  /** False: the plan could not be read; Approve is hidden. */
  readable?: boolean;
  source?: React.ReactNode;
  options?: readonly ApprovalOption[];
  onResolve: (resolution: ApprovalResolution & { feedback?: string }) => void;
  heading?: React.ReactNode;
  planLabels?: Partial<PlanApprovalLabels>;
}

function PlanApproval({
  plan,
  readable = true,
  source,
  options = planOptions,
  onResolve,
  heading,
  planLabels: labelsProp,
  ...props
}: PlanApprovalProps) {
  const l = { ...planLabels, ...labelsProp };
  const [feedback, setFeedback] = useState("");
  const shownOptions = options.filter((option) => option.id !== "approve" || readable);
  const hasKeepPlanning = options.some((option) => option.id === "keep-planning");
  return (
    <ApprovalCard
      data-variant="plan"
      options={shownOptions}
      onResolve={(resolution) => {
        const text = feedback.trim();
        onResolve(resolution.optionId === "keep-planning" && text ? { ...resolution, feedback: text } : resolution);
      }}
      {...props}
    >
      <ApprovalCardHeader>
        <ApprovalCardEyebrow>{l.eyebrow}</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>{heading ?? l.title}</ApprovalCardTitle>
      <ApprovalCardContent>
        {source ? <div className="text-xs">{source}</div> : null}
        {readable && plan !== undefined ? (
          <div
            data-slot="approval-card-plan"
            className={cn(previewBox, "max-h-80 text-foreground", typeof plan === "string" && "whitespace-pre-wrap")}
          >
            {plan}
          </div>
        ) : (
          <div className="text-warning-ink">{l.unreadable}</div>
        )}
      </ApprovalCardContent>
      {hasKeepPlanning ? (
        <Textarea
          aria-label={l.feedback}
          placeholder={l.feedbackPlaceholder}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          rows={2}
          className="min-h-14 text-sm"
        />
      ) : null}
      <ApprovalCardActions />
      <ApprovalCardHint />
    </ApprovalCard>
  );
}

// ── Question ──────────────────────────────────────────────────────────────────

export interface ApprovalQuestion {
  question: string;
  /** A short tag shown above the question. */
  header?: string;
  options: readonly { label: string; description?: string }[];
  multiSelect?: boolean;
}

interface QuestionChoice {
  labels: string[];
  otherActive: boolean;
  otherText: string;
}

const EMPTY_CHOICE: QuestionChoice = { labels: [], otherActive: false, otherText: "" };

function answerFor(choice: QuestionChoice): string | undefined {
  const parts = [...choice.labels];
  const other = choice.otherText.trim();
  if (choice.otherActive && other !== "") parts.push(other);
  return parts.length === 0 ? undefined : parts.join(", ");
}

/** `{ [question]: answer }`, or undefined while a question has no answer. */
function buildAnswers(
  questions: readonly ApprovalQuestion[],
  choices: readonly QuestionChoice[],
): Record<string, string> | undefined {
  const answers: Record<string, string> = {};
  for (const [index, question] of questions.entries()) {
    const answer = answerFor(choices[index] ?? EMPTY_CHOICE);
    if (answer === undefined) return undefined;
    answers[question.question] = answer;
  }
  return answers;
}

export interface QuestionApprovalLabels {
  eyebrow: string;
  title: string;
  single: string;
  multiple: string;
  other: string;
  otherLabel: string;
  previous: string;
  next: string;
  page: (index: number, count: number) => string;
  unanswered: string;
}

const questionLabels: QuestionApprovalLabels = {
  eyebrow: "Question",
  title: "The agent asks",
  single: "One choice",
  multiple: "Several choices",
  other: "Other…",
  otherLabel: "Your answer",
  previous: "Previous",
  next: "Next",
  page: (index, count) => `${index} / ${count}`,
  unanswered: "Answer every question to send.",
};

export const questionOptions: ApprovalOption[] = [
  { id: "dismiss", label: "Dismiss", tone: "danger", shortcut: "n" },
  { id: "answer", label: "Send answer", tone: "primary", shortcut: "y" },
];

export interface QuestionApprovalProps extends CardBase {
  questions: readonly ApprovalQuestion[];
  /** Offer a free-text "Other…" choice. */
  allowOther?: boolean;
  source?: React.ReactNode;
  options?: readonly ApprovalOption[];
  onResolve: (resolution: ApprovalResolution & { answers?: Record<string, string> }) => void;
  heading?: React.ReactNode;
  questionLabels?: Partial<QuestionApprovalLabels>;
}

const tileClass =
  "grid cursor-pointer gap-0.5 rounded-(--field-radius) border px-3 py-2 text-left text-sm transition-colors duration-fast has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50";
const tileOff = "border-line bg-field text-foreground hover:bg-accent";
const tileOn = "border-primary bg-selected text-selected-foreground";

function QuestionApproval({
  questions,
  allowOther = true,
  source,
  options = questionOptions,
  onResolve,
  heading,
  questionLabels: labelsProp,
  ...props
}: QuestionApprovalProps) {
  const l = { ...questionLabels, ...labelsProp };
  const groupId = useId();
  const [page, setPage] = useState(0);
  const [choices, setChoices] = useState<QuestionChoice[]>(() => questions.map(() => EMPTY_CHOICE));
  const index = Math.min(page, questions.length - 1);
  const question = questions[index];
  const choice = choices[index] ?? EMPTY_CHOICE;
  const answers = buildAnswers(questions, choices);

  const update = (next: QuestionChoice) =>
    setChoices((current) => questions.map((_, i) => (i === index ? next : (current[i] ?? EMPTY_CHOICE))));
  const pickLabel = (label: string) => {
    if (question?.multiSelect) {
      const has = choice.labels.includes(label);
      update({ ...choice, labels: has ? choice.labels.filter((x) => x !== label) : [...choice.labels, label] });
    } else {
      update({ labels: [label], otherActive: false, otherText: choice.otherText });
    }
  };
  const pickOther = () => {
    if (question?.multiSelect) update({ ...choice, otherActive: !choice.otherActive });
    else update({ labels: [], otherActive: true, otherText: choice.otherText });
  };

  const shownOptions = options.filter((option) => option.id !== "answer" || answers !== undefined);
  const inputType = question?.multiSelect ? "checkbox" : "radio";
  const name = `${groupId}:${index}`;

  return (
    <ApprovalCard
      data-variant="question"
      options={shownOptions}
      onResolve={(resolution) =>
        onResolve(resolution.optionId === "answer" && answers ? { ...resolution, answers } : resolution)
      }
      {...props}
    >
      <ApprovalCardHeader>
        <ApprovalCardEyebrow>{l.eyebrow}</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>{heading ?? l.title}</ApprovalCardTitle>
      {question ? (
        <ApprovalCardContent className="gap-3">
          {source ? <div className="text-xs">{source}</div> : null}
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              {question.header ? <Badge variant="secondary">{question.header}</Badge> : null}
              <span className="text-subtle-foreground text-xs">{question.multiSelect ? l.multiple : l.single}</span>
            </div>
            <p className="m-0 text-foreground">{question.question}</p>
          </div>
          <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
            <legend className="sr-only">{question.question}</legend>
            {question.options.map((option) => {
              const on = choice.labels.includes(option.label);
              return (
                <label
                  key={option.label}
                  data-slot="approval-card-choice"
                  data-state={on ? "checked" : "unchecked"}
                  className={cn(tileClass, on ? tileOn : tileOff)}
                >
                  <input
                    type={inputType}
                    name={name}
                    checked={on}
                    onChange={() => pickLabel(option.label)}
                    className="sr-only"
                  />
                  <span className="font-medium">{option.label}</span>
                  {option.description ? (
                    <span className="text-muted-foreground text-xs">{option.description}</span>
                  ) : null}
                </label>
              );
            })}
            {allowOther ? (
              <label
                data-slot="approval-card-choice"
                data-state={choice.otherActive ? "checked" : "unchecked"}
                className={cn(tileClass, choice.otherActive ? tileOn : tileOff)}
              >
                <input
                  type={inputType}
                  name={name}
                  checked={choice.otherActive}
                  onChange={pickOther}
                  className="sr-only"
                />
                <span className="font-medium">{l.other}</span>
              </label>
            ) : null}
            {allowOther && choice.otherActive ? (
              <input
                type="text"
                aria-label={l.otherLabel}
                placeholder={l.otherLabel}
                value={choice.otherText}
                onChange={(event) => update({ ...choice, otherText: event.target.value })}
                className="h-8 rounded-(--field-radius) border border-input bg-field px-2 text-foreground text-sm shadow-(--field-shadow) outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            ) : null}
          </fieldset>
          {questions.length > 1 ? (
            <div className="flex items-center gap-2 text-xs">
              <Button
                size="xs"
                variant="outline"
                type="button"
                disabled={index === 0}
                onClick={() => setPage(index - 1)}
              >
                {l.previous}
              </Button>
              <span>{l.page(index + 1, questions.length)}</span>
              <Button
                size="xs"
                variant="outline"
                type="button"
                disabled={index === questions.length - 1}
                onClick={() => setPage(index + 1)}
              >
                {l.next}
              </Button>
            </div>
          ) : null}
          {answers === undefined ? <div className="text-subtle-foreground text-xs">{l.unanswered}</div> : null}
        </ApprovalCardContent>
      ) : null}
      <ApprovalCardActions />
      <ApprovalCardHint />
    </ApprovalCard>
  );
}

export { PermissionApproval, PlanApproval, QuestionApproval };
