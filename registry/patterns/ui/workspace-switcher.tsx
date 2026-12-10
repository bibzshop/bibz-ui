"use client";

/**
 * Workspace switcher — the dropdown at the top of a sidebar that says which
 * organisation or space you are in, lists the others (with ⌘1…⌘9), shows
 * pending invitations with Join and Decline, and creates a new one in a
 * dialog. Adapted from Myne's `components/shell/org-switcher.tsx`: the auth
 * client, the API hooks and the reload are gone; the list, the active id and
 * every action come in as props.
 *
 *   <WorkspaceSwitcher workspaces={spaces} value={activeId} onValueChange={switchTo}
 *     invitations={invites} onAnswerInvitation={(id, accept) => …}
 *     onCreate={async (name) => (await api.create(name)).id} />
 *
 * Props: `workspaces` (`id`, `name`, `kind` personal | team, `plan`, `logo`),
 * `value` / `defaultValue` / `onValueChange`, `invitations` (`id`, `name`,
 * `from`, `role`) + `onAnswerInvitation(id, accept)`, `onCreate(name)` (may
 * return an error message; hides the item when absent), `trigger` ("row" |
 * "compact" | your element), `labels`. Also exported: `WorkspaceLogo`.
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { Spinner } from "@/registry/base/ui/spinner";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Check, ChevronsUpDown, MailPlus, Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface Workspace {
  id: string;
  name: string;
  kind?: "personal" | "team";
  /** A short line under the name: "Team plan · 12 members". */
  plan?: string;
  /** A logo node; the initials stand in without one. */
  logo?: React.ReactNode;
}

export interface WorkspaceInvitation {
  id: string;
  name: string;
  /** Who invited you. */
  from?: string;
  role?: string;
}

export interface WorkspaceSwitcherLabels {
  trigger: string;
  workspaces: string;
  personal: string;
  team: string;
  invitations: string;
  invitedBy: (from: string, role?: string) => string;
  join: string;
  decline: string;
  create: string;
  createTitle: string;
  createDescription: string;
  name: string;
  namePlaceholder: string;
  url: (slug: string) => string;
  cancel: string;
  confirm: string;
  creating: string;
}

export const WORKSPACE_SWITCHER_LABELS: WorkspaceSwitcherLabels = {
  trigger: "Switch workspace",
  workspaces: "Workspaces",
  personal: "Personal space",
  team: "Team workspace",
  invitations: "Invitations",
  invitedBy: (from, role) => `${from} invited you${role ? ` as ${role}` : ""}`,
  join: "Join",
  decline: "Decline",
  create: "Create workspace",
  createTitle: "Create a workspace",
  createDescription: "A separate space with its own members, pages and billing. You’ll switch to it right away.",
  name: "Name",
  namePlaceholder: "Halden Research",
  url: (slug) => `fieldnote.app/${slug}`,
  cancel: "Cancel",
  confirm: "Create",
  creating: "Creating…",
};

const slugify = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** A workspace's tile: its logo, or its initials on the accent. */
function WorkspaceLogo({
  workspace,
  className,
  ...props
}: React.ComponentProps<"span"> & { workspace: Pick<Workspace, "name" | "logo"> }) {
  return (
    <span
      data-slot="workspace-logo"
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-(--button-radius) bg-primary text-xs font-semibold text-primary-foreground [&_svg]:size-4",
        className,
      )}
      {...props}
    >
      {workspace.logo ?? initials(workspace.name)}
    </span>
  );
}

