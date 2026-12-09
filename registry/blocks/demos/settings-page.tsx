import { SettingsPage } from "@/registry/blocks/ui/settings-page";

export const layout = "fullscreen";

export default function SettingsPageDemo() {
  return (
    <div className="h-full overflow-y-auto bg-background">
      <SettingsPage />
    </div>
  );
}

export const variants = {
  Security: () => <SettingsPage defaultSection="security" />,
  Billing: () => <SettingsPage defaultSection="billing" />,
  Notifications: () => <SettingsPage defaultSection="notifications" />,
};

export const props = [
  {
    name: "section / defaultSection",
    type: '"profile" | "appearance" | "notifications" | "security" | "billing"',
    default: '"profile"',
    description: "The open section; `onSectionChange` to control it (e.g. from the URL).",
  },
  {
    name: "profile",
    type: "SettingsProfile",
    description: "Name, email, bio, language, time zone; default the fixtures.",
  },
  { name: "sessions", type: "SettingsSession[]", description: "Signed-in devices." },
  { name: "invoices", type: "SettingsInvoice[]" },
  {
    name: "onSaveProfile",
    type: "(profile) => void | Promise<void>",
    description: "The save bar's Save; it shows while the profile differs from the last save.",
  },
  { name: "onThemeChange", type: '(mode: "light" | "dark" | "system") => void' },
  { name: "onRevokeSession", type: "(id) => void" },
  { name: "onDeleteAccount", type: "() => void", description: "After the confirmation dialog." },
];
