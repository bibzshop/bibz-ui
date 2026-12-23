import { LandingHero, LandingNotebook, LandingNotebookLine } from "@/registry/blocks/ui/landing-hero";
import { CircleCheck, GitBranch, Link, ListTodo } from "@/registry/core/lib/icons";

export const layout = "fullscreen";

function Notebook() {
  return (
    <LandingNotebook title="Pricing sync" date="Tuesday, December 8 · 4 people">
      <LandingNotebookLine
        index={0}
        noteIcon={<ListTodo />}
        note={
          <>
            Became a task. <span className="text-foreground">Hugo, done Thursday.</span>
          </>
        }
      >
        Two customers asked for yearly invoices this week. <mark>Hugo checks what billing can export</mark> before we
        promise anything.
      </LandingNotebookLine>
      <LandingNotebookLine
        index={1}
        noteIcon={<CircleCheck />}
        note={
          <>
            Decided. <span className="text-foreground">Still true 6 weeks later.</span>
          </>
        }
      >
        We talked about a fourth plan and dropped it. <mark>Three plans is what people can hold in their head</mark>,
        and support agrees.
      </LandingNotebookLine>
      <LandingNotebookLine index={2} noteIcon={<Link />} note="Linked to 3 interviews from October.">
        Inès thinks the trial is too short: <mark>half of the teams invite nobody in the first week</mark>.
      </LandingNotebookLine>
      <LandingNotebookLine index={3} noteIcon={<GitBranch />} note="Reopened by Camille on January 20.">
        Not now: seat limits on guests. We look again <mark>when a team passes fifty of them</mark>.
      </LandingNotebookLine>
    </LandingNotebook>
  );
}

export default function LandingHeroDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <LandingHero
        announcement={{ label: "New in 4.2: decisions that remember why", href: "#changelog" }}
        title={
          <>
            Meetings end. <br />
            The notes keep working.
          </>
        }
        description="Fieldnote follows every line your team writes down: the task it became, the decision it settled, the day it stopped being true."
        primaryAction={{ label: "Start a notebook", href: "#signup" }}
        secondaryAction={{ label: "See an example", href: "#example" }}
        footnote="Free for three people, no card."
      >
        <Notebook />
      </LandingHero>
    </div>
  );
}

export const variants = {
  "Without a stage": () => (
    <LandingHero
      links={[]}
      title="One place for what you decided."
      description="A shared notebook for product teams."
      primaryAction={{ label: "Start a notebook", href: "#signup" }}
    />
  ),
};

export const props = [
  { name: "title / description / footnote", type: "ReactNode", description: "The headline takes the full width." },
  {
    name: "primaryAction / secondaryAction",
    type: "{ label, href?, onClick?, icon? }",
    description: "Without `href` it is a button. The first one is repeated in the bar.",
  },
  {
    name: "announcement",
    type: "{ label, href?, onClick? } | null",
    description: "One line above the headline, as a link.",
  },
  { name: "brand", type: "{ name, logo?, href? }", description: "Top left." },
  {
    name: "links / signIn",
    type: "LandingAction[] / LandingAction | null",
    description: "They fold into a menu when narrow.",
  },
  { name: "children", type: "ReactNode", description: "The stage: a screenshot, a video, or `LandingNotebook`." },
  {
    name: "note / noteIcon / index",
    type: "ReactNode / ReactNode / number",
    description: "LandingNotebookLine: what became of the paragraph, and the order it arrives in.",
  },
];
