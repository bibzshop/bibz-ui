import { useState } from "react";

import {
  ApprovalCard,
  ApprovalCardActions,
  ApprovalCardArmIndicator,
  ApprovalCardContent,
  ApprovalCardEyebrow,
  ApprovalCardHeader,
  ApprovalCardHint,
  ApprovalCardTitle,
} from "@/registry/ai/ui/approval-card/approval-card";
import { ApprovalStack } from "@/registry/ai/ui/approval-card/approval-stack";
import { PermissionApproval, PlanApproval, QuestionApproval } from "@/registry/ai/ui/approval-card/approval-variants";
import { Button } from "@/registry/base/ui/button";

function Answered({ answer, onReset }: { answer: string; onReset: () => void }) {
  return (
    <div className="flex items-center gap-3 text-muted-foreground text-sm">
      <span data-testid="approval-answer">Answered: {answer}</span>
      <Button size="xs" variant="outline" onClick={onReset}>
        Ask again
      </Button>
    </div>
  );
}

const questions = [
  {
    header: "Database",
    question: "Which database should the new service use?",
    options: [
      { label: "PostgreSQL", description: "Same as the main app; one more schema." },
      { label: "SQLite", description: "A file next to the service; simplest to run." },
      { label: "Redis", description: "Fast, but the data must fit in memory." },
    ],
  },
  {
    header: "Tests",
    question: "Which test layers should I add?",
    multiSelect: true,
    options: [
      { label: "Unit", description: "The query builders and the mappers." },
      { label: "Integration", description: "Against a throwaway database." },
      { label: "End to end" },
    ],
  },
  {
    header: "Rollout",
    question: "How should it reach production?",
    options: [
      { label: "Behind a flag", description: "Off by default, on for the team first." },
      { label: "All at once", description: "One deploy, watched for an hour." },
    ],
  },
];

export default function ApprovalCardDemo() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  return (
    <div className="grid w-full max-w-md gap-3">
      <QuestionApproval
        key={round}
        source="Session “Billing service” · Claude Code"
        questions={questions}
        onResolve={(r) =>
          setAnswer(r.answers ? Object.values(r.answers).join(" · ") : `${r.optionId} (${r.via}, ${r.armedMs} ms)`)
        }
      />
      {answer ? (
        <Answered
          answer={answer}
          onReset={() => {
            setAnswer(null);
            setRound((n) => n + 1);
          }}
        />
      ) : null}
    </div>
  );
}

function PermissionDemo() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  return (
    <div className="grid w-full max-w-md gap-3">
      <PermissionApproval
        key={round}
        tool="Bash"
        heading="Run a command"
        source="Session “Fix flaky tests” · Claude Code"
        target="pnpm vitest run --reporter=dot tests/agent.test.ts"
        input={{ command: "pnpm vitest run --reporter=dot tests/agent.test.ts", timeout: 120000 }}
        proposedRule="Bash(pnpm vitest:*)"
        onResolve={(r) => setAnswer(`${r.optionId} (${r.via}, ${r.armedMs} ms)`)}
      />
      {answer ? (
        <Answered
          answer={answer}
          onReset={() => {
            setAnswer(null);
            setRound((n) => n + 1);
          }}
        />
      ) : null}
    </div>
  );
}

const pending = [
  { id: "a", tool: "Edit", target: "src/lib/date.ts", notes: ["−4 +11 lines"] },
  { id: "b", tool: "WebFetch", target: "https://docs.example.com/api/rate-limits" },
  { id: "c", tool: "Bash", target: "rm -rf node_modules && pnpm install" },
];

function StackDemo() {
  const [items, setItems] = useState(pending);
  return (
    <div className="grid w-full max-w-md gap-3">
      <ApprovalStack
        items={items}
        getKey={(item) => item.id}
        renderItem={(item) => (
          <PermissionApproval
            tool={item.tool}
            target={item.target}
            notes={item.notes}
            onResolve={() => setItems((list) => list.filter((x) => x.id !== item.id))}
          />
        )}
      />
      {items.length === 0 ? (
        <Button size="sm" variant="outline" className="w-fit" onClick={() => setItems(pending)}>
          Reset
        </Button>
      ) : null}
    </div>
  );
}

