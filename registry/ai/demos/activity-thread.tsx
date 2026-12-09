import { type ActivityStep, ActivityThread } from "@/registry/ai/ui/activity-thread";
import { FilePen, FileText, Globe, Search, Terminal } from "@/registry/core/lib/icons";

const steps: ActivityStep[] = [
  {
    key: "r1",
    kind: "reasoning",
    status: "done",
    text: "**Comparing low-cost carriers**\n\nThe user wants a direct Friday flight; check TAP and easyJet first.",
  },
  {
    key: "s1",
    status: "done",
    icon: Search,
    verb: "Searched",
    label: '"direct flights Paris Lisbon Friday"',
    detail: "8 results",
    input: { query: "direct flights Paris Lisbon Friday" },
    output: { results: 8 },
    sources: [
      { url: "https://www.tap.pt/en/flights/paris-lisbon", title: "Paris to Lisbon flights" },
      { url: "https://www.skyscanner.net/routes/pari/lis", title: "Cheap flights Paris – Lisbon" },
      { url: "https://www.easyjet.com/en/routes/paris-lisbon", title: "easyJet Paris – Lisbon" },
      { url: "https://www.kayak.com/flight-routes/Paris-PAR/Lisbon-LIS", title: "Kayak" },
    ],
  },
  {
    key: "f1",
    status: "done",
    icon: Globe,
    verb: "Read",
    label: "tap.pt",
    href: "https://www.tap.pt/en/flights/paris-lisbon",
    output: "Friday 18:05 → 19:45 · €59",
  },
  {
    key: "t1",
    status: "done",
    icon: Terminal,
    verb: "Ran",
    label: "compare_fares",
    detail: "2 carriers",
    input: { route: "PAR-LIS", day: "Friday" },
    output: { cheapest: "TAP", price: 59 },
  },
  {
    key: "w1",
    status: "done",
    icon: FilePen,
    verb: "Wrote",
    label: "trip-notes.md",
  },
];

export default function ActivityThreadDemo() {
  return (
    <div className="w-full max-w-xl">
      <ActivityThread
        live
        steps={[...steps, { key: "f2", status: "running", icon: Globe, verb: "Reading", label: "easyjet.com" }]}
      />
    </div>
  );
}

export const variants = {
  Done: () => <ActivityThread live={false} steps={steps} durationMs={14_000} className="max-w-xl" />,
  "With a failure": () => (
    <ActivityThread
      live={false}
      className="max-w-xl"
      steps={[
        ...steps.slice(0, 2),
        {
          key: "x",
          status: "failed",
          icon: FileText,
          verb: "Read",
          label: "booking.pdf",
          input: { path: "booking.pdf" },
          error: "The file is password-protected.",
        },
      ]}
    />
  ),
};

export const props = [
  {
    name: "steps",
    type: "ActivityStep[]",
    description:
      "{ key, status, kind?, tone?, icon?, verb?, label?, detail?, text?, input?, output?, error?, href?, sources?, steps?, extra? }",
  },
  {
    name: "tone",
    type: '"reasoning" | "search" | "tool" | "code" | "error" | "done" | "approval"',
    description: "ActivityStep: its accent; inferred from status, kind and verb when absent.",
  },
  { name: "effect", type: "ComponentEffect", description: "The header pill's material; inherits the global effect." },
  { name: "live", type: "boolean", description: "Shimmering headline and elapsed time; folds a second after." },
  { name: "durationMs", type: "number", description: "Shown in the folded summary." },
  { name: "onOpenSources", type: "() => void", description: "A step's favicons were clicked." },
  { name: "labels", type: "Partial<ActivityThreadLabels>" },
];
