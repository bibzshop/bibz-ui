"use client";
/**
 * Table users — a workspace members table: avatar and email, role and status
 * filters, search, inline role edit, selection with bulk actions (suspend,
 * resend invites, remove). The fixtures at the top are the only data; pass
 * yours through `users` and wire the callbacks to your API. `locale` writes the dates.
 *
 *   <TableUsers users={members} onRoleChange={(id, role) => api.setRole(id, role)} />
 */
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { personInitials, personTone } from "@/registry/blocks/lib/person-tone";
import { Ban, Send, UserPlus } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { DataTable, type DataTableVariant } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";

// ── Data ────────────────────────────────────────────────────────────────────

export type MemberRole = "owner" | "admin" | "member" | "viewer";
export type MemberStatus = "active" | "invited" | "suspended";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  /** ISO datetime; empty for an invite never accepted. */
  lastSeen: string;
  twoFactor: boolean;
}

const FIRST = [
  "Ana",
  "Tom",
  "Mei",
  "Sam",
  "Lea",
  "Omar",
  "Iris",
  "Jonas",
  "Clara",
  "Erik",
  "Priya",
  "Marc",
  "Hana",
  "Lucy",
];
const LAST = [
  "Ruiz",
  "Becker",
  "Lin",
  "Okafor",
  "Martin",
  "Haddad",
  "Novak",
  "Weber",
  "Diaz",
  "Lund",
  "Nair",
  "Dubois",
];
const ROLES: MemberRole[] = ["admin", "member", "member", "member", "viewer", "member"];
const STATUSES: MemberStatus[] = ["active", "active", "active", "invited", "active", "suspended", "active"];

const MEMBERS: Member[] = Array.from({ length: 48 }, (_, i) => {
  const first = FIRST[i % FIRST.length]!;
  const last = LAST[(i * 5) % LAST.length]!;
  const status = i === 0 ? "active" : STATUSES[(i * 3) % STATUSES.length]!;
  return {
    id: `u${i + 1}`,
    name: `${first} ${last}`,
    email: `${first}.${last}@northwind.dev`.toLowerCase(),
    role: i === 0 ? "owner" : ROLES[i % ROLES.length]!,
    status,
    lastSeen: status === "invited" ? "" : new Date(Date.UTC(2026, 11, 8 - ((i * 7) % 40), 8 + (i % 9))).toISOString(),
    twoFactor: status !== "invited" && i % 4 !== 1,
  };
});

// ── Presentation ────────────────────────────────────────────────────────────

const profile = defineGrid<Member>({
  id: "members",
  columns: {
    name: { type: "text", label: "Member", sort: true, search: true, hideable: false, width: 260 },
    email: { type: "text", label: "Email", search: true, hidden: true },
    role: {
      type: "enum",
      label: "Role",
      sort: true,
      filter: "multi",
      edit: true,
      options: [
        { value: "owner", label: "Owner", color: "violet" },
        { value: "admin", label: "Admin", color: "blue" },
        { value: "member", label: "Member", color: "grey" },
        { value: "viewer", label: "Viewer", color: "sky" },
      ],
    },
    status: {
      type: "enum",
      label: "Status",
      sort: true,
      filter: "multi",
      options: [
        { value: "active", label: "Active", color: "green" },
        { value: "invited", label: "Invited", color: "amber" },
        { value: "suspended", label: "Suspended", color: "red" },
      ],
    },
    lastSeen: { type: "date", label: "Last seen", sort: true },
    twoFactor: { type: "boolean", label: "2FA", align: "center", width: 70 },
  },
  ops: { update: true, delete: true },
  defaultSort: { id: "name", desc: false },
  pageSize: 10,
});

export interface TableUsersProps {
  users?: Member[];
  onRoleChange?: (id: string, role: MemberRole) => Promise<void>;
  onRemove?: (ids: string[]) => Promise<void>;
  onInvite?: () => void;
  onResendInvite?: (ids: string[]) => void;
  onSuspend?: (ids: string[]) => void;
  /** The members are on their way: skeleton rows. */
  loading?: boolean;
  /** Dates and numbers. Default `"en-US"`. */
  locale?: string;
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableUsers({
  users = MEMBERS,
  onRoleChange,
  onRemove,
  onInvite,
  onResendInvite,
  onSuspend,
  loading = false,
  locale = "en-US",
  variant = "default",
  effect = "inherit",
  className,
}: TableUsersProps) {
  const [rows, setRows] = React.useState(users);
  const setStatus = (ids: string[], status: MemberStatus) =>
    setRows((all) => all.map((u) => (ids.includes(u.id) && u.role !== "owner" ? { ...u, status } : u)));
  return (
    <DataTable
      profile={profile}
      data={rows}
      searchable
      selectable
      enableColumnVisibility
      enableRowColor={false}
      loading={loading}
      locale={locale}
      label="Members"
      variant={variant}
      effect={effect}
      // On a phone the filters and the actions share their lines.
      className={cn(
        "max-sm:[&_[data-slot=data-table-toolbar]]:justify-start max-sm:[&_[data-slot=data-table-toolbar]>div]:contents",
        className,
      )}
      labels={{ search: "Search members…", empty: "No members yet." }}
      actions={
        <Button size="sm" onClick={onInvite}>
          <UserPlus /> Invite
        </Button>
      }
      overrides={{
        cell: {
          name: (u) => (
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar className="size-7">
                <AvatarFallback className={cn("text-2xs", u.status === "active" && personTone(u.name))}>
                  {personInitials(u.name)}
                </AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{u.name}</span>
                <span className="truncate text-xs text-muted-foreground">{u.email}</span>
              </span>
            </span>
          ),
        },
      }}
      onUpdate={async (id, field, value) => {
        if (field === "role") await onRoleChange?.(id, value as MemberRole);
        setRows((all) => all.map((u) => (u.id === id ? { ...u, [field]: value } : u)));
      }}
      onDelete={async (ids) => {
        await onRemove?.(ids);
        setRows((all) => all.filter((u) => !ids.includes(u.id) || u.role === "owner"));
      }}
      bulkActions={(ids, clear) => (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onResendInvite?.(ids.filter((id) => rows.find((u) => u.id === id)?.status === "invited"));
              clear();
            }}
          >
            <Send /> Resend invite
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onSuspend?.(ids);
              setStatus(ids, "suspended");
              clear();
            }}
          >
            <Ban /> Suspend
          </Button>
        </>
      )}
    />
  );
}
