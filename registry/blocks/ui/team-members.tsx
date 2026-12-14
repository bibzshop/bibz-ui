"use client";

/**
 * TeamMembers — a workspace team roster inspired by Hairline UI: live seat
 * allocation meter (`DotMeter`), `Members` / `Pending invites` tabs, search and
 * role filter, inline role switcher (`Owner`, `Admin`, `Member`, `Viewer`),
 * status badges, inline invite form with validation, and resend/revoke actions.
 *
 *   <TeamMembers seatLimit={12} planName="Business" />
 */
import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { Input } from "@/registry/base/ui/input";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Filter,
  Mail,
  MoreHorizontal,
  RefreshCw,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DotMeter, DotMeterGrid, DotMeterHeader, DotMeterReadout } from "@/registry/fx/ui/dot-meter";

// ── Types ────────────────────────────────────────────────────────────────────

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
  readonly initialMembers?: readonly TeamMember[];
  readonly initialInvites?: readonly TeamInvite[];
  /** Total billable seat quota on the current plan. Default `12`. */
  readonly seatLimit?: number;
  readonly planName?: string;
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly defaultTab?: "members" | "invites";
  /** Enable staggered grain-pour animation on the seat allocation DotMeter. */
  readonly animatedMeter?: boolean;
  readonly onInvite?: (invite: TeamInvite) => void;
  readonly onRoleChange?: (memberId: string, role: TeamRole) => void;
  readonly onRemoveMember?: (memberId: string) => void;
  readonly onRevokeInvite?: (inviteId: string) => void;
  readonly onResendInvite?: (inviteId: string) => void;
}

