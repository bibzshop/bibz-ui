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
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Button, buttonVariants } from "@/registry/base/ui/button";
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
import { chordKeys } from "@/registry/base/ui/kbd";
import { Label } from "@/registry/base/ui/label";
import { Spinner } from "@/registry/base/ui/spinner";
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
  current: string;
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
  current: "Current",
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

/** "⌘1" on a Mac, "Ctrl+1" elsewhere. The menu only renders in the browser, so there is nothing to mismatch. */
const shortcut = (n: number) => (chordKeys("Mod+Digit1")[0]?.[0] === "mod" ? `⌘${n}` : `Ctrl+${n}`);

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
        "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[min(var(--button-radius),30%)] bg-primary text-xs font-heading text-primary-foreground [&_svg]:size-4",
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
  /** `false` leaves the page behind scrollable and clickable. */
  modal?: boolean;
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
  modal,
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

  const answer = async (id: string, accept: boolean) => {
    setAnswering(id);
    try {
      await onAnswerInvitation?.(id, accept);
    } finally {
      setAnswering(null);
    }
  };

  if (!current) return null;
  const kindLabel = (w: Workspace) => w.plan ?? (w.kind === "personal" ? l.personal : l.team);

  let triggerNode: React.ReactElement;
  if (trigger === "row" || trigger === "compact") {
    triggerNode = (
      <button
        type="button"
        data-slot="workspace-switcher-trigger"
        // Folded to its logo in an icon sidebar, the row still says which space it is.
        title={current.name}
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
          <span className="truncate font-medium">{current.name}</span>
          {trigger === "row" ? (
            <span className="truncate text-xs text-muted-foreground">{kindLabel(current)}</span>
          ) : null}
        </span>
        {invitations.length > 0 ? (
          <span
            role="img"
            aria-label={`${invitations.length} ${l.invitations.toLowerCase()}`}
            className="flex h-4 min-w-4 items-center justify-center rounded-(--badge-radius) bg-primary px-1 text-2xs font-medium text-primary-foreground tabular-nums group-data-[collapsible=icon]:hidden"
          >
            {invitations.length}
          </span>
        ) : null}
        <span className="sr-only">{l.trigger}</span>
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
      <DropdownMenu open={open} onOpenChange={onOpenChange} modal={modal}>
        <DropdownMenuTrigger asChild>{triggerNode}</DropdownMenuTrigger>
        <DropdownMenuContent data-slot="workspace-switcher-content" align="start" effect={effect} className="w-72">
          <DropdownMenuLabel>{l.workspaces}</DropdownMenuLabel>
          {workspaces.map((w, i) => (
            <DropdownMenuItem key={w.id} onSelect={() => setActive(w.id)} className="gap-2.5">
              <WorkspaceLogo workspace={w} className="size-7" />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate">{w.name}</span>
                <span className="truncate text-xs text-muted-foreground">{kindLabel(w)}</span>
              </span>
              {w.id === current.id ? (
                <Check aria-label={l.current} className="ml-auto text-foreground!" />
              ) : i < 9 ? (
                <DropdownMenuShortcut>{shortcut(i + 1)}</DropdownMenuShortcut>
              ) : null}
            </DropdownMenuItem>
          ))}

          {invitations.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{l.invitations}</DropdownMenuLabel>
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  role="group"
                  aria-label={inv.name}
                  data-slot="workspace-invitation"
                  className="flex gap-2.5 px-2 py-1.5"
                >
                  <MailPlus aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{inv.name}</p>
                    {inv.from ? (
                      <p className="truncate text-xs text-muted-foreground">{l.invitedBy(inv.from, inv.role)}</p>
                    ) : null}
                    <div className="mt-1.5 flex gap-1.5">
                      <InvitationAnswer
                        accept
                        label={l.join}
                        name={inv.name}
                        disabled={answering === inv.id}
                        onAnswer={() => void answer(inv.id, true)}
                      />
                      <InvitationAnswer
                        label={l.decline}
                        name={inv.name}
                        disabled={answering === inv.id}
                        onAnswer={() => void answer(inv.id, false)}
                      />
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

/** Join or Decline: a menu item that looks like a button, so the arrow keys reach it; the menu stays open. */
function InvitationAnswer({
  accept = false,
  label,
  name,
  disabled,
  onAnswer,
}: {
  accept?: boolean;
  label: string;
  name: string;
  disabled: boolean;
  onAnswer: () => void;
}) {
  return (
    <DropdownMenuItem
      aria-label={`${label} ${name}`}
      disabled={disabled}
      onSelect={(event) => {
        event.preventDefault();
        onAnswer();
      }}
      className={cn(
        buttonVariants({ size: "xs", variant: accept ? "default" : "ghost" }),
        "min-h-0 pointer-coarse:min-h-9",
        accept && "focus:bg-primary focus:text-primary-foreground focus:ring-[3px] focus:ring-ring/50",
      )}
    >
      {label}
    </DropdownMenuItem>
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

export { WorkspaceLogo, WorkspaceSwitcher };
