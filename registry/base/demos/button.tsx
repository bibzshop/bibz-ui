import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  GitBranch,
  Mail,
  Pause,
  Play,
  Plus,
  Redo2,
  Send,
  Sparkles,
  Trash2,
  Undo2,
} from "@/registry/core/lib/icons";

/** One line of the sheet: what the row is about, then the buttons. */
function Row({ name, note, children }: { name: string; note: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-3 border-t border-line-subtle py-5 first:border-t-0 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center">
      <div>
        <p className="text-sm font-medium">{name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground text-pretty">{note}</p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-3.5">{children}</div>
    </div>
  );
}

function useBusy(ms = 1800) {
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setBusy(false), ms);
    return () => window.clearTimeout(timer);
  }, [busy, ms]);
  return [busy, () => setBusy(true)] as const;
}

/** A coloured ground, for the pane of glass. */
function Ground({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`relative isolate overflow-hidden rounded-(--card-radius) bg-[radial-gradient(90%_120%_at_12%_0%,var(--chart-4),transparent_60%),radial-gradient(90%_130%_at_100%_10%,var(--chart-5),transparent_62%),radial-gradient(120%_120%_at_60%_120%,var(--chart-2),transparent_70%),linear-gradient(var(--chart-1),var(--chart-1))] ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

export default function ButtonDemo() {
  const [playing, setPlaying] = React.useState(false);
  const [saving, save] = useBusy();
  const [sending, send] = useBusy(2200);
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section
          data-render-role="hero"
          className="flex flex-col items-start justify-between gap-8 rounded-(--card-radius) border border-line surface-card p-7 shadow-(--card-shadow) sm:p-9"
        >
          <div>
            <h2 className="type-display text-3xl text-balance">Ship on a Friday, sleep on a Friday</h2>
            <p className="mt-3 max-w-[42ch] text-sm text-muted-foreground text-pretty">
              Every deploy keeps the last one warm. If the numbers move the wrong way, traffic goes back by itself.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <Button variant="gradient" size="xl">
              Start a project <ArrowRight data-nudge="right" />
            </Button>
            <Button variant="link">Read how rollbacks work</Button>
          </div>
        </section>
        <Ground className="flex min-h-56 flex-col justify-end gap-3 p-6">
          <div className="flex items-center gap-2.5">
            <Button
              variant="glass"
              size="icon-lg"
              shape="pill"
              aria-label={playing ? "Pause the film" : "Play the film"}
              onClick={() => setPlaying((on) => !on)}
            >
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button variant="glass" size="lg" shape="pill">
              Watch the film
            </Button>
          </div>
        </Ground>
      </div>

      <div className="mt-6 px-1">
        <Row name="Loud" note="One in a view: the thing to do next.">
          <Button>Merge and deploy</Button>
          <Button variant="gradient">
            <Sparkles /> Summarise
          </Button>
          <Button variant="inverse">Get the app</Button>
          <Button variant="destructive">
            <Trash2 /> Delete branch
          </Button>
        </Row>
        <Row name="Quiet" note="Beside it, down to a word.">
          <Button variant="secondary">Save draft</Button>
          <Button variant="soft">
            <Plus /> Add reviewer
          </Button>
          <Button variant="outline">
            <GitBranch /> main <ChevronDown data-nudge="down" />
          </Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="link">View the diff</Button>
        </Row>
        <Row name="Material" note="Raised, a pane, a key.">
          <Button variant="elevated">
            <Mail /> Continue with email
          </Button>
          <Button variant="glass">Preview</Button>
          <Button variant="keycap">Esc</Button>
          <Button variant="keycap" size="icon" aria-label="Next slide">
            <ArrowRight />
          </Button>
        </Row>
        <Row name="Sizes" note="24 to 48px, on one line.">
          <Button size="xs">Follow</Button>
          <Button size="sm">Follow</Button>
          <Button>Follow</Button>
          <Button size="lg">Follow</Button>
          <Button size="xl">Follow</Button>
        </Row>
        <Row name="Shapes" note="The style's corner, a capsule, square.">
          <Button variant="outline">
            <Download data-nudge="down" /> Invoice
          </Button>
          <Button variant="outline" shape="pill">
            <Download data-nudge="down" /> Invoice
          </Button>
          <Button variant="outline" shape="square">
            <Download data-nudge="down" /> Invoice
          </Button>
          <Button variant="inverse" size="icon" shape="pill" aria-label="Open in a new tab">
            <ArrowUpRight data-nudge="up" />
          </Button>
        </Row>
        <Row name="Loading" note="Press one: the width and the focus stay.">
          <Button loading={saving} onClick={save}>
            Save changes
          </Button>
          <Button variant="outline" loading={sending} loadingText="Sending" onClick={send}>
            <Send /> Send invite
          </Button>
          <Button variant="soft" loading>
            Syncing
          </Button>
          <Button variant="secondary" disabled>
            <Check /> Saved
          </Button>
        </Row>
        <Row name="In a bar" note="Ghosts, and one that counts.">
          <div
            role="toolbar"
            aria-label="Document"
            className="flex items-center gap-1 rounded-(--tray-radius) border border-line bg-surface-raised p-1"
          >
            <Button variant="ghost" size="icon-sm" aria-label="Undo">
              <Undo2 />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Redo">
              <Redo2 />
            </Button>
            <span aria-hidden className="mx-1 h-4 w-px bg-line" />
            <Button variant="ghost" size="sm">
              Comment
            </Button>
            <Button size="sm" className="ml-1">
              Share
            </Button>
          </div>
        </Row>
      </div>
    </div>
  );
}

export const layout = "padded";

const ALL = [
  "default",
  "gradient",
  "inverse",
  "destructive",
  "secondary",
  "soft",
  "outline",
  "elevated",
  "glass",
  "keycap",
  "ghost",
  "link",
] as const;

export const variants = {
  Variants: () => (
    <div className="flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-4">
      {ALL.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant.charAt(0).toUpperCase() + variant.slice(1)}
        </Button>
      ))}
    </div>
  ),
  "Nudging icons": () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="gradient">
        Continue <ArrowRight data-nudge="right" />
      </Button>
      <Button variant="elevated">
        <Download data-nudge="down" /> Export
      </Button>
      <Button variant="link">
        Changelog <ArrowUpRight data-nudge="up" />
      </Button>
    </div>
  ),
  "On colour": () => (
    <Ground className="flex w-full max-w-lg flex-wrap items-center justify-center gap-3 p-10">
      <Button variant="glass">Share</Button>
      <Button variant="inverse">Subscribe</Button>
      <Button variant="elevated">Follow</Button>
    </Ground>
  ),
  "Light effects": () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="elevated" effect="afterglow">
        Afterglow
      </Button>
      <Button effect="shimmer">Shimmer</Button>
    </div>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "gradient" | "inverse" | "destructive" | "secondary" | "soft" | "outline" | "elevated" | "glass" | "keycap" | "ghost" | "link"',
    default: '"default"',
    description:
      "How loud it is. `gradient` is for the one action of a page, `glass` for a button over a picture, `keycap` for a key.",
  },
  {
    name: "size",
    type: '"xs" | "sm" | "default" | "lg" | "xl" | "icon-xs" | "icon-sm" | "icon" | "icon-lg"',
    default: '"default"',
    description: "24, 32, 36, 40 or 48px high; the `icon` sizes are square.",
  },
  {
    name: "shape",
    type: '"auto" | "pill" | "square"',
    default: '"auto"',
    description: "`auto` is the style's own corner.",
  },
  {
    name: "data-nudge",
    type: '"right" | "left" | "up" | "down"',
    description: "On an icon inside the button: it moves 2px that way on hover.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description: "A ring replaces the label. The width and the focus stay, presses do nothing.",
  },
  {
    name: "loadingText",
    type: "ReactNode",
    description: "Words shown beside the ring instead of hiding the label.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow" | "shimmer"',
    default: '"none"',
    description: "A light on top: `afterglow` follows the pointer, `shimmer` crosses the button on hover.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render the child element (a link) with the button's look.",
  },
];