// ── Fixtures & Constants ─────────────────────────────────────────────────────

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
    lastActive: "Online now",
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
    lastActive: "Yesterday",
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
    expiresIn: "6 days left",
  },
  {
    id: "inv-2",
    email: "maya.chen@halden.io",
    role: "member",
    invitedBy: "Inès Moreau",
    sentAt: "3d ago",
    expiresIn: "2 days left",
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

// ── Component ────────────────────────────────────────────────────────────────

export function TeamMembers({
  initialMembers = DEFAULT_MEMBERS,
  initialInvites = DEFAULT_INVITES,
  seatLimit = 12,
  planName = "Business plan",
  title = "Team & Access",
  description = "Manage workspace seats, assign granular roles, and track pending email invitations.",
  defaultTab = "members",
  animatedMeter: animatedMeterProp,
  onInvite,
  onRoleChange,
  onRemoveMember,
  onRevokeInvite,
  onResendInvite,
  effect = "inherit",
  className,
  ...props
}: TeamMembersProps) {
  const animatedMeter =
    animatedMeterProp ?? !(typeof navigator !== "undefined" && /HappyDOM/i.test(navigator.userAgent));

  const [members, setMembers] = React.useState<TeamMember[]>(() => [...initialMembers]);
  const [invites, setInvites] = React.useState<TeamInvite[]>(() => [...initialInvites]);
  const [tab, setTab] = React.useState<"members" | "invites">(defaultTab);
  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("all");

  // Invite form state
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<Exclude<TeamRole, "owner">>("member");
  const [inviteError, setInviteError] = React.useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = React.useState<string | null>(null);
  const [resentIds, setResentIds] = React.useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const activeMemberCount = React.useMemo(() => members.filter((m) => m.status === "active").length, [members]);
  const allocatedSeats = activeMemberCount + invites.length;
  const ownerCount = React.useMemo(
    () => members.filter((m) => m.role === "owner" && m.status === "active").length,
    [members],
  );

  const filteredMembers = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
    });
  }, [members, query, roleFilter]);

  const filteredInvites = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return invites.filter((inv) => {
      if (roleFilter !== "all" && inv.role !== roleFilter) return false;
      if (!q) return true;
      return inv.email.toLowerCase().includes(q) || inv.invitedBy.toLowerCase().includes(q);
    });
  }, [invites, query, roleFilter]);

  const handleRoleChange = (memberId: string, nextRole: TeamRole) => {
    setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)));
    onRoleChange?.(memberId, nextRole);
  };

  const handleToggleSuspend = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status: m.status === "suspended" ? "active" : "suspended" } : m)),
    );
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    onRemoveMember?.(memberId);
  };

  const handleCopyEmail = (id: string, email: string) => {
    navigator.clipboard?.writeText(email).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
  };

  const handleInviteSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInviteSuccess(null);
    const cleaned = inviteEmail.trim().toLowerCase();

    if (!cleaned || !EMAIL_RE.test(cleaned)) {
      setInviteError("Enter a valid work email address.");
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === cleaned)) {
      setInviteError(`${cleaned} is already a member of this workspace.`);
      return;
    }
    if (invites.some((i) => i.email.toLowerCase() === cleaned)) {
      setInviteError(`An invitation is already pending for ${cleaned}.`);
      return;
    }
    if (allocatedSeats >= seatLimit) {
      setInviteError(`Seat limit reached (${seatLimit}/${seatLimit}). Revoke an invite or upgrade your plan.`);
      return;
    }

    const created: TeamInvite = {
      id: `inv-${Date.now()}`,
      email: cleaned,
      role: inviteRole,
      invitedBy: "Camille Durand",
      sentAt: "Just now",
      expiresIn: "7 days left",
    };

    setInvites((prev) => [created, ...prev]);
    setInviteEmail("");
    setInviteError(null);
    setInviteSuccess(`Invitation sent to ${cleaned} as ${ROLE_LABELS[inviteRole]}.`);
    onInvite?.(created);
  };

  const handleResend = (inviteId: string) => {
    setResentIds((prev) => ({ ...prev, [inviteId]: true }));
    setInvites((prev) => prev.map((inv) => (inv.id === inviteId ? { ...inv, sentAt: "Just now" } : inv)));
    onResendInvite?.(inviteId);
  };

  const handleRevoke = (inviteId: string) => {
    setInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
    onRevokeInvite?.(inviteId);
  };

  return (
    <section
      data-slot="team-members"
      {...effectProps(effect)}
      className={cn("@container/team mx-auto flex w-full max-w-5xl flex-col gap-5", effectClass(effect), className)}
      {...props}
    >
      {/* ── Top Header + Seat Allocation Meter ────────────────────────── */}
      <div className="grid gap-4 @3xl/team:grid-cols-[minmax(0,1fr)_21rem] @3xl/team:items-stretch">
        <Card className="justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <Users className="size-3.5" />
              Workspace directory
            </div>
            <CardTitle className="type-display text-xl">{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
          <CardContent className="pt-2">
            {/* Inline Invite Form */}
            <form onSubmit={handleInviteSubmit} noValidate className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="email"
                    aria-label="Teammate email address"
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError(null);
                      if (inviteSuccess) setInviteSuccess(null);
                    }}
                    aria-invalid={inviteError !== null}
                    className="pl-8"
                  />
                </div>
                <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as Exclude<TeamRole, "owner">)}>
                  <SelectTrigger aria-label="Role for invited teammate" className="w-full sm:w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="submit" className="shrink-0">
                  <UserPlus className="size-4" />
                  Send invite
                </Button>
              </div>

              {inviteError && (
                <p role="alert" className="m-0 flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  {inviteError}
                </p>
              )}
              {inviteSuccess && (
                <p role="status" className="m-0 flex items-center gap-1.5 text-xs text-success">
                  <Check className="size-3.5 shrink-0" />
                  {inviteSuccess}
                </p>
              )}
            </form>
          </CardContent>
        </Card>

        {/* DotMeter Seat Quota */}
        <DotMeter
          value={allocatedSeats}
          max={seatLimit}
          tone="auto"
          label="Seat allocation"
          detail={`${activeMemberCount} active · ${invites.length} pending · ${Math.max(0, seatLimit - allocatedSeats)} available`}
          columns={20}
          rows={3}
          size="sm"
          animated={animatedMeter}
        >
          <DotMeterHeader
            title={
              <span className="inline-flex items-center gap-1.5">
                <span>Seat allocation</span>
                <Badge variant="outline" className="text-[10px]">
                  {planName}
                </Badge>
              </span>
            }
          />
          <DotMeterGrid />
          <DotMeterReadout />
        </DotMeter>
      </div>

      {/* ── Roster Panel: Tabs + Search/Role Filter + Rows ────────────── */}
      <Card className="gap-0 overflow-hidden py-0">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "members" | "invites")} className="gap-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-sunken/50 surface-sunken px-4 py-3">
            <TabsList>
              <TabsTrigger value="members" className="gap-1.5">
                <UserCheck className="size-3.5" />
                <span>Members</span>
                <Badge variant="secondary" className="h-4 min-w-4 px-1 font-mono text-[10px] tabular-nums">
                  {members.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="invites" className="gap-1.5">
                <Send className="size-3.5" />
                <span>Pending invites</span>
                <Badge variant="secondary" className="h-4 min-w-4 px-1 font-mono text-[10px] tabular-nums">
                  {invites.length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                aria-label="Search team roster"
                placeholder="Search name or email…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full sm:w-56"
              />
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger size="sm" aria-label="Filter by role" className="w-36">
                  <Filter className="size-3.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All roles</SelectItem>
                  <SelectItem value="owner">Owner</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Members List */}
          <TabsContent value="members" className="m-0">
            {filteredMembers.length === 0 ? (
              <Empty className="py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Users />
                  </EmptyMedia>
                  <EmptyTitle>No members found</EmptyTitle>
                  <EmptyDescription>Try adjusting your search query or role filter.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="m-0 divide-y divide-line p-0 list-none">
                {filteredMembers.map((member) => {
                  const isSoleOwner = member.role === "owner" && ownerCount <= 1;
                  return (
                    <li
                      key={member.id}
                      data-slot="team-member-row"
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-accent/35"
                    >
                      <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1">
                        <Avatar size="default">
                          <AvatarFallback>{initialsOf(member.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">{member.name}</span>
                            {member.currentUser && (
                              <Badge variant="outline" className="text-[10px]">
                                You
                              </Badge>
                            )}
                            {member.status === "suspended" ? (
                              <Badge variant="destructive" className="text-[10px]">
                                Suspended
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="border-success/30 bg-success/10 text-[10px] text-success"
                              >
                                Active
                              </Badge>
                            )}
                            {member.twoFactor && (
                              <span
                                title="Two-factor authentication enabled"
                                className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground"
                              >
                                <ShieldCheck className="size-3.5 text-success" />
                                <span className="sr-only">2FA enabled</span>
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground">
                            <span className="truncate">{member.email}</span>
                            <span aria-hidden>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" />
                              {member.lastActive}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Select
                          value={member.role}
                          disabled={isSoleOwner}
                          onValueChange={(v) => handleRoleChange(member.id, v as TeamRole)}
                        >
                          <SelectTrigger size="sm" aria-label={`Role for ${member.name}`} className="w-32 text-xs">
                            <Shield className="size-3 text-muted-foreground" />
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="owner">Owner</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="viewer">Viewer</SelectItem>
                          </SelectContent>
                        </Select>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${member.name}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => handleCopyEmail(member.id, member.email)}>
                              {copiedId === member.id ? <Check /> : <Copy />}
                              {copiedId === member.id ? "Email copied" : "Copy email"}
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={isSoleOwner} onSelect={() => handleToggleSuspend(member.id)}>
                              <UserMinus />
                              {member.status === "suspended" ? "Reactivate member" : "Suspend member"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={isSoleOwner || member.currentUser}
                              onSelect={() => handleRemoveMember(member.id)}
                            >
                              <Trash2 />
                              Remove from workspace
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>

          {/* Pending Invites List */}
          <TabsContent value="invites" className="m-0">
            {filteredInvites.length === 0 ? (
              <Empty className="py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Mail />
                  </EmptyMedia>
                  <EmptyTitle>No pending invitations</EmptyTitle>
                  <EmptyDescription>Use the invite form above to add teammates to this workspace.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="m-0 divide-y divide-line p-0 list-none">
                {filteredInvites.map((invite) => {
                  const resent = Boolean(resentIds[invite.id]);
                  return (
                    <li
                      key={invite.id}
                      data-slot="team-invite-row"
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-accent/35"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-line-strong bg-surface-sunken surface-sunken text-muted-foreground">
                          <Mail className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-foreground">{invite.email}</span>
                            <Badge variant="secondary" className="text-[10px]">
                              {ROLE_LABELS[invite.role]}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="border-warning/30 bg-warning/10 text-[10px] text-warning-ink dark:text-warning"
                            >
                              Pending
                            </Badge>
                          </div>
                          <p className="m-0 text-xs text-muted-foreground">
                            Invited by {invite.invitedBy} · {invite.sentAt} · {invite.expiresIn}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button type="button" variant="outline" size="xs" onClick={() => handleResend(invite.id)}>
                          {resent ? <Check className="size-3 text-success" /> : <RefreshCw className="size-3" />}
                          {resent ? "Resent" : "Resend"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleRevoke(invite.id)}
                        >
                          <Trash2 className="size-3" />
                          Revoke
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      </Card>
    </section>
  );
}
