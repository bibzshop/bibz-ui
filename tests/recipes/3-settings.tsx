/**
 * Settings page: sections, rows and a save bar
 * Add: settings input select switch sonner
 * One row per setting: label left, control right, under it on a phone. `SettingsSaveBar` appears once something changed. Give each control the `id` its row names in `htmlFor`. A form with validation: `field` and `form`; a full page: the `settings-page` template.
 */
import * as React from "react";
import { toast } from "sonner";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Toaster } from "@/registry/base/ui/sonner";
import { Switch } from "@/registry/base/ui/switch";
import { Bell, Settings } from "@/registry/core/lib/icons";
import {
  SettingsHeader,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
  SettingsShell,
} from "@/registry/patterns/ui/settings";

const SECTIONS = [
  { id: "general", label: "General", icon: Settings },
  { id: "alerts", label: "Alerts", icon: Bell },
];
const SAVED = { name: "Acme", language: "en", digest: true };

export default function SettingsPage() {
  const [section, setSection] = React.useState("general");
  const [saved, setSaved] = React.useState(SAVED);
  const [draft, setDraft] = React.useState(SAVED);
  const edit = (change: Partial<typeof SAVED>) => setDraft((all) => ({ ...all, ...change }));
  return (
    <>
      <SettingsShell sections={SECTIONS} value={section} onValueChange={setSection}>
        <SettingsHeader title={SECTIONS.find((s) => s.id === section)?.label} />
        {section === "general" ? (
          <SettingsSection title="Workspace">
            <SettingsRow label="Name" hint="Shown in the sidebar and in emails." htmlFor="name">
              <Input
                id="name"
                value={draft.name}
                onChange={(event) => edit({ name: event.target.value })}
                className="w-64 max-w-full"
              />
            </SettingsRow>
            <SettingsRow label="Language" htmlFor="language">
              <Select value={draft.language} onValueChange={(language) => edit({ language })}>
                <SelectTrigger id="language" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                </SelectContent>
              </Select>
            </SettingsRow>
          </SettingsSection>
        ) : (
          <SettingsSection title="Email">
            <SettingsRow label="Weekly digest" hint="Every Monday at 9:00 AM." htmlFor="digest">
              <Switch id="digest" checked={draft.digest} onCheckedChange={(digest) => edit({ digest })} />
            </SettingsRow>
          </SettingsSection>
        )}
        <SettingsSaveBar
          dirty={JSON.stringify(draft) !== JSON.stringify(saved)}
          onDiscard={() => setDraft(saved)}
          onSave={() => {
            setSaved(draft); // and send it to your server
            toast.success("Settings saved");
          }}
        />
      </SettingsShell>
      <Toaster />
    </>
  );
}
