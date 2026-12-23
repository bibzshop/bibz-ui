import * as React from "react";

import { Banner, BannerActions, BannerContent, BannerDescription, BannerTitle } from "@/registry/base/ui/banner";
import { Button } from "@/registry/base/ui/button";
import { RotateCcwIcon, SparklesIcon } from "@/registry/core/lib/icons";

const FILES = [
  ["Harbour survey, final.pdf", "Today, 14:20"],
  ["Tide tables 2027.xlsx", "Yesterday"],
  ["Mooring plan v3.fig", "12 May"],
] as const;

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
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <p className="type-display font-heading">Shared files</p>
        <Button size="sm" variant="outline" disabled={open} onClick={() => setOpen(true)}>
          <RotateCcwIcon />
          Show the banner again
        </Button>
      </div>
      <ul className="divide-y divide-line-subtle text-sm">
        {FILES.map(([name, when]) => (
          <li key={name} className="flex justify-between gap-3 px-4 py-2.5">
            <span className="truncate">{name}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">{when}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const LOG = [
  "08:12  Backup finished, 48.2 GB",
  "08:40  Ines opened the harbour survey",
  "09:05  Read-only mode turned on",
  "09:06  2 uploads were refused",
  "09:31  Index rebuilt, 128 files",
  "09:58  Marcus exported the tide tables",
  "10:14  Disk check 40%",
  "10:32  Disk check 80%",
  "10:41  Disk check finished, no error",
];
const TONES = ["neutral", "info", "success", "warning", "danger"] as const;
const COPY: Record<(typeof TONES)[number], [string, string]> = {
  neutral: ["Your workspace is ready", "Invite the people you work with."],
  info: ["An update is waiting", "Version 4.2 is ready. It installs when you close the app."],
  success: ["Deployed", "Build 482 is live on app.acme.dev."],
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
    <Banner icon={<SparklesIcon />} className="mx-auto max-w-2xl rounded-(--card-radius) border">
      <BannerContent>
        <BannerTitle>Bibz UI 3 is out</BannerTitle>
        <BannerDescription>Every style now has its own way to move.</BannerDescription>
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
      <div className="space-y-3 p-4 font-mono text-xs text-muted-foreground">
        {LOG.map((row) => (
          <p key={row}>{row}</p>
        ))}
      </div>
    </div>
  ),
};

export const props = [
  { name: "tone", type: '"neutral" | "info" | "success" | "warning" | "danger"', default: '"neutral"' },
  { name: "variant", type: '"soft" | "subtle" | "outline" | "solid"', default: '"soft"' },
  { name: "icon", type: "ReactNode | false", description: "Leading icon; each tone but neutral has a default." },
  { name: "sticky", type: "boolean", default: "false", description: "Sticks to the top of the scroll container." },
  { name: "dismissible", type: "boolean", default: "false", description: "Adds a close button." },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / true" },
  { name: "asChild", type: "boolean", default: "false" },
];