export interface WorkspaceSwitcherProps {
  workspaces: Workspace[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  invitations?: WorkspaceInvitation[];
  onAnswerInvitation?: (id: string, accept: boolean) => unknown;
  /** Creates a workspace; return an error message to keep the dialog open with it. */
  onCreate?: (name: string) => unknown;
  /** "row" (default: logo, name and plan, for a sidebar header), "compact" (logo and name, for a top bar), or your element. */
  trigger?: "row" | "compact" | React.ReactElement;
  labels?: Partial<WorkspaceSwitcherLabels>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

function WorkspaceSwitcher({
  workspaces,
  value,
  defaultValue,
  onValueChange,
  invitations = [],
  onAnswerInvitation,
  onCreate,
  trigger = "row",
  labels: labelsProp,
  open,
  onOpenChange,
  effect,
  className,
}: WorkspaceSwitcherProps) {
  const l = { ...WORKSPACE_SWITCHER_LABELS, ...labelsProp };
  const [active, setActive] = useControllableState({
    value,
    defaultValue: defaultValue ?? workspaces[0]?.id ?? "",
    onChange: onValueChange,
  });
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [answering, setAnswering] = React.useState<string | null>(null);
  const current = workspaces.find((w) => w.id === active) ?? workspaces[0];

  // ⌘1…⌘9 switch, as in the menu's shortcuts.
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      const n = Number(event.key);
      const target = n >= 1 && n <= 9 ? workspaces[n - 1] : undefined;
      if (!target) return;
      event.preventDefault();
      setActive(target.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [workspaces, setActive]);

  if (!current) return null;
  const kindLabel = (w: Workspace) => w.plan ?? (w.kind === "personal" ? l.personal : l.team);

  let triggerNode: React.ReactElement;
  if (trigger === "row" || trigger === "compact") {
    triggerNode = (
      <button
        type="button"
        data-slot="workspace-switcher-trigger"
        aria-label={`${l.trigger}: ${current.name}`}
        {...effectProps(effect)}
        className={cn(
          "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-(--nav-radius) text-start text-sm outline-none transition-colors duration-fast ease-standard hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-accent",
          trigger === "row"
            ? "w-full p-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0"
            : "h-9 px-1.5",
          effectClass(effect),
          className,
        )}
      >
        <WorkspaceLogo
          workspace={current}
          className={trigger === "compact" ? "size-6" : "group-data-[collapsible=icon]:size-8"}
        />
        <span className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-semibold">{current.name}</span>
          {trigger === "row" ? (
            <span className="truncate text-xs text-muted-foreground">{kindLabel(current)}</span>
          ) : null}
        </span>
        {invitations.length > 0 ? (
          <span
            role="img"
            aria-label={`${invitations.length} ${l.invitations.toLowerCase()}`}
            className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-medium text-primary-foreground tabular-nums group-data-[collapsible=icon]:hidden"
          >
            {invitations.length}
          </span>
        ) : null}
        <ChevronsUpDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
        />
      </button>
    );
  } else {
    triggerNode = trigger;
  }

  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>{triggerNode}</DropdownMenuTrigger>
        <DropdownMenuContent data-slot="workspace-switcher-content" align="start" effect={effect} className="w-72">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{l.workspaces}</DropdownMenuLabel>
          {workspaces.map((w, i) => (
            <DropdownMenuItem key={w.id} onSelect={() => setActive(w.id)} className="gap-2.5">
              <WorkspaceLogo workspace={w} className="size-7" />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate">{w.name}</span>
                <span className="truncate text-xs text-muted-foreground">{kindLabel(w)}</span>
              </span>
              {w.id === current.id ? <Check aria-label="Current" className="text-primary" /> : null}
              {i < 9 ? <DropdownMenuShortcut>⌘{i + 1}</DropdownMenuShortcut> : null}
            </DropdownMenuItem>
          ))}

          {invitations.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                {l.invitations}
              </DropdownMenuLabel>
              {invitations.map((inv) => (
                // Not a menu item: its two buttons must not close the menu.
                <div
                  key={inv.id}
                  data-slot="workspace-invitation"
                  className="flex gap-2.5 px-2 py-1.5"
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <MailPlus aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{inv.name}</p>
                    {inv.from ? (
                      <p className="truncate text-xs text-muted-foreground">{l.invitedBy(inv.from, inv.role)}</p>
                    ) : null}
                    <div className="mt-1.5 flex gap-1.5">
                      <Button
                        size="xs"
                        disabled={answering === inv.id}
                        onClick={async () => {
                          setAnswering(inv.id);
                          try {
                            await onAnswerInvitation?.(inv.id, true);
                          } finally {
                            setAnswering(null);
                          }
                        }}
                      >
                        {l.join}
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={answering === inv.id}
                        onClick={async () => {
                          setAnswering(inv.id);
                          try {
                            await onAnswerInvitation?.(inv.id, false);
                          } finally {
                            setAnswering(null);
                          }
                        }}
                      >
                        {l.decline}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          ) : null}

          {onCreate ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setDialogOpen(true)}>
                <Plus aria-hidden />
                {l.create}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {onCreate ? (
        <CreateWorkspaceDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onCreate={onCreate}
          labels={l}
          effect={effect}
        />
      ) : null}
    </>
  );
}

function CreateWorkspaceDialog({
  open,
  onOpenChange,
  onCreate,
  labels: l,
  effect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string) => unknown;
  labels: WorkspaceSwitcherLabels;
  effect?: EffectProp;
}) {
  const id = React.useId();
  const [name, setName] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const close = (next: boolean) => {
    if (!next) {
      setName("");
      setError(null);
      setBusy(false);
    }
    onOpenChange(next);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const answer = await onCreate(trimmed);
      if (typeof answer === "string") setError(answer);
      else close(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent data-slot="workspace-create-dialog" effect={effect} className="sm:max-w-md">
        <form onSubmit={(e) => void submit(e)} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{l.createTitle}</DialogTitle>
            <DialogDescription>{l.createDescription}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={`${id}-name`}>{l.name}</Label>
            <Input
              id={`${id}-name`}
              value={name}
              autoFocus
              placeholder={l.namePlaceholder}
              aria-invalid={error ? true : undefined}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">{l.url(slugify(name) || slugify(l.namePlaceholder))}</p>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => close(false)} disabled={busy}>
              {l.cancel}
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? <Spinner /> : null}
              {busy ? l.creating : l.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { WorkspaceSwitcher, WorkspaceLogo };
