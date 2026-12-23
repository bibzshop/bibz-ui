/**
 * Landing page: hero, features and footer
 * Add: landing-hero landing-features landing-footer
 * Three templates one under the other. Show the product: the hero's `children` and each feature's `stage` take a real piece of your interface, a picture or a clip. An effect behind the hero: `mesh-gradient`, `dither`; words that arrive: `text-reveal`.
 */
import { LandingFeatures } from "@/registry/blocks/ui/landing-features";
import { LandingFooter } from "@/registry/blocks/ui/landing-footer";
import { LandingHero, LandingNotebook, LandingNotebookLine } from "@/registry/blocks/ui/landing-hero";
import { ListTodo } from "@/registry/core/lib/icons";

const BRAND = "Fieldnote";

export default function Landing() {
  return (
    <main>
      <LandingHero
        brand={{ name: BRAND, href: "/" }}
        links={[
          { label: "Features", href: "#features" },
          { label: "Pricing", href: "/pricing" },
        ]}
        signIn={{ label: "Sign in", href: "/login" }}
        title="Meetings end. The notes keep working."
        description="Fieldnote follows every line your team writes down, until it is done or no longer true."
        primaryAction={{ label: "Start a notebook", href: "/signup" }}
        footnote="Free for three people, no card."
      >
        <LandingNotebook title="Pricing sync" date="Tuesday, December 8">
          <LandingNotebookLine index={0} noteIcon={<ListTodo />} note="Became a task for Hugo.">
            Two customers asked for yearly invoices. <mark>Hugo checks what billing can export.</mark>
          </LandingNotebookLine>
        </LandingNotebook>
      </LandingHero>
      <LandingFeatures
        id="features"
        title="Nothing to file"
        features={[
          {
            id: "tasks",
            title: "Tasks find their owner",
            description: "Say who and when; it lands on their list.",
            stage: <img src="/product/tasks.png" alt="A task taken from a sentence of the notes" />,
          },
          {
            id: "answers",
            title: "Ask what was decided",
            description: "Every answer quotes the meeting it comes from.",
            stage: <img src="/product/answers.png" alt="An answer with its two sources" />,
          },
        ]}
      />
      <LandingFooter
        brand={BRAND}
        title="Write the next one here."
        primaryAction={{ label: "Start a notebook", href: "/signup" }}
        groups={[
          { title: "Product", links: [{ label: "Pricing", href: "/pricing" }] },
          { title: "Company", links: [{ label: "Contact", href: "/contact" }] },
        ]}
        legal="© 2026 Fieldnote"
      />
    </main>
  );
}
