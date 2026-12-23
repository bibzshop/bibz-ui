import type * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Bell, Eye, FileCode, KeyRound, MessageSquare, SquareCheck, UserRound } from "@/registry/core/lib/icons";

const domains = [
  { name: "atlas.studio", state: "Live", note: "Primary, renews in March" },
  { name: "www.atlas.studio", state: "Live", note: "Redirects to atlas.studio" },
  { name: "beta.atlas.studio", state: "Pending", note: "Waiting for a CNAME record" },
];
const variables = [
  { name: "DATABASE_URL", state: "Production", note: "Edited by Inès, 2 days ago" },
  { name: "STRIPE_KEY", state: "Production", note: "Edited by Marc, in October" },
  { name: "LOG_LEVEL", state: "Preview", note: "Set to debug" },
];

function Rows({ rows }: { rows: typeof domains }) {
  return (
    <ul className="divide-y divide-line-subtle border-t border-line-subtle text-sm">
      {rows.map((row) => (
        <li key={row.name} className="flex items-baseline gap-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{row.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{row.note}</span>
          </span>
          <span className="text-xs text-muted-foreground">{row.state}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TabsDemo() {
  return (
    <Tabs defaultValue="domains" className="min-h-56 w-full max-w-md gap-4">
      <TabsList>
        <TabsTrigger value="domains">Domains</TabsTrigger>
        <TabsTrigger value="variables">Variables</TabsTrigger>
        <TabsTrigger value="access">Access</TabsTrigger>
      </TabsList>
      <TabsContent value="domains">
        <Rows rows={domains} />
      </TabsContent>
      <TabsContent value="variables">
        <Rows rows={variables} />
      </TabsContent>
      <TabsContent value="access" className="text-sm text-pretty text-muted-foreground">
        Anyone in Atlas can open a preview. Only the four owners can promote one to production.
      </TabsContent>
    </Tabs>
  );
}

const sections = [
  { value: "conversation", label: "Conversation", icon: MessageSquare, count: 12, text: "Marc asked for one change." },
  { value: "checks", label: "Checks", icon: SquareCheck, count: 4, text: "Four checks passed in 2 min 10 s." },
  { value: "files", label: "Files", icon: FileCode, count: 7, text: "7 files changed, 212 lines added." },
  { value: "preview", label: "Preview", icon: Eye, text: "Deployed 6 minutes ago." },
];

function Row({
  variant,
  size,
  detail,
}: Pick<React.ComponentProps<typeof TabsList>, "variant" | "size"> & { detail?: "icon" | "count" }) {
  return (
    <Tabs defaultValue="checks" className="w-full max-w-md gap-3">
      <TabsList variant={variant} size={size}>
        {sections.map(({ value, label, icon: Icon, count }) => (
          <TabsTrigger key={value} value={value}>
            {detail === "icon" && <Icon />}
            {label}
            {detail === "count" && count && (
              <Badge variant="secondary" size="sm" className="tabular-nums">
                {count}
              </Badge>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {sections.map(({ value, text }) => (
        <TabsContent key={value} value={value} className="text-sm text-muted-foreground">
          {text}
        </TabsContent>
      ))}
    </Tabs>
  );
}

const settings = [
  { value: "profile", label: "Profile", icon: UserRound, text: "Your name, your photo and the language of the app." },
  { value: "security", label: "Security", icon: KeyRound, text: "Two passkeys. The last sign-in was from Lyon." },
  { value: "notifications", label: "Notifications", icon: Bell, text: "A digest at 9:00, and mentions right away." },
];

function Vertical({ variant }: Pick<React.ComponentProps<typeof TabsList>, "variant">) {
  return (
    <Tabs defaultValue="security" orientation="vertical" className="w-full max-w-md gap-5">
      <TabsList variant={variant} className="shrink-0">
        {settings.map(({ value, label, icon: Icon }) => (
          <TabsTrigger key={value} value={value}>
            <Icon />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {settings.map(({ value, text }) => (
        <TabsContent key={value} value={value} className="pt-1.5 text-sm text-pretty text-muted-foreground">
          {text}
        </TabsContent>
      ))}
    </Tabs>
  );
}

const weeks = Array.from({ length: 14 }, (_, i) => `Week ${i + 36}`);

export const variants = {
  Underline: () => <Row variant="underline" detail="count" />,
  Line: () => <Row variant="line" detail="icon" />,
  Pills: () => <Row variant="pills" />,
  Ghost: () => <Row variant="ghost" detail="icon" />,
  Sizes: () => (
    <div className="grid w-full max-w-md gap-6">
      <Row size="sm" detail="icon" />
      <Row size="md" detail="icon" />
      <Row size="lg" detail="icon" />
    </div>
  ),
  "Too many for the width": () => (
    <div className="grid w-full max-w-sm gap-6">
      {(["default", "underline", "pills"] as const).map((variant) => (
        <Tabs key={variant} defaultValue="Week 42">
          <TabsList variant={variant}>
            {weeks.map((week) => (
              <TabsTrigger key={week} value={week}>
                {week}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ))}
    </div>
  ),
  Vertical: () => <Vertical />,
  "Vertical, on a rule": () => <Vertical variant="underline" />,
};

export const props = [
  {
    name: "variant",
    type: '"default" | "line" | "underline" | "pills" | "ghost"',
    default: '"default"',
    description: "On TabsList.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "On TabsList." },
  { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "On Tabs." },
];
