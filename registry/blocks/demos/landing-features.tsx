import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { type LandingFeatureItem, LandingFeatures } from "@/registry/blocks/ui/landing-features";
import { Check, Search, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export const layout = "fullscreen";

const sheet = "rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow) surface-raised";

const TALK = [
  { by: "Inès", face: PEOPLE.ines, at: "14:02", text: "Half of the trials never invite anyone." },
  {
    by: "Hugo",
    face: PEOPLE.marcus,
    at: "14:03",
    text: (
      <>
        <mark>I can add the invite step</mark> before the first page.
      </>
    ),
    task: "Add the invite step",
  },
  { by: "Camille", face: PEOPLE.camille, at: "14:03", text: "Good. Then we keep the trial at 14 days." },
];
/** The voice of the last few seconds, loud and quiet. */
const VOICE = [22, 40, 64, 48, 80, 100, 72, 44, 60, 88, 56, 30, 46, 70, 52, 26, 38, 58, 34, 20];

function Transcript() {
  return (
    <div className={sheet}>
      <div className="flex items-center gap-3 border-b border-line-subtle px-5 py-3.5">
        <span aria-hidden className="size-2 rounded-pill bg-destructive" />
        <p className="text-sm font-medium">Growth review</p>
        <span aria-hidden className="ms-auto flex h-5 items-center gap-0.5">
          {VOICE.map((level, i) => (
            <span key={i} style={{ height: `${level}%` }} className="w-0.5 rounded-pill bg-foreground/45" />
          ))}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">3:41</span>
      </div>
      <ul className="grid gap-5 p-5">
        {TALK.map((line, i) => (
          <li key={line.by} className="flex animate-enter gap-3" style={{ animationDelay: `${i * 90}ms` }}>
            <Avatar className="mt-0.5">
              <AvatarImage src={line.face} alt="" />
              <AvatarFallback>{line.by.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 text-[15px] [&_mark]:rounded-xs [&_mark]:bg-primary/12 [&_mark]:px-0.5 [&_mark]:text-foreground">
              <p className="flex gap-2 text-xs text-muted-foreground">
                {line.by}
                <time className="tabular-nums">{line.at}</time>
              </p>
              <p className="text-pretty">{line.text}</p>
              {line.task ? (
                <p className="mt-2.5 flex items-center gap-2.5 rounded-lg border border-line bg-surface-overlay px-3 py-2 text-sm shadow-raised">
                  <span aria-hidden className="size-4 rounded-(--check-radius) border border-(--check-line)" />
                  <span className="min-w-0 truncate font-medium">{line.task}</span>
                  <span className="ms-auto shrink-0 text-muted-foreground">Friday</span>
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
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
      <p className="type-display px-5 pt-5 pb-4 text-lg font-heading">Do guests count as seats?</p>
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
  "mx-0.5 inline-flex size-4.5 items-center justify-center rounded-sm bg-primary/12 align-text-bottom text-2xs font-medium tabular-nums";

function Answer() {
  return (
    <div className={cn(sheet, "grid gap-5 p-5 text-[15px]")}>
      <p className="flex items-center gap-2.5 rounded-(--field-radius) border border-input bg-field px-3.5 py-2.5 shadow-(--field-shadow)">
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
                  "w-1 rounded-(--progress-radius)",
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
