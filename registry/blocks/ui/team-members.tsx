"use client";

/**
 * TeamMembers — who is in the workspace and who was invited: seats left, search, the role of each
 * person in place, and one line to invite someone.
 *
 *   <TeamMembers seatLimit={12} planName="Business plan" />
 *
 * Your own data: `members` and `invites`, updated from the callbacks. `undefined` while they load.
 *
 *   <TeamMembers members={data?.members} invites={data?.invites} loading={!data} onRoleChange={save} />
 *
 * Props: `members`, `invites` (or `initialMembers`, `initialInvites`, read once, then kept here),
 * `seatLimit`, `planName`, `defaultTab`, `loading`, `error`, `onRetry`, `onInvite`, `onRoleChange`,
 * `onSuspendChange`, `onRemoveMember`, `onRevokeInvite`, `onResendInvite`.
 */
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { ConfirmDialog } from "@/registry/base/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Meter } from "@/registry/base/ui/meter";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Panel, PanelEmpty, PanelList, PanelRow, PanelState, PanelToolbar } from "@/registry/blocks/ui/panel";
import { Copy, Mail, MoreHorizontal, SearchX, Trash2, UserCheck, UserMinus } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";

export type TeamRole = "owner" | "admin" | "member" | "viewer";
export type TeamMemberStatus = "active" | "suspended";

export interface TeamMember {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: TeamRole;
  readonly status: TeamMemberStatus;
  readonly twoFactor: boolean;
  readonly lastActive: string;
  readonly currentUser?: boolean;
}

export interface TeamInvite {
  readonly id: string;
  readonly email: string;
  readonly role: Exclude<TeamRole, "owner">;
  readonly invitedBy: string;
  readonly sentAt: string;
  readonly expiresIn: string;
}

export interface TeamMembersProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** The members, from your data: a change goes out in the callbacks and shows once you pass it back. */
  readonly members?: readonly TeamMember[] | undefined;
  /** The invitations, from your data, in the same way. */
  readonly invites?: readonly TeamInvite[] | undefined;
  /** Members to start from, when the block keeps them itself. Read once. */
  readonly initialMembers?: readonly TeamMember[];
  readonly initialInvites?: readonly TeamInvite[];
  /** Seats of the plan: members and invitations fill them. Default `12`. */
  readonly seatLimit?: number;
  readonly planName?: string;
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly defaultTab?: "members" | "invites";
  /** Skeleton rows instead of the list. */
  readonly loading?: boolean;
  /** Said instead of the list, with a way to try again. */
  readonly error?: React.ReactNode;
  readonly onRetry?: () => void;
  readonly onInvite?: (invite: TeamInvite) => void;
  readonly onRoleChange?: (memberId: string, role: TeamRole) => void;
  readonly onSuspendChange?: (memberId: string, suspended: boolean) => void;
  readonly onRemoveMember?: (memberId: string) => void;
  readonly onRevokeInvite?: (inviteId: string) => void;
  readonly onResendInvite?: (inviteId: string) => void;
}

const ROLE_LABELS: Record<TeamRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

const DEFAULT_MEMBERS: readonly TeamMember[] = [
  {
    id: "m-1",
    name: "Camille Durand",
    email: "camille@halden.io",
    role: "owner",
    status: "active",
    twoFactor: true,
    lastActive: "now",
    currentUser: true,
  },
  {
    id: "m-2",
    name: "Inès Moreau",
    email: "ines@halden.io",
    role: "admin",
    status: "active",
    twoFactor: true,
    lastActive: "6m ago",
  },
  {
    id: "m-3",
    name: "Hugo Bernard",
    email: "hugo@halden.io",
    role: "member",
    status: "active",
    twoFactor: true,
    lastActive: "1h ago",
  },
  {
    id: "m-4",
    name: "Nadia Khelifi",
    email: "nadia@halden.io",
    role: "member",
    status: "active",
    twoFactor: false,
    lastActive: "3h ago",
  },
  {
    id: "m-5",
    name: "Tomasz Nowak",
    email: "tomasz@halden.io",
    role: "viewer",
    status: "active",
    twoFactor: true,
    lastActive: "yesterday",
  },
  {
    id: "m-6",
    name: "Elena Rossi",
    email: "elena@halden.io",
    role: "member",
    status: "suspended",
    twoFactor: false,
    lastActive: "14d ago",
  },
];

