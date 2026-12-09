import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Tour, type TourStep } from "@/registry/base/ui/tour";
import { BellIcon, PlusIcon, SearchIcon } from "@/registry/core/lib/icons";

export const layout = "padded";

export default function TourDemo() {
  const search = React.useRef<HTMLDivElement>(null);
  const create = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState(0);

  const steps: TourStep[] = [
    {
      title: "Welcome to your workspace",
      content: "A one-minute tour of the three things you will use every day.",
    },
    {
      target: search,
      title: "Search everything",
      content: "Projects, people and files. Press / from anywhere.",
    },
    {
      target: create,
      title: "Create a project",
      content: "Start from a template or from scratch.",
      side: "bottom",
      align: "end",
    },
    {
      target: "#tour-demo-alerts",
      title: "Stay in the loop",
      content: "Mentions and reviews land here.",
      side: "left",
    },
  ];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div className="flex items-center gap-2 rounded-(--card-radius) border bg-card p-3 shadow-(--card-shadow) surface-card">
        <div ref={search} className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search" className="pl-8" aria-label="Search" />
        </div>
        <Button id="tour-demo-alerts" variant="ghost" size="icon" aria-label="Notifications">
          <BellIcon />
        </Button>
        <Button ref={create} size="sm">
          <PlusIcon />
          New
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          onClick={() => {
            setStep(0);
            setOpen(true);
          }}
        >
          Start the tour
        </Button>
        <span className="text-sm text-muted-foreground">
          Step {step + 1} of {steps.length}
        </span>
      </div>
      <Tour steps={steps} open={open} onOpenChange={setOpen} step={step} onStepChange={setStep} />
    </div>
  );
}

function Uncontrolled() {
  const [run, setRun] = React.useState(0);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button id="tour-demo-solo" variant="secondary" onClick={() => setRun((n) => n + 1)}>
        Show me
      </Button>
      {run > 0 ? (
        <Tour
          key={run}
          defaultOpen
          spotlight={false}
          steps={[{ target: "#tour-demo-solo", title: "Just one hint", content: "No dimming, no steps." }]}
        />
      ) : null}
    </div>
  );
}

export const variants = { "One hint, no spotlight": Uncontrolled };

export const props = [
  {
    name: "steps",
    type: "{ target?, title, content?, side?, align? }[]",
    description: "target: a ref, a CSS selector or () => Element. None: the card is centred.",
  },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / false" },
  { name: "step / defaultStep / onStepChange", type: "number / number / (step) => void", default: "— / 0" },
  { name: "onComplete", type: "() => void", description: "Done on the last step." },
  { name: "onSkip", type: "(step) => void", description: "Skip, close or Escape." },
  { name: "spotlight", type: "boolean", default: "true", description: "Dim the page around the target." },
  {
    name: "showLine",
    type: "boolean",
    default: "true",
    description: "Animated dashed SVG connector line from the target edge to the card.",
  },
  { name: "padding", type: "number", default: "6", description: "Space around the target, px." },
  { name: "labels", type: "{ next, back, done, skip, close }", description: "The words, English by default." },
];
