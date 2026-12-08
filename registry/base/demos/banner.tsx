import * as React from "react";

import {
  Banner,
  BannerActions,
  BannerContent,
  BannerDescription,
  BannerTitle,
} from "@/registry/base/ui/banner";
import { Button } from "@/registry/base/ui/button";
import { RotateCcwIcon, SparklesIcon } from "@/registry/core/lib/icons";

export default function BannerDemo() {
  const [open, setOpen] = React.useState(true);
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-(--card-radius) border bg-background">
      <Banner tone="info" dismissible open={open} onOpenChange={setOpen}>
        <BannerContent>
          <BannerTitle>Scheduled maintenance</BannerTitle>
          <BannerDescription>Sync pauses on Sunday from 02:00 to 03:00 UTC.</BannerDescription>
        </BannerContent>
        <BannerActions>
          <Button size="xs" variant="outline">
            Details
          </Button>
        </BannerActions>
      </Banner>
      <div className="flex h-32 items-center justify-center gap-3 text-sm text-muted-foreground">
        {open ? (
          "Page content"
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
            <RotateCcwIcon />
            Show the banner again
          </Button>
        )}
      </div>
    </div>
  );
}

const ROWS = Array.from({ length: 12 }, (_, i) => `Row ${i + 1}`);
const TONES = ["neutral", "info", "success", "warning", "danger"] as const;
const COPY: Record<(typeof TONES)[number], [string, string]> = {
  neutral: ["New workspace", "Invite your team to start collaborating."],
  info: ["Heads up", "A new version is available."],
  success: ["Deployed", "Your changes are live."],
  warning: ["Trial ends in 3 days", "Add a payment method to keep your projects."],
  danger: ["Payment failed", "Update your card to restore access."],
};

export const variants = {
  Tones: () => (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      {TONES.map((tone) => (
        <Banner key={tone} tone={tone} className="rounded-(--card-radius) border">
          <BannerContent>
            <BannerTitle>{COPY[tone][0]}</BannerTitle>
            <BannerDescription>{COPY[tone][1]}</BannerDescription>
          </BannerContent>
        </Banner>
      ))}
    </div>
  ),
  Solid: () => (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      {TONES.map((tone) => (
        <Banner key={tone} tone={tone} variant="solid" dismissible className="rounded-(--card-radius)">
          <BannerContent>
            <BannerTitle>{COPY[tone][0]}</BannerTitle>
            <BannerDescription>{COPY[tone][1]}</BannerDescription>
          </BannerContent>
        </Banner>
      ))}
    </div>
  ),
  "Custom icon and action": () => (
    <Banner icon={<SparklesIcon />} className="max-w-2xl rounded-(--card-radius) border">
      <BannerContent>
        <BannerTitle>Bibz UI 2.0 is out</BannerTitle>
        <BannerDescription>Eleven styles, one registry.</BannerDescription>
      </BannerContent>
      <BannerActions>
        <Button size="xs">Read the notes</Button>
      </BannerActions>
    </Banner>
  ),
  Sticky: () => (
    <div className="h-48 w-full max-w-2xl overflow-auto rounded-(--card-radius) border bg-background">
      <Banner tone="warning" sticky>
        <BannerContent>
          <BannerTitle>Read-only mode</BannerTitle>
          <BannerDescription>Scroll: the banner stays at the top.</BannerDescription>
        </BannerContent>
      </Banner>
      <div className="space-y-3 p-4 text-sm text-muted-foreground">
        {ROWS.map((row) => (
          <p key={row}>{row}</p>
        ))}
      </div>
    </div>
  ),
};

export const props = [
  { name: "tone", type: '"neutral" | "info" | "success" | "warning" | "danger"', default: '"neutral"' },
  { name: "variant", type: '"soft" | "solid"', default: '"soft"' },
  { name: "icon", type: "ReactNode | false", description: "Leading icon; each tone but neutral has a default." },
  { name: "sticky", type: "boolean", default: "false", description: "Sticks to the top of the scroll container." },
  { name: "dismissible", type: "boolean", default: "false", description: "Adds a close button." },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / true" },
  { name: "asChild", type: "boolean", default: "false" },
];
