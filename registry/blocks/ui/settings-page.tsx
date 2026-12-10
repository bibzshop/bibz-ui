"use client";
/**
 * Settings page — a finished account settings screen on the `settings`
 * pattern: Profile (photo, name, email, bio, language, time zone, a save bar
 * and the danger zone), Appearance (theme, density, motion), Notifications (a
 * channel matrix and a digest), Security (password, two-step, passkeys,
 * sessions) and Billing (plan and usage, payment method, invoices).
 * Presentational: the fixtures at the top are the only data; every change
 * goes out through a callback.
 *
 *   <SettingsPage profile={me} sessions={sessions} onSaveProfile={api.saveProfile}
 *     onRevokeSession={api.revoke} onDeleteAccount={api.deleteAccount} />
 */
import * as React from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/base/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Combobox } from "@/registry/base/ui/combobox";
import { Input } from "@/registry/base/ui/input";
import { Progress } from "@/registry/base/ui/progress";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import {
  Bell,
  CreditCard,
  Download,
  Fingerprint,
  KeyRound,
  Laptop,
  Monitor,
  Moon,
  Palette,
  Shield,
  Smartphone,
  Sun,
  User,
} from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";
import {
  SettingsDangerZone,
  SettingsHeader,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
  type SettingsSectionLink,
  SettingsShell,
} from "@/registry/patterns/ui/settings";

// ── Data ────────────────────────────────────────────────────────────────────

export interface SettingsProfile {
  name: string;
  email: string;
  bio: string;
  language: string;
  timeZone: string;
}

export interface SettingsSession {
  id: string;
  device: string;
  kind: "desktop" | "mobile";
  place: string;
  lastSeen: string;
  current?: boolean;
}

export interface SettingsInvoice {
  id: string;
  date: string;
  amount: string;
  status: "paid" | "due";
}

const PROFILE: SettingsProfile = {
  name: "Camille Durand",
  email: "camille@halden.io",
  bio: "Product lead on the planning team. Ask me about roadmaps and release notes.",
  language: "en-GB",
  timeZone: "Europe/Paris",
};

const SESSIONS: SettingsSession[] = [
  {
    id: "s1",
    device: "Chrome on macOS",
    kind: "desktop",
    place: "Paris, France",
    lastSeen: "Active now",
    current: true,
  },
  { id: "s2", device: "Safari on iPhone", kind: "mobile", place: "Paris, France", lastSeen: "2 hours ago" },
  { id: "s3", device: "Firefox on Windows", kind: "desktop", place: "Lyon, France", lastSeen: "12 days ago" },
];

const INVOICES: SettingsInvoice[] = [
  { id: "INV-2026-012", date: "1 Dec 2026", amount: "€96.00", status: "due" },
  { id: "INV-2026-011", date: "1 Nov 2026", amount: "€96.00", status: "paid" },
  { id: "INV-2026-010", date: "1 Oct 2026", amount: "€84.00", status: "paid" },
];

const TIME_ZONES = [
  { value: "Europe/London", label: "London (GMT+0)" },
  { value: "Europe/Paris", label: "Paris (GMT+1)" },
  { value: "Europe/Berlin", label: "Berlin (GMT+1)" },
  { value: "America/New_York", label: "New York (GMT−5)" },
  { value: "America/Los_Angeles", label: "Los Angeles (GMT−8)" },
  { value: "Asia/Tokyo", label: "Tokyo (GMT+9)" },
];

const NOTIFICATION_EVENTS = [
  { id: "mentions", label: "Mentions and replies", hint: "Someone mentions you or answers your comment." },
  { id: "assigned", label: "Assigned to you", hint: "A task or a review lands on your plate." },
  { id: "digest", label: "Weekly summary", hint: "What moved in your projects, every Monday." },
  { id: "product", label: "Product news", hint: "New features, at most once a month." },
] as const;

type Channel = "email" | "push";

// ── Presentation ────────────────────────────────────────────────────────────

const SECTIONS: SettingsSectionLink[] = [
  { id: "profile", label: "Profile", icon: User, group: "Account" },
  { id: "appearance", label: "Appearance", icon: Palette, group: "Account" },
  { id: "notifications", label: "Notifications", icon: Bell, group: "Account" },
  { id: "security", label: "Security", icon: Shield, group: "Account" },
  { id: "billing", label: "Billing", icon: CreditCard, group: "Workspace", badge: "1" },
];

export type SettingsPageSection = "profile" | "appearance" | "notifications" | "security" | "billing";

