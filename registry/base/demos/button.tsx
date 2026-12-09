import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Download, Mail, Plus, Send, Sparkles, Trash2, Wand2, Zap } from "@/registry/core/lib/icons";

export default function ButtonDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Continue</Button>
      <Button variant="soft">
        <Sparkles /> Generate
      </Button>
      <Button variant="elevated">
        <Mail /> Login with email
      </Button>
      <Button variant="secondary">
        Next <ArrowRight />
      </Button>
    </div>
  );
}

function LoadingShowcase() {
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!saving) return;
    const timer = window.setTimeout(() => setSaving(false), 1800);
    return () => window.clearTimeout(timer);
  }, [saving]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button loading={saving} loadingText="Saving..." onClick={() => setSaving(true)}>
        <Send /> Save changes
      </Button>
      <Button loading variant="secondary">
        Submit
      </Button>
      <Button loading loadingText="Exporting..." variant="outline">
        <Download /> Export
      </Button>
      <Button loading size="icon" variant="soft" aria-label="Refreshing">
        <Zap />
      </Button>
    </div>
  );
}

export const variants = {
  Effects: () => (
    <div className="relative overflow-hidden rounded-(--card-radius) border border-line bg-linear-to-br from-primary/18 via-chart-2/14 to-chart-3/18 p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-8 size-36 rounded-full bg-primary/25 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -left-8 size-36 rounded-full bg-chart-2/25 blur-2xl"
      />
      <div className="relative flex flex-wrap items-center gap-3">
        <Button effect="glass">
          <Sparkles /> Glass
        </Button>
        <Button variant="outline" effect="dither">
          Dither
        </Button>
        <Button variant="elevated" effect="afterglow">
          <Zap /> Afterglow
        </Button>
        <Button variant="outline" effect="grainient">
          <Wand2 /> Grainient
        </Button>
        <Button effect="shimmer">Shimmer</Button>
        <Button variant="outline" effect="dot">
          Dot matrix
        </Button>
      </div>
    </div>
  ),
  Variants: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button>Default</Button>
      <Button variant="soft">Soft</Button>
      <Button variant="elevated">Elevated</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
      <Button variant="destructive">
        <Trash2 /> Delete
      </Button>
    </div>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon-xs" variant="outline" aria-label="Add">
        <Plus />
      </Button>
      <Button size="icon-sm" variant="outline" aria-label="Add">
        <Plus />
      </Button>
      <Button size="icon" variant="soft" aria-label="Add">
        <Plus />
      </Button>
      <Button size="icon-lg" variant="elevated" aria-label="Add">
        <Plus />
      </Button>
    </div>
  ),
  "Loading & Icons": () => <LoadingShowcase />,
};

export const props = [
  {
    name: "variant",
    type: '"default" | "soft" | "elevated" | "secondary" | "outline" | "ghost" | "link" | "destructive"',
    default: '"default"',
    description: "Visual surface emphasis of the button.",
  },
  {
    name: "size",
    type: '"default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"',
    default: '"default"',
    description: "Height, padding, and icon sizing scale.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Optional material and lighting effect modifier.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description: "Disables interaction, sets aria-busy, and renders an inline spinning ring.",
  },
  {
    name: "loadingText",
    type: "ReactNode",
    description: "Replacement label shown beside the spinner while loading is true.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render the child element (a link) with the button's look.",
  },
];
