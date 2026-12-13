"use client";

/**
 * Ready-made approval cards, composed from the ApprovalCard parts. Copied from Maestro
 * (`apps/web/src/features/decisions/{permission,plan,question}-card.tsx`), detached from its
 * contract, i18n and third-party content renderer: texts come in as props, `labels` holds the UI words.
 * One family: an accent per kind (permission amber, plan blue, question in the first data colour),
 * an icon chip in the eyebrow, the same compact rhythm and footer.
 *
 * - PermissionApproval: a tool call to allow — `tool`, `target` (command, path, URL; hidden characters
 *   shown as ⟨U+XXXX⟩), `input` (arguments, shown as JSON), `notes`, `review` (a reason to read it all:
 *   the allow buttons wait for "View all"), `proposedRule` ("Always allow" shows the rule first).
 * - PlanApproval: `plan` (text or nodes), `readable` (false hides Approve), feedback sent with
 *   "Keep planning" as `feedback`.
 * - QuestionApproval: `questions` ({ question, header?, options: { label, description? }[],
 *   multiSelect? }), one step each with tabs named by `header`, rows picked with a click or the keys
 *   1–9, an inline "Other…" field, Back / Next, then a review step before the guarded "Send answer";
 *   sends `answers` ({ [question]: answer }). `autoAdvance` moves on after a single choice.
 * Every card takes the ApprovalCard props (`effect`, `presentation="sheet"`, `armDelayMs`…).
 */
import { motion } from "motion/react";
import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";

import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardArmIndicator,
  ApprovalCardContent,
  ApprovalCardEyebrow,
  ApprovalCardHeader,
  ApprovalCardHint,
  ApprovalCardOption,
  type ApprovalCardProps,
  ApprovalCardTitle,
  type ApprovalOption,
  type ApprovalResolution,
  permissionOptions,
} from "@/registry/ai/ui/approval-card/approval-card";
import { isEditableTarget } from "@/registry/ai/ui/approval-card/gesture";
import { collapse, revealHidden } from "@/registry/ai/ui/approval-card/reveal";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { Textarea } from "@/registry/base/ui/textarea";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListChecksIcon,
  MessageCircleQuestionIcon,
  PencilLineIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

type CardBase = Omit<ApprovalCardProps, "options" | "onResolve" | "children" | "title">;

const previewBox =
  "max-h-40 overflow-auto overscroll-contain rounded-(--field-radius) border border-line-subtle bg-surface-sunken surface-sunken px-3 py-2 [scrollbar-width:thin]";

