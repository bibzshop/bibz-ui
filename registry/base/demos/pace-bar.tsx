import { PaceBar, PaceBarTrack, PaceBarVerdict } from "@/registry/base/ui/pace-bar";

const euros = (value: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

// 12 of 30 days gone: the notch sits at 40%.
const ELAPSED = 40;

const ENVELOPES = [
  { name: "Groceries", spent: 180, budget: 450 },
  { name: "Restaurants", spent: 140, budget: 200 },
  { name: "Transport", spent: 70, budget: 120 },
  { name: "Subscriptions", spent: 64, budget: 60 },
];

export default function PaceBarDemo() {
  const spent = ENVELOPES.reduce((sum, e) => sum + e.spent, 0);
  const budget = ENVELOPES.reduce((sum, e) => sum + e.budget, 0);
  return (
    <div className="grid w-full max-w-sm gap-4 rounded-(--card-radius) border border-line bg-surface-raised p-4 shadow-(--card-shadow)">
      <p className="text-sm font-semibold">This month</p>
      <PaceBar value={spent} target={budget} elapsed={ELAPSED} format={euros} label="Budget of the month" />
      <ul className="grid gap-3 border-t border-line pt-3">
        {ENVELOPES.map((e) => (
          <li key={e.name}>
            <PaceBar value={e.spent} target={e.budget} elapsed={ELAPSED} size="sm" format={euros} label={e.name}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium">{e.name}</span>
                <PaceBarVerdict className="tabular-nums">{Math.round((e.spent / e.budget) * 100)}%</PaceBarVerdict>
              </div>
              <PaceBarTrack />
            </PaceBar>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const variants = {
  "Goal: reading": () => (
    <div className="grid w-full max-w-sm gap-6">
      <PaceBar kind="goal" value={14} target={24} elapsed={50} format={(n) => `${n} books`} />
      <PaceBar kind="goal" value={6} target={24} elapsed={50} format={(n) => `${n} books`} />
      <PaceBar kind="goal" value={24} target={24} elapsed={80} format={(n) => `${n} books`} />
    </div>
  ),
  "From dates": () => (
    <PaceBar
      className="max-w-sm"
      value={3200}
      target={10000}
      start={new Date(2026, 0, 1)}
      end={new Date(2027, 0, 1)}
      now={new Date(2026, 3, 15)}
      format={euros}
      labels={{ remaining: (amount) => `${amount} to go` }}
    />
  ),
};

export const props = [
  { name: "value / target", type: "number" },
  { name: "kind", type: '"limit" | "goal"', default: '"limit"', description: "Limit: less is better. Goal: more." },
  { name: "elapsed", type: "number", description: "0–100, where the notch is." },
  { name: "start / end / now", type: "Date", description: "Or compute elapsed from a period." },
  { name: "tolerance", type: "number", default: "10", description: "Points around the notch that are on track." },
  { name: "size", type: '"default" | "sm"', default: '"default"', description: "sm: no header, thin track." },
  { name: "format", type: "(value) => string", description: "The figures." },
  { name: "label", type: "string", description: "What is measured: the bar's accessible name." },
  { name: "labels", type: "Partial<PaceBarLabels>", description: "Verdicts and captions, English by default." },
];
