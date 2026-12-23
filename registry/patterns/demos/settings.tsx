import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Switch } from "@/registry/base/ui/switch";
import { Bell, Plug, Settings } from "@/registry/core/lib/icons";
import {
  SettingsDangerZone,
  SettingsHeader,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
  SettingsShell,
} from "@/registry/patterns/ui/settings";

export const layout = "fullscreen";

const SECTIONS = [
  { id: "general", label: "General", icon: Settings, group: "Workspace" },
  { id: "integrations", label: "Integrations", icon: Plug, group: "Workspace", badge: "2" },
  { id: "alerts", label: "Alerts", icon: Bell, group: "Monitoring" },
];

export default function SettingsDemo() {
  const [name, setName] = React.useState("Halden");
  const [section, setSection] = React.useState("general");
  return (
    <div className="h-full overflow-y-auto bg-background">
      <SettingsShell sections={SECTIONS} value={section} onValueChange={setSection}>
        <SettingsHeader
          title={SECTIONS.find((s) => s.id === section)?.label}
          description="Settings shared by everyone in the workspace."
        />
        {section === "general" ? (
          <>
            <SettingsSection title="Identity" note="The URL changes the next time someone signs in.">
              <SettingsRow label="Workspace name" htmlFor="ws-name">
                <Input
                  id="ws-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-64 max-w-full"
                />
              </SettingsRow>
              <SettingsRow
                label="Public sharing"
                hint="Allow pages to be shared with a link."
                htmlFor="ws-share"
                badge={<Badge variant="secondary">Beta</Badge>}
              >
                <Switch id="ws-share" defaultChecked />
              </SettingsRow>
            </SettingsSection>
            <SettingsDangerZone>
              <SettingsRow label="Delete workspace" hint="Removes every page, file and member. This can’t be undone.">
                <Button variant="destructive" size="sm">
                  Delete workspace
                </Button>
              </SettingsRow>
            </SettingsDangerZone>
          </>
        ) : section === "integrations" ? (
          <SettingsSection title="Connected apps">
            <SettingsRow label="GitHub" hint="Reads pull requests from 4 repositories." htmlFor="ws-github">
              <Switch id="ws-github" defaultChecked />
            </SettingsRow>
            <SettingsRow label="Slack" hint="Posts in #releases." htmlFor="ws-slack">
              <Switch id="ws-slack" defaultChecked />
            </SettingsRow>
          </SettingsSection>
        ) : (
          <SettingsSection title="Email">
            <SettingsRow label="Weekly digest" hint="Every Monday at 9:00 AM." htmlFor="ws-digest">
              <Switch id="ws-digest" defaultChecked />
            </SettingsRow>
          </SettingsSection>
        )}
        <SettingsSaveBar dirty={name !== "Halden"} onDiscard={() => setName("Halden")} onSave={() => {}} />
      </SettingsShell>
    </div>
  );
}

export const variants = {
  "One row": () => (
    <div className="w-full max-w-xl">
      <SettingsSection title="Email">
        <SettingsRow label="Weekly digest" hint="Every Monday at 9:00." htmlFor="digest">
          <Switch id="digest" defaultChecked />
        </SettingsRow>
      </SettingsSection>
    </div>
  ),
};

export const props = [
  {
    name: "SettingsShell sections",
    type: "{ id, label, icon?, group?, badge? }[]",
    description: "The nav: a rail when wide, a select when narrow (container queries).",
  },
  {
    name: "SettingsShell value / defaultValue / onValueChange",
    type: "string",
    description: "The open section; the panel is the children.",
  },
  { name: "SettingsShell title / navLabel", type: "ReactNode / string", default: '"Settings"' },
  { name: "SettingsHeader title / description / actions", type: "ReactNode" },
  {
    name: "SettingsSection title / description / actions / note",
    type: "ReactNode",
    description: "A card of rows, with a title line and small print.",
  },
  {
    name: "SettingsRow label / hint / htmlFor / badge",
    type: "ReactNode / ReactNode / string / ReactNode",
    description: "Label and hint left, control (children) right.",
  },
  {
    name: "SettingsRow orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Vertical puts the control under the text (a textarea, a meter).",
  },
  { name: "SettingsDangerZone title / description", type: "ReactNode", default: '"Danger zone"' },
  {
    name: "SettingsSaveBar dirty / saving / onSave / onDiscard",
    type: "boolean / boolean / () => void / () => void",
    description: "A sticky bar while there are unsaved changes.",
  },
];
