import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  ConnectorCard,
  ConnectorCardActions,
  ConnectorCardAdd,
  ConnectorCardCaption,
  ConnectorCardContent,
  ConnectorCardDescription,
  ConnectorCardInstalls,
  ConnectorCardLogo,
  ConnectorCardMeta,
  type ConnectorStatus,
  ConnectorCardStatus,
  ConnectorCardTitle,
  ConnectorCardToggle,
  ConnectorCardTrigger,
  ConnectorCardTrust,
} from "@/registry/agents/ui/connector-card";
import { BookOpen, Database, FileText, GitBranch, Globe, Puzzle } from "@/registry/core/lib/icons";

const SERVERS: { id: string; name: string; kind: string; status: ConnectorStatus; icon: React.ReactNode }[] = [
  { id: "git", name: "Git host", kind: "MCP server", status: "connected", icon: <GitBranch /> },
  { id: "db", name: "Postgres", kind: "MCP server", status: "needs-auth", icon: <Database /> },
  { id: "docs", name: "Docs search", kind: "MCP server", status: "error", icon: <BookOpen /> },
  { id: "web", name: "Web fetch", kind: "Plugin", status: "disconnected", icon: <Globe /> },
];

export const layout = "padded";

export default function ConnectorCardDemo() {
  const [open, setOpen] = React.useState("git");
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {SERVERS.map((server) => (
        <ConnectorCard key={server.id} status={server.status} selected={open === server.id}>
          <ConnectorCardTrigger aria-label={`Open ${server.name}`} onClick={() => setOpen(server.id)} />
          <ConnectorCardCaption>{server.kind}</ConnectorCardCaption>
          <ConnectorCardLogo>{server.icon}</ConnectorCardLogo>
          <ConnectorCardContent>
            <ConnectorCardTitle>{server.name}</ConnectorCardTitle>
            <ConnectorCardDescription>
              {server.status === "connected" ? "leo@workstation" : server.status.replace("-", " ")}
            </ConnectorCardDescription>
          </ConnectorCardContent>
          <ConnectorCardStatus />
        </ConnectorCard>
      ))}
      <ConnectorCardAdd description="Any MCP server" />
    </div>
  );
}

const SKILLS = [
  {
    name: "pdf-tools",
    publisher: "Community",
    description: "Read, split and fill PDF forms.",
    installs: 12840,
    verified: false,
    on: true,
  },
  {
    name: "release-notes",
    publisher: "Acme",
    description: "Write release notes from merged pull requests.",
    installs: 2310,
    verified: true,
    on: false,
  },
  {
    name: "spreadsheet",
    publisher: "Acme",
    description: "Formulas, pivot tables and charts in xlsx files.",
    installs: 98200,
    verified: true,
    on: true,
  },
];

function SkillRows() {
  const [enabled, setEnabled] = React.useState(() => new Set(SKILLS.filter((s) => s.on).map((s) => s.name)));
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      {SKILLS.map((skill) => {
        const on = enabled.has(skill.name);
        return (
          <ConnectorCard key={skill.name} variant="row" status={on ? "connected" : "disconnected"}>
            <ConnectorCardTrigger aria-label={`Open ${skill.name}`} />
            <ConnectorCardLogo>
              <FileText />
            </ConnectorCardLogo>
            <ConnectorCardContent>
              <div className="flex min-w-0 items-baseline gap-2">
                <ConnectorCardTitle className="font-mono">{skill.name}</ConnectorCardTitle>
                <ConnectorCardCaption>{skill.publisher}</ConnectorCardCaption>
              </div>
              <ConnectorCardDescription>{skill.description}</ConnectorCardDescription>
            </ConnectorCardContent>
            <ConnectorCardMeta className="hidden sm:flex">
              <ConnectorCardTrust verified={skill.verified} />
              <ConnectorCardInstalls count={skill.installs} />
            </ConnectorCardMeta>
            <ConnectorCardActions>
              <ConnectorCardToggle
                label={`Enable ${skill.name}`}
                checked={on}
                onCheckedChange={(next) =>
                  setEnabled((current) => {
                    const copy = new Set(current);
                    if (next) copy.add(skill.name);
                    else copy.delete(skill.name);
                    return copy;
                  })
                }
              />
            </ConnectorCardActions>
          </ConnectorCard>
        );
      })}
    </div>
  );
}

export const variants = {
  "Rows with a toggle (skills)": SkillRows,
  "Row with an action": () => (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <ConnectorCard variant="row" status="needs-auth">
        <ConnectorCardLogo>
          <Database />
        </ConnectorCardLogo>
        <ConnectorCardContent>
          <ConnectorCardTitle>Postgres</ConnectorCardTitle>
          <ConnectorCardDescription>Read-only access to the analytics database.</ConnectorCardDescription>
        </ConnectorCardContent>
        <ConnectorCardStatus />
        <ConnectorCardActions>
          <Button size="sm">Sign in</Button>
        </ConnectorCardActions>
      </ConnectorCard>
      <ConnectorCard variant="row" status="available">
        <ConnectorCardLogo>
          <Puzzle />
        </ConnectorCardLogo>
        <ConnectorCardContent>
          <ConnectorCardTitle>Browser automation</ConnectorCardTitle>
          <ConnectorCardDescription>Drive a headless browser from the agent.</ConnectorCardDescription>
        </ConnectorCardContent>
        <ConnectorCardStatus />
        <ConnectorCardActions>
          <Button size="sm" variant="outline">
            Install
          </Button>
        </ConnectorCardActions>
      </ConnectorCard>
    </div>
  ),
  "Your own words": () => (
    <ConnectorCard className="w-44" status="needs-auth" labels={{ status: { "needs-auth": "Connexion requise" } }}>
      <ConnectorCardLogo />
      <ConnectorCardContent>
        <ConnectorCardTitle>Agenda</ConnectorCardTitle>
        <ConnectorCardDescription>Connexion requise</ConnectorCardDescription>
      </ConnectorCardContent>
      <ConnectorCardStatus />
    </ConnectorCard>
  ),
};

export const props = [
  {
    name: "ConnectorCard variant",
    type: '"grid" | "row"',
    default: '"grid"',
    description: "A centred tile for a grid, or one line in a list.",
  },
  {
    name: "ConnectorCard status",
    type: '"connected" | "needs-auth" | "error" | "disconnected" | "available"',
    description: "Read by ConnectorCardStatus (dot and words); off and available dim the logo.",
  },
  { name: "ConnectorCard selected", type: "boolean", default: "false", description: "The current choice." },
  {
    name: "ConnectorCard labels",
    type: "{ status?, verified?, community?, installs?(count) }",
    description: "The words, English by default.",
  },
  {
    name: "ConnectorCardTrigger",
    type: "button props & { asChild? }",
    description: "A button over the whole card, under the actions: the click that opens it. asChild for a link.",
  },
  {
    name: "ConnectorCardLogo children",
    type: "ReactNode",
    default: "a plug",
    description: "Any logo: an img, an svg, an icon.",
  },
  { name: "ConnectorCardToggle label", type: "string", description: "Required accessible name of the Switch." },
  { name: "ConnectorCardInstalls count", type: "number", description: "Shown compact (12.8K), in full for readers." },
  { name: "ConnectorCardTrust verified", type: "boolean", description: "A shield and 'Verified', or 'Community'." },
];