/** Footer buttons: 44px on a touch screen. */
const footerButton = "pointer-coarse:h-11";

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
  tool: (tool) => tool,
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
  accent = "warning",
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
    <ApprovalCard data-variant="permission" accent={accent} options={shownOptions} onResolve={onResolve} {...props}>
      <ApprovalCardHeader>
        <ApprovalCardEyebrow icon={<ShieldAlertIcon />}>{l.eyebrow}</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>{heading ?? l.title}</ApprovalCardTitle>
      <ApprovalCardContent>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span
            data-slot="approval-card-tool"
            className="inline-flex h-5 shrink-0 items-center rounded-full bg-chart-2/12 px-2 font-medium font-mono text-[0.6875rem] text-[color-mix(in_oklab,var(--color-chart-2)_70%,var(--color-foreground))]"
          >
            {l.tool(tool)}
          </span>
          {source ? <span className="min-w-0 truncate">{source}</span> : null}
        </div>
        <div className={previewBox}>
          {full === "" ? (
            <span className="text-subtle-foreground text-xs italic">{l.noTarget}</span>
          ) : (
            <pre
              data-slot="approval-card-target"
              className="m-0 whitespace-pre-wrap break-all font-mono text-foreground text-xs leading-relaxed"
            >
              {shown.cut ? `${shown.text}…` : shown.text}
            </pre>
          )}
        </div>
        {input !== undefined ? (
          <details className="group/args text-xs">
            <summary className="inline-flex cursor-pointer select-none list-none items-center gap-1 text-muted-foreground outline-none hover:text-foreground focus-visible:underline pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
              <ChevronRightIcon className="size-3 transition-transform duration-fast group-open/args:rotate-90" />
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
              <li
                key={note}
                className="max-w-full rounded-full border border-line px-2 py-0.5 text-foreground text-xs tabular-nums"
              >
                {note}
              </li>
            ))}
          </ul>
        ) : null}
        {review !== undefined ? (
          <div className="flex flex-wrap items-center gap-2 rounded-(--field-radius) bg-warning/10 px-2.5 py-1.5 font-medium text-warning-ink text-xs">
            <TriangleAlertIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1">{review}</span>
            <Button
              size="xs"
              variant="outline"
              type="button"
              className="pointer-coarse:h-9"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? l.collapse : l.viewAll}
            </Button>
          </div>
        ) : null}
        {canToggleAlways ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
            <Button
              size="xs"
              variant={alwaysOpen ? "secondary" : "ghost"}
              type="button"
              aria-pressed={alwaysOpen}
              className="-ml-2 pointer-coarse:h-9"
              onClick={() => setAlwaysOpen((v) => !v)}
            >
              {alwaysOpen ? l.alwaysCancel : l.always}
            </Button>
            {alwaysOpen ? (
              <code className="min-w-0 break-all font-mono text-foreground">{l.alwaysRule(proposedRule)}</code>
            ) : null}
          </div>
        ) : null}
      </ApprovalCardContent>
      <ApprovalCardActions />
      {props.pointerOnly ? <ApprovalCardHint /> : null}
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
  accent = "info",
  ...props
}: PlanApprovalProps) {
  const l = { ...planLabels, ...labelsProp };
  const [feedback, setFeedback] = useState("");
  const shownOptions = options.filter((option) => option.id !== "approve" || readable);
  const hasKeepPlanning = options.some((option) => option.id === "keep-planning");
  return (
    <ApprovalCard
      data-variant="plan"
      accent={accent}
      options={shownOptions}
      onResolve={(resolution) => {
        const text = feedback.trim();
        onResolve(resolution.optionId === "keep-planning" && text ? { ...resolution, feedback: text } : resolution);
      }}
      {...props}
    >
      <ApprovalCardHeader>
        <ApprovalCardEyebrow icon={<ListChecksIcon />}>{l.eyebrow}</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>{heading ?? l.title}</ApprovalCardTitle>
      <ApprovalCardContent>
        {source ? <div className="min-w-0 truncate text-xs">{source}</div> : null}
        {readable && plan !== undefined ? (
          <div
            data-slot="approval-card-plan"
            className={cn(
              previewBox,
              "max-h-64 border-l-2 border-l-(--approval-accent) text-foreground leading-relaxed",
              typeof plan === "string" && "whitespace-pre-wrap break-words",
            )}
          >
            {plan}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-warning-ink">
            <TriangleAlertIcon className="size-3.5 shrink-0" />
            {l.unreadable}
          </div>
        )}
      </ApprovalCardContent>
      {hasKeepPlanning ? (
        <Textarea
          aria-label={l.feedback}
          placeholder={l.feedbackPlaceholder}
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          rows={1}
          className="min-h-9 resize-none text-sm"
        />
      ) : null}
      <ApprovalCardActions />
      {props.pointerOnly ? <ApprovalCardHint /> : null}
    </ApprovalCard>
  );
}

// ── Question ──────────────────────────────────────────────────────────────────

export interface ApprovalQuestion {
  question: string;
  /** A short tag naming the question; it labels the question's tab. */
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
  /** Names the list of question tabs. */
  title: string;
  single: string;
  multiple: string;
  /** How to pick with the keyboard; `count` is the number of rows. */
  keys: (count: number) => string;
  other: string;
  otherLabel: string;
  previous: string;
  next: string;
  page: (index: number, count: number) => string;
  review: string;
  reviewTitle: string;
  notAnswered: string;
  unanswered: string;
}

const questionLabels: QuestionApprovalLabels = {
  eyebrow: "Question",
  title: "Questions",
  single: "One choice",
  multiple: "Several choices",
  keys: (count) => (count > 1 ? `keys 1–${count}` : "key 1"),
  other: "Other…",
  otherLabel: "Your answer",
  previous: "Back",
  next: "Next",
  page: (index, count) => `${index}/${count}`,
  review: "Review",
  reviewTitle: "Check your answers",
  notAnswered: "Not answered",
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
  /** Move to the next step once a single-choice question is answered with a click or a number key. */
  autoAdvance?: boolean;
  source?: React.ReactNode;
  options?: readonly ApprovalOption[];
  onResolve: (resolution: ApprovalResolution & { answers?: Record<string, string> }) => void;
  /** A line above the question (who asks, why). */
  heading?: React.ReactNode;
  questionLabels?: Partial<QuestionApprovalLabels>;
}

const choiceRow =
  "group/choice relative flex min-h-10 min-w-0 cursor-pointer items-start gap-2.5 rounded-(--field-radius) border px-2.5 py-2 text-left transition-[background-color,border-color] duration-fast pointer-coarse:min-h-11 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50";