const DEFAULT_INVITES: readonly TeamInvite[] = [
  {
    id: "inv-1",
    email: "lucas.v@halden.io",
    role: "admin",
    invitedBy: "Camille Durand",
    sentAt: "2h ago",
    expiresIn: "in 6 days",
  },
  {
    id: "inv-2",
    email: "maya.chen@halden.io",
    role: "member",
    invitedBy: "Inès Moreau",
    sentAt: "3d ago",
    expiresIn: "in 2 days",
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}

const ROLES = Object.entries(ROLE_LABELS) as [TeamRole, string][];

export function TeamMembers({
  members: membersProp,
  invites: invitesProp,
  initialMembers = DEFAULT_MEMBERS,
  initialInvites = DEFAULT_INVITES,
  seatLimit = 12,
  planName = "Business plan",
  title = "Team",
  description,
  defaultTab = "members",
  loading,
  error,
  onRetry,
  onInvite,
  onRoleChange,
  onSuspendChange,
  onRemoveMember,
  onRevokeInvite,
  onResendInvite,
  effect = "inherit",
  ...props
}: TeamMembersProps) {
  const [ownMembers, setMembers] = React.useState<readonly TeamMember[]>(initialMembers);
  const [ownInvites, setInvites] = React.useState<readonly TeamInvite[]>(initialInvites);
  const members = membersProp ?? ownMembers;
  const invites = invitesProp ?? ownInvites;
  // Nothing to count before the lists are there.
  const known = !loading && !error;
  const [tab, setTab] = React.useState(defaultTab);
  const [query, setQuery] = React.useState("");
  const [leaving, setLeaving] = React.useState<TeamMember>();
  const [resent, setResent] = React.useState<ReadonlySet<string>>(new Set());
  const [fresh, setFresh] = React.useState<string>();

  const active = members.filter((member) => member.status === "active");
  const used = active.length + invites.length;
  const left = Math.max(0, seatLimit - used);
  const lastOwner = active.filter((member) => member.role === "owner").length <= 1;

  const needle = query.trim().toLowerCase();
  const matches = (...texts: string[]) => !needle || texts.some((text) => text.toLowerCase().includes(needle));
  const shownMembers = members.filter((member) => matches(member.name, member.email, ROLE_LABELS[member.role]));
  const shownInvites = invites.filter((invite) => matches(invite.email, ROLE_LABELS[invite.role]));
  const nothing = tab === "members" ? shownMembers.length === 0 : shownInvites.length === 0;

  /** Sends the invitation, or says why not. */
  const invite = (email: string, role: TeamInvite["role"]): string | undefined => {
    if (!EMAIL_RE.test(email)) return "Enter a full email address.";
    if (members.some((member) => member.email.toLowerCase() === email)) return "This person is already in the team.";
    if (invites.some((other) => other.email.toLowerCase() === email)) return "This person is already invited.";
    if (left === 0) return `All ${seatLimit} seats are taken. Cancel an invitation or change the plan.`;
    const created: TeamInvite = {
      id: `inv-${Date.now()}`,
      email,
      role,
      invitedBy: members.find((member) => member.currentUser)?.name ?? "you",
      sentAt: "just now",
      expiresIn: "in 7 days",
    };
    setInvites((all) => [created, ...all]);
    setFresh(created.id);
    setTab("invites");
    setQuery("");
    onInvite?.(created);
    return undefined;
  };

  return (
    <Panel
      data-slot="team-members"
      title={title}
      description={description}
      effect={effect}
      action={
        <div data-slot="team-seats" className="w-full space-y-1.5 @lg/panel:w-52">
          <div className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground tabular-nums">
            <span>{planName}</span>
            <span>{known ? `${used} of ${seatLimit} seats` : `${seatLimit} seats`}</span>
          </div>
          <Meter
            size="sm"
            value={known ? used : 0}
            max={seatLimit}
            tone={!known ? "default" : left === 0 ? "destructive" : left <= 1 ? "warning" : "default"}
            aria-label="Seats"
            getValueLabel={() => (known ? `${used} of ${seatLimit} seats taken` : `${seatLimit} seats`)}
          />
        </div>
      }
      {...props}
    >
      <InviteForm onInvite={invite} />
      <PanelToolbar className="border-t border-line pt-4">
        <SegmentedControl
          label="List"
          options={[
            { value: "members", label: known ? `Members ${members.length}` : "Members" },
            { value: "invites", label: known ? `Invited ${invites.length}` : "Invited" },
          ]}
          value={tab}
          onValueChange={setTab}
        />
        <SearchInput
          size="sm"
          value={query}
          onValueChange={setQuery}
          placeholder="Name, email or role"
          aria-label="Search the team"
          className="@lg/panel:w-56"
        />
      </PanelToolbar>

      <PanelState loading={loading} error={error} onRetry={onRetry}>
        {nothing ? (
          needle ? (
            <PanelEmpty
              icon={<SearchX />}
              title="Nobody matches"
              action={
                <Button type="button" size="sm" variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <PanelEmpty
              icon={<Mail />}
              title={tab === "members" ? "Nobody here yet" : "No invitation waiting"}
              description={
                tab === "members" ? "People show here once they join." : "People you invite show here until they join."
              }
            />
          )
        ) : tab === "members" ? (
          <PanelList key="members">
            {shownMembers.map((member) => {
              const locked = member.role === "owner" && lastOwner;
              const suspended = member.status === "suspended";
              return (
                <PanelRow
                  key={member.id}
                  data-slot="team-member-row"
                  quiet={suspended}
                  leading={
                    <Avatar>
                      <AvatarFallback>{initialsOf(member.name)}</AvatarFallback>
                    </Avatar>
                  }
                  title={member.name}
                  badge={
                    suspended ? (
                      <Badge variant="outline">Suspended</Badge>
                    ) : member.currentUser ? (
                      <Badge variant="secondary">You</Badge>
                    ) : member.twoFactor ? null : (
                      <Badge variant="outline" className="@max-md/panel:hidden">
                        No 2FA
                      </Badge>
                    )
                  }
                  description={member.email}
                  aside={<span className="@max-lg/panel:hidden">Active {member.lastActive}</span>}
                  actions={
                    <>
                      <Select
                        value={member.role}
                        disabled={locked}
                        onValueChange={(role) => {
                          setMembers((all) =>
                            all.map((other) => (other.id === member.id ? { ...other, role: role as TeamRole } : other)),
                          );
                          onRoleChange?.(member.id, role as TeamRole);
                        }}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label={`Role of ${member.name}`}
                          className="w-24 gap-1 px-2.5 text-xs md:text-xs"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end">
                          {ROLES.map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="ghost" size="icon-sm" aria-label={`More for ${member.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(member.email)}>
                            <Copy />
                            Copy email
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={locked}
                            onSelect={() => {
                              setMembers((all) =>
                                all.map((other) =>
                                  other.id === member.id
                                    ? { ...other, status: suspended ? "active" : "suspended" }
                                    : other,
                                ),
                              );
                              onSuspendChange?.(member.id, !suspended);
                            }}
                          >
                            {suspended ? <UserCheck /> : <UserMinus />}
                            {suspended ? "Give access back" : "Suspend"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            disabled={locked || member.currentUser}
                            onSelect={() => setLeaving(member)}
                          >
                            <Trash2 />
                            Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  }
                />
              );
            })}
          </PanelList>
        ) : (
          <PanelList key="invites">
            {shownInvites.map((entry) => (
              <PanelRow
                key={entry.id}
                data-slot="team-invite-row"
                highlighted={fresh === entry.id}
                leading={
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Mail className="size-4" />
                  </span>
                }
                title={entry.email}
                description={`${ROLE_LABELS[entry.role]}, invited ${entry.sentAt} by ${entry.invitedBy}`}
                aside={<span className="@max-lg/panel:hidden">Expires {entry.expiresIn}</span>}
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resent.has(entry.id)}
                      onClick={() => {
                        setResent((all) => new Set(all).add(entry.id));
                        onResendInvite?.(entry.id);
                      }}
                    >
                      {resent.has(entry.id) ? "Sent" : "Resend"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Cancel the invitation of ${entry.email}`}
                      onClick={() => {
                        setInvites((all) => all.filter((other) => other.id !== entry.id));
                        onRevokeInvite?.(entry.id);
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </>
                }
              />
            ))}
          </PanelList>
        )}
      </PanelState>

      <ConfirmDialog
        open={leaving !== undefined}
        onOpenChange={(open) => {
          if (!open) setLeaving(undefined);
        }}
        tone="danger"
        title={`Remove ${leaving?.name ?? ""}?`}
        description="They lose access now. What they made stays in the workspace."
        confirmLabel="Remove"
        onConfirm={() => {
          if (!leaving) return;
          setMembers((all) => all.filter((member) => member.id !== leaving.id));
          onRemoveMember?.(leaving.id);
        }}
      />
    </Panel>
  );
}

function InviteForm({ onInvite }: { onInvite: (email: string, role: TeamInvite["role"]) => string | undefined }) {
  const id = React.useId();
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<TeamInvite["role"]>("member");
  const [message, setMessage] = React.useState<{ tone: "error" | "done"; text: string }>();

  return (
    <form
      noValidate
      data-slot="team-invite"
      className="px-4 pb-4 @lg/panel:px-5"
      onSubmit={(event) => {
        event.preventDefault();
        const address = email.trim().toLowerCase();
        const problem = onInvite(address, role);
        setMessage(
          problem ? { tone: "error", text: problem } : { tone: "done", text: `Invitation sent to ${address}.` },
        );
        if (!problem) setEmail("");
      }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 @lg/panel:grid-cols-[minmax(0,1fr)_8rem_auto]">
        <Input
          type="email"
          aria-label="Email of the person to invite"
          aria-invalid={message?.tone === "error" || undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          placeholder="name@company.com"
          className="col-span-2 @lg/panel:col-span-1"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setMessage(undefined);
          }}
        />
        <Select value={role} onValueChange={(value) => setRole(value as TeamInvite["role"])}>
          <SelectTrigger aria-label="Role" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.filter(([value]) => value !== "owner").map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit">Invite</Button>
      </div>
      <p
        id={`${id}-message`}
        role={message?.tone === "error" ? "alert" : "status"}
        className={message?.tone === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
      >
        {message ? <span className="block pt-2">{message.text}</span> : null}
      </p>
    </form>
  );
}