export interface SettingsPageProps {
  section?: SettingsPageSection;
  defaultSection?: SettingsPageSection;
  onSectionChange?: (section: SettingsPageSection) => void;
  profile?: SettingsProfile;
  sessions?: SettingsSession[];
  invoices?: SettingsInvoice[];
  onSaveProfile?: (profile: SettingsProfile) => void | Promise<void>;
  onThemeChange?: (mode: "light" | "dark" | "system") => void;
  onRevokeSession?: (id: string) => void;
  onDeleteAccount?: () => void;
  /** Optional title above the settings nav rail. */
  title?: React.ReactNode;
  /** Visual material & interaction effect scoped to settings controls and cards. */
  effect?: EffectProp;
  className?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function SettingsPage({
  section,
  defaultSection = "profile",
  onSectionChange,
  profile = PROFILE,
  sessions: sessionsProp = SESSIONS,
  invoices = INVOICES,
  onSaveProfile,
  onThemeChange,
  onRevokeSession,
  onDeleteAccount,
  title,
  effect,
  className,
}: SettingsPageProps) {
  const scopedEffect = effect && effect !== "inherit" ? effect : undefined;
  const [inner, setInner] = React.useState<SettingsPageSection>(defaultSection);
  const active = section ?? inner;
  const go = (id: string) => {
    if (section === undefined) setInner(id as SettingsPageSection);
    onSectionChange?.(id as SettingsPageSection);
  };

  return (
    <SettingsShell
      sections={SECTIONS}
      title={title}
      value={active}
      onValueChange={go}
      data-effect={scopedEffect}
      className={className}
      data-slot="settings-page"
    >
      {active === "profile" ? (
        <ProfilePanel profile={profile} onSave={onSaveProfile} onDeleteAccount={onDeleteAccount} />
      ) : null}
      {active === "appearance" ? <AppearancePanel onThemeChange={onThemeChange} /> : null}
      {active === "notifications" ? <NotificationsPanel /> : null}
      {active === "security" ? <SecurityPanel sessions={sessionsProp} onRevoke={onRevokeSession} /> : null}
      {active === "billing" ? <BillingPanel invoices={invoices} /> : null}
    </SettingsShell>
  );
}

function ProfilePanel({
  profile,
  onSave,
  onDeleteAccount,
}: {
  profile: SettingsProfile;
  onSave?: (profile: SettingsProfile) => void | Promise<void>;
  onDeleteAccount?: () => void;
}) {
  const id = React.useId();
  const [saved, setSaved] = React.useState(profile);
  const [draft, setDraft] = React.useState(profile);
  const [saving, setSaving] = React.useState(false);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const set = (key: keyof SettingsProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  return (
    <>
      <SettingsHeader title="Profile" description="How you appear to your teammates across Fieldnote." />
      <SettingsSection title="Identity">
        <SettingsRow label="Photo" hint="A square image of at least 256 × 256 px. PNG or JPG.">
          <Avatar size="lg">
            <AvatarFallback>{initials(draft.name)}</AvatarFallback>
          </Avatar>
          <Button variant="outline" size="sm">
            Upload
          </Button>
          <Button variant="ghost" size="sm">
            Remove
          </Button>
        </SettingsRow>
        <SettingsRow label="Full name" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={draft.name} onChange={set("name")} className="w-72 max-w-full" />
        </SettingsRow>
        <SettingsRow
          label="Email"
          hint="Used to sign in and for notifications."
          htmlFor={`${id}-email`}
          badge={<Badge variant="secondary">Verified</Badge>}
        >
          <Input
            id={`${id}-email`}
            type="email"
            value={draft.email}
            onChange={set("email")}
            className="w-72 max-w-full"
          />
        </SettingsRow>
        <SettingsRow
          label="Bio"
          hint="A line or two on your profile card."
          htmlFor={`${id}-bio`}
          orientation="vertical"
        >
          <Textarea id={`${id}-bio`} value={draft.bio} onChange={set("bio")} maxLength={160} />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Region" note="Dates, numbers and reminders follow these settings.">
        <SettingsRow label="Language" htmlFor={`${id}-language`}>
          <Select value={draft.language} onValueChange={(language) => setDraft((d) => ({ ...d, language }))}>
            <SelectTrigger id={`${id}-language`} className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en-GB">English (UK)</SelectItem>
              <SelectItem value="en-US">English (US)</SelectItem>
              <SelectItem value="fr-FR">Français</SelectItem>
              <SelectItem value="de-DE">Deutsch</SelectItem>
              <SelectItem value="es-ES">Español</SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow label="Time zone">
          <div className="w-56">
            <Combobox
              label="Time zone"
              options={TIME_ZONES}
              value={draft.timeZone}
              clearable={false}
              onValueChange={(tz) => tz && setDraft((d) => ({ ...d, timeZone: tz }))}
            />
          </div>
        </SettingsRow>
      </SettingsSection>

      <SettingsDangerZone description="These actions can’t be undone.">
        <SettingsRow label="Export your data" hint="A ZIP of your pages, comments and files, emailed within an hour.">
          <Button variant="outline" size="sm">
            <Download aria-hidden />
            Request export
          </Button>
        </SettingsRow>
        <SettingsRow
          label="Delete account"
          hint="Your pages stay in the workspace; your profile, drafts and sessions are removed."
          className="border-destructive/20"
        >
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                Delete account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  You’ll be signed out everywhere and {profile.email} will be released. This can’t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={onDeleteAccount}>
                  Delete account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SettingsRow>
      </SettingsDangerZone>

      <SettingsSaveBar
        dirty={dirty}
        saving={saving}
        onDiscard={() => setDraft(saved)}
        onSave={async () => {
          setSaving(true);
          try {
            await onSave?.(draft);
            setSaved(draft);
          } finally {
            setSaving(false);
          }
        }}
      />
    </>
  );
}

function AppearancePanel({ onThemeChange }: { onThemeChange?: (mode: "light" | "dark" | "system") => void }) {
  const [mode, setMode] = React.useState<"light" | "dark" | "system">("system");
  const [density, setDensity] = React.useState<"comfortable" | "compact">("comfortable");
  const [reduceMotion, setReduceMotion] = React.useState(false);
  const [sidebar, setSidebar] = React.useState(true);
  return (
    <>
      <SettingsHeader title="Appearance" description="Only on this device; your teammates keep their own." />
      <SettingsSection title="Theme">
        <SettingsRow label="Mode" hint="System follows your device’s light or dark setting.">
          <SegmentedControl
            label="Mode"
            size="md"
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              onThemeChange?.(m);
            }}
            options={[
              { value: "light", label: "Light", icon: <Sun /> },
              { value: "dark", label: "Dark", icon: <Moon /> },
              { value: "system", label: "System", icon: <Monitor /> },
            ]}
          />
        </SettingsRow>
        <SettingsRow label="Density" hint="Compact fits more rows in lists and tables.">
          <SegmentedControl
            label="Density"
            size="md"
            value={density}
            onValueChange={setDensity}
            options={[
              { value: "comfortable", label: "Comfortable" },
              { value: "compact", label: "Compact" },
            ]}
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Behaviour">
        <SettingsRow label="Reduce motion" hint="Replaces slides and zooms with fades." htmlFor="appearance-motion">
          <Switch id="appearance-motion" checked={reduceMotion} onCheckedChange={setReduceMotion} />
        </SettingsRow>
        <SettingsRow
          label="Open the sidebar on start"
          hint="Otherwise it starts folded to icons."
          htmlFor="appearance-sidebar"
        >
          <Switch id="appearance-sidebar" checked={sidebar} onCheckedChange={setSidebar} />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}

function NotificationsPanel() {
  const [matrix, setMatrix] = React.useState<Record<string, Record<Channel, boolean>>>({
    mentions: { email: true, push: true },
    assigned: { email: true, push: false },
    digest: { email: true, push: false },
    product: { email: false, push: false },
  });
  const [quiet, setQuiet] = React.useState(true);
  const toggle = (event: string, channel: Channel) => (on: boolean) =>
    setMatrix((m) => ({ ...m, [event]: { ...(m[event] ?? { email: false, push: false }), [channel]: on } }));
  return (
    <>
      <SettingsHeader title="Notifications" description="Choose what reaches you, and where." />
      <SettingsSection
        title="Activity"
        actions={
          <div className="hidden gap-6 pe-1 text-xs font-medium text-muted-foreground @md/settings:flex">
            <span className="w-9 text-center">Email</span>
            <span className="w-9 text-center">Push</span>
          </div>
        }
      >
        {NOTIFICATION_EVENTS.map((event) => (
          <SettingsRow key={event.id} label={event.label} hint={event.hint}>
            <div className="flex gap-6">
              <Switch
                aria-label={`${event.label} by email`}
                checked={matrix[event.id]?.email ?? false}
                onCheckedChange={toggle(event.id, "email")}
              />
              <Switch
                aria-label={`${event.label} as a push notification`}
                checked={matrix[event.id]?.push ?? false}
                onCheckedChange={toggle(event.id, "push")}
              />
            </div>
          </SettingsRow>
        ))}
      </SettingsSection>
      <SettingsSection title="Quiet hours" note="Urgent mentions from your manager still come through.">
        <SettingsRow
          label="Pause push notifications at night"
          hint="From 20:00 to 08:00 in your time zone."
          htmlFor="notif-quiet"
        >
          <Switch id="notif-quiet" checked={quiet} onCheckedChange={setQuiet} />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}

function SecurityPanel({
  sessions: initial,
  onRevoke,
}: {
  sessions: SettingsSession[];
  onRevoke?: (id: string) => void;
}) {
  const [sessions, setSessions] = React.useState(initial);
  const [twoStep, setTwoStep] = React.useState(true);
  const revoke = (id: string) => {
    setSessions((s) => s.filter((x) => x.id !== id));
    onRevoke?.(id);
  };
  return (
    <>
      <SettingsHeader title="Security" description="Keep your account yours." />
      <SettingsSection title="Sign-in">
        <SettingsRow label="Password" hint="Last changed 4 months ago.">
          <Button variant="outline" size="sm">
            <KeyRound aria-hidden />
            Change password
          </Button>
        </SettingsRow>
        <SettingsRow
          label="Two-step verification"
          hint="A code from your authenticator app after your password."
          htmlFor="security-2fa"
          badge={twoStep ? <Badge>On</Badge> : <Badge variant="outline">Off</Badge>}
        >
          <Switch id="security-2fa" checked={twoStep} onCheckedChange={setTwoStep} />
        </SettingsRow>
        <SettingsRow label="Passkeys" hint="MacBook Pro Touch ID · added 3 Sep 2026.">
          <Button variant="outline" size="sm">
            <Fingerprint aria-hidden />
            Add a passkey
          </Button>
        </SettingsRow>
      </SettingsSection>
      <SettingsSection
        title="Active sessions"
        description="Devices signed in to your account."
        actions={
          sessions.some((s) => !s.current) ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                for (const s of sessions) if (!s.current) revoke(s.id);
              }}
            >
              Sign out others
            </Button>
          ) : null
        }
      >
        {sessions.map((s) => {
          const Icon = s.kind === "mobile" ? Smartphone : Laptop;
          return (
            <SettingsRow
              key={s.id}
              label={
                <span className="flex items-center gap-2">
                  <Icon aria-hidden className="size-4 text-muted-foreground" />
                  {s.device}
                </span>
              }
              badge={s.current ? <Badge variant="secondary">This device</Badge> : null}
              hint={`${s.place} · ${s.lastSeen}`}
            >
              {s.current ? null : (
                <Button variant="outline" size="sm" onClick={() => revoke(s.id)}>
                  Sign out
                </Button>
              )}
            </SettingsRow>
          );
        })}
      </SettingsSection>
    </>
  );
}