export const variants = {
  Permission: PermissionDemo,
  "Plan approval": () => (
    <PlanApproval
      className="w-full max-w-md"
      source="Session “Billing export” · Codex"
      plan={
        "1. Add an `exportInvoices(range)` query to the billing service.\n2. Stream rows as CSV from `/api/invoices/export`.\n3. Add a “Download CSV” button to the invoices table.\n4. Cover the query and the route with tests."
      }
      onResolve={() => {}}
    />
  ),
  "One question": () => (
    <QuestionApproval
      className="w-full max-w-md"
      questions={[questions[0] as (typeof questions)[number]]}
      onResolve={() => {}}
    />
  ),
  "Bottom sheet on a phone": () => (
    <QuestionApproval className="w-full max-w-md" presentation="sheet" questions={questions} onResolve={() => {}} />
  ),
  "Must read first": () => (
    <PermissionApproval
      className="w-full max-w-md"
      tool="Bash"
      heading="Run a command"
      target={
        "git fetch origin\ngit reset --hard origin/main\ngit clean -fdx\nrm -rf .cache dist\npnpm install --frozen-lockfile\npnpm build"
      }
      review="Several commands, and some cannot be undone."
      onResolve={() => {}}
    />
  ),
  Stack: StackDemo,
  "Pointer only": () => (
    <PermissionApproval
      className="w-full max-w-md"
      tool="Write"
      heading="Overwrite a file"
      target="infra/production.tfvars"
      pointerOnly
      armDelayMs={1500}
      onResolve={() => {}}
    />
  ),
  Composed: () => (
    <ApprovalCard
      className="w-full max-w-md"
      options={[
        { id: "cancel", label: "Not now", tone: "neutral", shortcut: "n" },
        { id: "start", label: "Start the run", tone: "primary", shortcut: "y" },
      ]}
      onResolve={() => {}}
    >
      <ApprovalCardHeader>
        <ApprovalCardEyebrow>Paid run</ApprovalCardEyebrow>
        <ApprovalCardArmIndicator />
      </ApprovalCardHeader>
      <ApprovalCardTitle>Start 4 agents on the large model?</ApprovalCardTitle>
      <ApprovalCardContent>Estimated cost: $3.20 to $5.10. The run stops at $8.</ApprovalCardContent>
      <ApprovalCardActions />
      <ApprovalCardHint />
    </ApprovalCard>
  ),
};

export const props = [
  {
    name: "options",
    type: "ApprovalOption[]",
    description: "{ id, label, tone?: primary | neutral | danger, shortcut? }",
  },
  {
    name: "onResolve",
    type: "(r: { optionId; via; armedMs; at }) => void",
    description: "Called once, on a real press after arming.",
  },
  { name: "armDelayMs", type: "number", default: "800", description: "Time before the buttons accept an answer." },
  { name: "pointerOnly", type: "boolean", default: "false", description: "Ignore the keyboard (strict mode)." },
  {
    name: "shortcutScope",
    type: '"card" | "document" | "none"',
    default: '"card"',
    description: "Where option shortcut keys listen.",
  },
  { name: "disabled", type: "boolean", default: "false", description: "Never arms." },
  {
    name: "accent",
    type: '"warning" | "info" | "primary" | "success" | "destructive" | "chart-1" | "chart-2"',
    default: '"warning"',
    description: "The tint of the eyebrow, the arm bar and the top wash.",
  },
  {
    name: "presentation",
    type: '"inline" | "sheet"',
    default: '"inline"',
    description: "sheet: docks at the bottom, full width, on a phone-sized screen.",
  },
  { name: "effect", type: "ComponentEffect", description: "Surface material; inherits the page's effect." },
  {
    name: "PermissionApproval",
    type: "{ tool, target?, input?, source?, notes?, review?, proposedRule? }",
    description: "Ready-made tool permission.",
  },
  { name: "PlanApproval", type: "{ plan, readable?, source? }", description: "onResolve gets `feedback`." },
  {
    name: "QuestionApproval",
    type: "{ questions, allowOther?, autoAdvance? }",
    description: "Steps with tabs, keys 1–9, inline Other…, a review step; onResolve gets `answers`.",
  },
  {
    name: "ApprovalStack",
    type: "{ items, getKey, renderItem, layout?: paged | list }",
    description: "Several pending decisions.",
  },
];