const choiceOff = "border-line-subtle hover:border-line hover:bg-accent/50";
const choiceOn =
  "border-[color-mix(in_oklab,var(--approval-accent)_50%,var(--color-line))] bg-[color-mix(in_oklab,var(--approval-accent)_8%,transparent)]";

/** The radio dot or the check box drawn for a row. */
function ChoiceMark({ multiple, on }: { multiple: boolean; on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mt-0.5 grid size-4 shrink-0 place-items-center border transition-colors duration-fast",
        multiple ? "rounded-[0.3rem]" : "rounded-full",
        on
          ? "border-(--approval-accent) bg-[color-mix(in_oklab,var(--approval-accent)_16%,transparent)] text-(--approval-ink)"
          : "border-line-strong bg-field",
      )}
    >
      {on ? (
        multiple ? (
          <CheckIcon className="size-3" strokeWidth={3} />
        ) : (
          <span className="size-2 rounded-full bg-(--approval-accent)" />
        )
      ) : null}
    </span>
  );
}

function RowKey({ children }: { children: React.ReactNode }) {
  return <Kbd className="mt-px ml-auto h-4.5 min-w-4.5 shrink-0 tabular-nums pointer-coarse:hidden">{children}</Kbd>;
}

function QuestionApproval({
  questions,
  allowOther = true,
  autoAdvance = true,
  source,
  options = questionOptions,
  onResolve,
  heading,
  questionLabels: labelsProp,
  accent = "chart-1",
  onKeyDown,
  ...props
}: QuestionApprovalProps) {
  const l = { ...questionLabels, ...labelsProp };
  const groupId = useId();
  const m = useMotionPreset();
  const count = questions.length;
  const hasReview = count > 1;
  const lastStep = hasReview ? count : Math.max(count - 1, 0);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [choices, setChoices] = useState<QuestionChoice[]>(() => questions.map(() => EMPTY_CHOICE));
  const otherRef = useRef<HTMLInputElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const pointerPickAt = useRef(0);
  const moved = useRef(false);
  const advanceTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const current = Math.min(step, lastStep);

  // A new step keeps the keyboard in the card: the focus lands on its checked row, or its first one,
  // when it was in the card (or lost with the step that left), so 1–9 and Enter keep working.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per step change, by design.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const node = stepRef.current;
    const card = node?.closest('[data-slot="approval-card"]');
    const active = document.activeElement;
    if (!node || !card || (active && active !== document.body && !card.contains(active))) return;
    const target =
      node.querySelector<HTMLElement>('input[type="radio"]:checked, input[type="checkbox"]:checked') ??
      node.querySelector<HTMLElement>("input, button");
    target?.focus({ preventScroll: true });
  }, [current]);

  // The active tab stays in view when the tabs overflow (a phone, many questions).
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per step change, by design.
  useEffect(() => {
    const strip = tabsRef.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!strip || !tab || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({
      left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2,
      behavior: m.reduced ? "auto" : "smooth",
    });
  }, [current, m.reduced]);

  const onReview = hasReview && current === count;
  const index = Math.min(current, count - 1);
  const question = onReview ? undefined : questions[index];
  const choice = choices[index] ?? EMPTY_CHOICE;
  const answers = buildAnswers(questions, choices);
  const isAnswered = (i: number) => answerFor(choices[i] ?? EMPTY_CHOICE) !== undefined;
  const multiple = question?.multiSelect === true;

  const goTo = (next: number) => {
    window.clearTimeout(advanceTimer.current);
    const target = Math.max(0, Math.min(next, lastStep));
    moved.current = true;
    setDirection(target >= current ? 1 : -1);
    setStep(target);
  };

  const update = (next: QuestionChoice) =>
    setChoices((all) => questions.map((_, i) => (i === index ? next : (all[i] ?? EMPTY_CHOICE))));

  const pickLabel = (label: string, advance: boolean) => {
    if (multiple) {
      const has = choice.labels.includes(label);
      update({ ...choice, labels: has ? choice.labels.filter((x) => x !== label) : [...choice.labels, label] });
      return;
    }
    update({ labels: [label], otherActive: false, otherText: choice.otherText });
    if (advance && autoAdvance && current < lastStep) {
      window.clearTimeout(advanceTimer.current);
      const from = current;
      advanceTimer.current = window.setTimeout(() => {
        moved.current = true;
        setDirection(1);
        setStep(from + 1);
      }, 220);
    }
  };
  const pickOther = () => {
    if (multiple) update({ ...choice, otherActive: !choice.otherActive });
    else update({ labels: [], otherActive: true, otherText: choice.otherText });
  };

  const answerOption = options.find((option) => option.id === "answer");
  const restOptions = options.filter((option) => option.id !== "answer");
  const canSend = current === lastStep && answers !== undefined;
  const shownOptions = canSend ? options : restOptions;
  const name = `${groupId}:${index}`;
  const rowCount = (question?.options.length ?? 0) + (allowOther ? 1 : 0);

  const onCardKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isEditableTarget(event.target)) {
      if (event.key === "Enter" && event.target === otherRef.current && isAnswered(index) && current < lastStep) {
        event.preventDefault();
        goTo(current + 1);
      }
      return;
    }
    if (!question) return;
    const digit = /^[1-9]$/.test(event.key) ? Number(event.key) : 0;
    if (digit > 0 && digit <= question.options.length) {
      event.preventDefault();
      const option = question.options[digit - 1];
      if (option) pickLabel(option.label, true);
    } else if (digit > 0 && allowOther && digit === question.options.length + 1) {
      event.preventDefault();
      if (!choice.otherActive) pickOther();
      otherRef.current?.focus();
    } else if (event.key === "Enter" && (event.target as HTMLElement).tagName === "INPUT" && isAnswered(index)) {
      if (current < lastStep) {
        event.preventDefault();
        goTo(current + 1);
      }
    }
  };

  const pageLabel = onReview ? l.review : l.page(index + 1, count);

  return (
    <ApprovalCard
      data-variant="question"
      accent={accent}
      options={shownOptions}
      onResolve={(resolution) =>
        onResolve(resolution.optionId === "answer" && answers ? { ...resolution, answers } : resolution)
      }
      onKeyDown={onCardKeyDown}
      {...props}
    >
      <ApprovalCardHeader>
        <ApprovalCardEyebrow icon={<MessageCircleQuestionIcon />}>{l.eyebrow}</ApprovalCardEyebrow>
        {count > 1 ? (
          <span data-slot="approval-card-progress" className="shrink-0 text-subtle-foreground tabular-nums">
            {pageLabel}
          </span>
        ) : null}
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>

      {count > 1 ? (
        <div
          ref={tabsRef}
          role="tablist"
          aria-label={l.title}
          data-slot="approval-card-steps"
          className="relative -mx-1 flex min-w-0 gap-1 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {[...questions, null].map((q, i) => {
            const selected = i === current;
            const done = q !== null && isAnswered(i);
            const label = q === null ? l.review : (q.header ?? `${i + 1}`);
            return (
              <button
                key={q === null ? "review" : `${i}:${q.question}`}
                type="button"
                role="tab"
                aria-selected={selected}
                data-state={selected ? "active" : done ? "done" : "todo"}
                onClick={() => goTo(i)}
                className={cn(
                  "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 font-medium text-xs outline-none transition-colors duration-fast focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-9 pointer-coarse:px-3",
                  selected
                    ? "border-[color-mix(in_oklab,var(--approval-accent)_55%,var(--color-line))] bg-[color-mix(in_oklab,var(--approval-accent)_12%,transparent)] text-(--approval-ink)"
                    : done
                      ? "border-line text-foreground hover:bg-accent/60"
                      : "border-dashed border-line text-muted-foreground hover:bg-accent/60",
                )}
              >
                {done ? <CheckIcon aria-hidden className="size-3 text-success" strokeWidth={3} /> : null}
                {q === null ? <ListChecksIcon aria-hidden className="size-3" /> : null}
                <span className="max-w-[9rem] truncate">{label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <motion.div
        key={current}
        ref={stepRef}
        data-slot="approval-card-step"
        className="grid min-w-0 gap-2.5"
        initial={m.reduced ? false : { opacity: 0, x: direction * 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={m.transition.enter}
      >
        {heading || source ? (
          <div className="flex min-w-0 flex-wrap gap-x-2 text-muted-foreground text-xs">
            {heading ? <span className="min-w-0">{heading}</span> : null}
            {source ? <span className="min-w-0 truncate">{source}</span> : null}
          </div>
        ) : null}
        <ApprovalCardTitle>{onReview ? l.reviewTitle : question?.question}</ApprovalCardTitle>

        {question ? (
          <ApprovalCardContent className="gap-2">
            <div className="-mt-1 flex items-center gap-1.5 text-subtle-foreground text-xs">
              <span>{multiple ? l.multiple : l.single}</span>
              <span aria-hidden className="pointer-coarse:hidden">
                ·
              </span>
              <span className="pointer-coarse:hidden">{l.keys(rowCount)}</span>
            </div>
            <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
              <legend className="sr-only">{question.question}</legend>
              {question.options.map((option, i) => {
                const on = choice.labels.includes(option.label);
                return (
                  <label
                    key={option.label}
                    data-slot="approval-card-choice"
                    data-state={on ? "checked" : "unchecked"}
                    className={cn(choiceRow, on ? choiceOn : choiceOff)}
                    onPointerDown={() => {
                      pointerPickAt.current = performance.now();
                    }}
                  >
                    <input
                      type={multiple ? "checkbox" : "radio"}
                      name={name}
                      checked={on}
                      onChange={() => pickLabel(option.label, performance.now() - pointerPickAt.current < 1000)}
                      className="sr-only"
                    />
                    <ChoiceMark multiple={multiple} on={on} />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="break-words font-medium text-foreground">{option.label}</span>
                      {option.description ? (
                        <span className="break-words text-muted-foreground text-xs leading-snug">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {i < 9 ? <RowKey>{i + 1}</RowKey> : null}
                  </label>
                );
              })}
              {allowOther ? (
                <label
                  data-slot="approval-card-choice"
                  data-state={choice.otherActive ? "checked" : "unchecked"}
                  data-other=""
                  className={cn(choiceRow, "items-center py-1.5", choice.otherActive ? choiceOn : choiceOff)}
                >
                  <input
                    type={multiple ? "checkbox" : "radio"}
                    name={name}
                    checked={choice.otherActive}
                    onChange={() => {
                      pickOther();
                      otherRef.current?.focus();
                    }}
                    className="sr-only"
                  />
                  <span className="-mt-0.5">
                    <ChoiceMark multiple={multiple} on={choice.otherActive} />
                  </span>
                  <input
                    ref={otherRef}
                    type="text"
                    aria-label={l.otherLabel}
                    placeholder={l.other}
                    value={choice.otherText}
                    onFocus={() => {
                      if (!choice.otherActive) pickOther();
                    }}
                    onChange={(event) =>
                      update({
                        labels: multiple ? choice.labels : [],
                        otherActive: true,
                        otherText: event.target.value,
                      })
                    }
                    className="h-7 min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
                  />
                  {question.options.length < 9 ? <RowKey>{question.options.length + 1}</RowKey> : null}
                </label>
              ) : null}
            </fieldset>
          </ApprovalCardContent>
        ) : (
          <ApprovalCardContent>
            <ol data-slot="approval-card-review" className="m-0 grid list-none gap-1 p-0">
              {questions.map((q, i) => {
                const answer = answerFor(choices[i] ?? EMPTY_CHOICE);
                return (
                  <li key={`${i}:${q.question}`}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      className="group/review flex w-full min-w-0 items-start gap-2.5 rounded-(--field-radius) px-2 py-1.5 text-left outline-none transition-colors duration-fast hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full",
                          answer ? "bg-success/15 text-success" : "bg-warning/15 text-warning-ink",
                        )}
                      >
                        {answer ? (
                          <CheckIcon className="size-2.5" strokeWidth={3.5} />
                        ) : (
                          <span className="size-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-muted-foreground text-xs">{q.header ?? q.question}</span>
                        <span className={cn("break-words", answer ? "text-foreground" : "text-warning-ink italic")}>
                          {answer ?? l.notAnswered}
                        </span>
                      </span>
                      <PencilLineIcon
                        aria-hidden
                        className="mt-1 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/review:opacity-100 group-focus-visible/review:opacity-100 pointer-coarse:opacity-100"
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
            {answers === undefined ? <div className="text-warning-ink text-xs">{l.unanswered}</div> : null}
          </ApprovalCardContent>
        )}
      </motion.div>

      <ApprovalCardActions className="@max-sm/approval:[&>button]:flex-1">
        {current > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={cn("mr-auto @max-sm/approval:flex-none", footerButton)}
            onClick={() => goTo(current - 1)}
          >
            <ChevronLeftIcon />
            {l.previous}
          </Button>
        ) : null}
        {restOptions.map((option) => (
          <ApprovalCardOption key={option.id} option={option} />
        ))}
        {current < lastStep ? (
          <Button
            type="button"
            size="sm"
            className={cn("px-4", footerButton)}
            disabled={!onReview && !isAnswered(index)}
            onClick={() => goTo(current + 1)}
          >
            {l.next}
            <ChevronRightIcon />
          </Button>
        ) : canSend && answerOption ? (
          <ApprovalCardOption option={answerOption} />
        ) : null}
      </ApprovalCardActions>
      {props.pointerOnly ? <ApprovalCardHint /> : null}
    </ApprovalCard>
  );
}

export { PermissionApproval, PlanApproval, QuestionApproval };