function BillingPanel({ invoices }: { invoices: SettingsInvoice[] }) {
  return (
    <>
      <SettingsHeader
        title="Billing"
        description="Halden workspace · billed monthly in euros."
        actions={
          <Button variant="outline" size="sm">
            Compare plans
          </Button>
        }
      />
      <SettingsSection title="Plan">
        <SettingsRow
          label={<span className="text-base">Team</span>}
          badge={<Badge>Current plan</Badge>}
          hint="€12 per seat per month · renews on 1 January 2027."
        >
          <Button size="sm">Upgrade to Business</Button>
        </SettingsRow>
        <SettingsRow label="Seats" hint="8 of 10 seats used." orientation="vertical">
          <Progress value={80} aria-label="Seats used" />
        </SettingsRow>
        <SettingsRow label="Storage" hint="31.4 GB of 100 GB." orientation="vertical">
          <Progress value={31} aria-label="Storage used" />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Payment method">
        <SettingsRow
          label={
            <span className="flex items-center gap-2">
              <CreditCard aria-hidden className="size-4 text-muted-foreground" />
              Visa ending in 4242
            </span>
          }
          hint="Expires 08/2028 · billing email finance@halden.io"
        >
          <Button variant="outline" size="sm">
            Update
          </Button>
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title="Invoices">
        {invoices.map((inv) => (
          <SettingsRow
            key={inv.id}
            label={<span className="font-mono text-xs">{inv.id}</span>}
            hint={`${inv.date} · ${inv.amount}`}
            badge={
              inv.status === "due" ? (
                <Badge variant="outline" className="border-warning/50 text-warning-ink">
                  Due 15 Dec
                </Badge>
              ) : (
                <Badge variant="secondary">Paid</Badge>
              )
            }
          >
            <Button variant="ghost" size="sm" aria-label={`Download ${inv.id}`}>
              <Download aria-hidden />
              PDF
            </Button>
          </SettingsRow>
        ))}
      </SettingsSection>
    </>
  );
}
