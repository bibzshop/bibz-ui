import { SCENES } from "@/registry/blocks/lib/scenes";
import { LandingFooter, type LandingFooterGroup } from "@/registry/blocks/ui/landing-footer";

export const layout = "fullscreen";

const GROUPS: LandingFooterGroup[] = [
  {
    title: "Product",
    links: [
      { label: "Notebook", href: "#notebook" },
      { label: "Decisions", href: "#decisions", badge: "New" },
      { label: "Ask", href: "#ask" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Guides", href: "#guides" },
      { label: "Templates", href: "#templates" },
      { label: "Changelog", href: "#changelog" },
      { label: "API", href: "#api" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#about" },
      { label: "Customers", href: "#customers" },
      { label: "Jobs", href: "#jobs", badge: "3" },
      { label: "Contact", href: "#contact" },
    ],
  },
];

const legal = (
  <>
    <span>© 2026 Fieldnote</span>
    <a href="#privacy">Privacy</a>
    <a href="#terms">Terms</a>
  </>
);
const wait = () => new Promise((resolve) => setTimeout(resolve, 700));

export default function LandingFooterDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <LandingFooter
        brand="Fieldnote"
        title="Your next meeting is the first page."
        description="Bring one note and one colleague. It takes about four minutes."
        primaryAction={{ label: "Start a notebook", href: "#signup" }}
        secondaryAction={{ label: "Talk to us", href: "#contact" }}
        groups={GROUPS}
        onSubscribe={async (email) => {
          await wait();
          if (email.endsWith("@example.com")) throw new Error("This address cannot receive mail.");
        }}
        status={{ label: "All systems normal", tone: "done", href: "#status" }}
        legal={legal}
        picture={{ src: SCENES.dusk, darkSrc: SCENES.valley }}
      />
    </div>
  );
}

export const variants = {
  "A quiet name": () => <LandingFooter brand="Fieldnote" groups={GROUPS} legal={legal} />,
  "Links only": () => (
    <LandingFooter
      brand="Fieldnote"
      groups={GROUPS}
      status={{ label: "Search is slow, we are on it", tone: "waiting", href: "#status" }}
      legal={legal}
      wordmark={false}
    />
  ),
};

export const props = [
  { name: "brand", type: "string", description: "Also the big name at the bottom; `wordmark={false}` hides it." },
  {
    name: "title / description",
    type: "ReactNode",
    description: "The last thing the page says; without a title, no closing.",
  },
  { name: "primaryAction / secondaryAction", type: "{ label, href?, onClick? }" },
  { name: "groups", type: "{ title, links: { label, href, badge? }[] }[]" },
  {
    name: "onSubscribe",
    type: "(email) => void | Promise<void>",
    description: "The field waits for the promise and shows the message of the error it throws. Without it, no field.",
  },
  { name: "newsletter", type: "{ title?, labels? }", description: "The texts of the field." },
  { name: "status", type: "{ label, tone?, href? }", description: "`tone`: working, waiting, error, done or idle." },
  {
    name: "picture",
    type: "{ src, darkSrc? }",
    description: "Seen through the letters of the big name, in the page's render. Without it they are a quiet tint.",
  },
  { name: "legal", type: "ReactNode", default: '"© <year> <brand>"' },
];
