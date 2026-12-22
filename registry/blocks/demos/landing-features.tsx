import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { type LandingFeatureItem, LandingFeatures } from "@/registry/blocks/ui/landing-features";
import { Check, Search, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export const layout = "fullscreen";

const sheet = "rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow) surface-raised";

const TALK = [
  { by: "Inès", initials: "IM", text: "Half of the trials never invite anyone." },
  {
    by: "Hugo",
    initials: "HB",
    text: "I can add the invite step before the first page.",
    task: "Task for Hugo, Friday",
  },
  { by: "Camille", initials: "CD", text: "Good. Then we keep the trial at 14 days." },
];

function Transcript() {
  return (
    <ul className="grid gap-5">
      {TALK.map((line, i) => (
        <li key={line.by} className="flex animate-enter gap-3" style={{ animationDelay: `${i * 90}ms` }}>
          <Avatar className="mt-0.5">
            <AvatarFallback className="bg-surface-raised">{line.initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 text-[15px]">
            <p className="text-xs text-muted-foreground">{line.by}</p>
            <p className="text-pretty">{line.text}</p>
            {line.task ? (
              <p className={cn(sheet, "mt-2 flex w-fit items-center gap-2 px-3 py-1.5 text-sm font-medium")}>
                <Check aria-hidden className="size-4 text-primary" />
                {line.task}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

const OPTIONS = [
  { label: "Every guest is a seat", why: "Agencies would pay for their clients." },
  { label: "Guests are free, up to 50", why: "Enough for 96% of teams.", chosen: true },
  { label: "Guests are always free", why: "Two accounts already use it as a public wiki." },
];

function Decision() {
  return (
    <div className={sheet}>
      <p className="px-5 pt-5 pb-3 font-medium">Do guests count as seats?</p>
      <ul>
        {OPTIONS.map((option) => (
          <li key={option.label} className="flex gap-3 border-t border-line-subtle px-5 py-3 text-sm">
            {option.chosen ? (
              <Check aria-label="Chosen" className="mt-0.5 size-4 shrink-0 text-success" />
            ) : (
              <X aria-label="Dropped" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            )}
            <div>
              <p className={option.chosen ? "font-medium" : "text-muted-foreground line-through"}>{option.label}</p>
              <p className="text-muted-foreground">{option.why}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-5 py-3 text-xs text-muted-foreground">
        Inès and 3 others, December 3. Comes back when a team passes 50.
      </p>
    </div>
  );
}

const cite =
  "mx-0.5 inline-flex size-4.5 items-center justify-center rounded-sm bg-primary/10 align-text-bottom text-2xs font-medium tabular-nums";

function Answer() {
  return (
    <div className="grid gap-5 text-[15px]">
      <p className={cn(sheet, "flex items-center gap-2.5 px-4 py-3")}>
        <Search aria-hidden className="size-4 text-muted-foreground" />
        Why did we stop the weekly digest?
      </p>
      <p className="px-1 leading-7 text-pretty">
        It was opened by 4% of people <span className={cite}>1</span> and Hugo spent a morning on it each week. You
        replaced it with the Friday page <span className={cite}>2</span>, on trial until March.
      </p>
      <ol className="grid gap-1 border-t border-line pt-4 text-sm">
        {["Growth review, September 14", "Team rituals, October 2"].map((source, i) => (
          <li key={source} className="flex items-center gap-2 px-1 text-muted-foreground">
            <span className={cite}>{i + 1}</span>
            {source}
          </li>
        ))}
      </ol>
    </div>
  );
}

const PAGES = [
  { title: "How we price", age: "Checked 3 days ago", fresh: 96 },
  { title: "On-call guide", age: "Checked last month", fresh: 68 },
  { title: "Brand voice", age: "Two people disagree", fresh: 34 },
  { title: "Office access", age: "The office moved", fresh: 8 },
];

function Freshness() {
  return (
    <ul className={cn(sheet, "divide-y divide-line-subtle")}>
      {PAGES.map((page) => (
        <li key={page.title} className="flex items-center gap-4 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <p className={cn("truncate text-sm font-medium", page.fresh < 20 && "text-muted-foreground")}>
              {page.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">{page.age}</p>
          </div>
          <span aria-hidden className="flex h-5 items-end gap-0.5">
            {[20, 40, 60, 80, 100].map((step) => (
              <span
                key={step}
                style={{ height: `${step}%` }}
                className={cn(
                  "w-1 rounded-full",
                  page.fresh >= step - 12 ? (page.fresh < 40 ? "bg-warning" : "bg-primary") : "bg-line",
                )}
              />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

const FEATURES: LandingFeatureItem[] = [
  {
    id: "capture",
    title: "It hears the promise in the conversation",
    description: "Talk as usual. When someone says they will do a thing, the thing has a name and a date.",
    stage: <Transcript />,
  },
  {
    id: "decide",
    title: "A decision keeps the roads not taken",
    description: "What you chose, what you dropped, and the reason, so nobody opens the same debate in spring.",
    stage: <Decision />,
  },
  {
    id: "ask",
    title: "Ask it why, not where",
    description: "Answers come from your own pages, with the page and the day beside every sentence.",
    stage: <Answer />,
  },
  {
    id: "fresh",
    title: "Old pages say that they are old",
    description: "A page nobody checked fades. The person who wrote it gets one question, not a reminder.",
    stage: <Freshness />,
  },
];

const FACTS = [
  { term: "Works offline", detail: "Edits merge when you are back." },
  { term: "Imports from Notion and Docs", detail: "Links and comments included." },
  { term: "Everything is Markdown", detail: "Leave with a folder, any day." },
  { term: "Hosted in Europe", detail: "Or on your own servers." },
  { term: "Keyboard first", detail: "Every action is two keys away." },
  { term: "Never trains a model", detail: "Your notes stay your notes." },
];

export default function LandingFeaturesDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <LandingFeatures
        title="A notebook that remembers what you meant"
        description="Four things it does while you are in the meeting, and long after."
        features={FEATURES}
        facts={FACTS}
      />
    </div>
  );
}

export const variants = {
  "Two features, no ledger": () => (
    <LandingFeatures title="Decide once" features={FEATURES.slice(1, 3)} defaultValue="ask" />
  ),
};

export const props = [
  {
    name: "features",
    type: "{ id, title, description, stage }[]",
    description: "`stage` is the proof beside the line: a live piece of interface, a picture, a clip.",
  },
  {
    name: "value / defaultValue / onValueChange",
    type: "string",
    default: "the first",
    description: "The open feature.",
  },
  { name: "facts", type: "{ term, detail }[]", default: "[]", description: "The ledger under the tour." },
  { name: "title / description", type: "ReactNode" },
];
