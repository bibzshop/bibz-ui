"use client";

/**
 * ConfirmDialog — the replacement for `window.confirm()`, on `alert-dialog`.
 * Two shapes: declarative (`<ConfirmDialog open onConfirm …>`), and imperative
 * (`const ok = await confirm({ … })`, `const choice = await choose({ options })`)
 * with one `<ConfirmHost />` mounted once near the root.
 *
 * Options (both shapes): `title`, `description`, `tone` (`default` | `danger`),
 * `confirmLabel` (a verb, not "OK"), `cancelLabel`, `icon` (a node; a `danger`
 * confirmation has a warning unless `false`), `confirmationText` (the user must type it, e.g. "DELETE"),
 * `confirmationLabel`. `choose` takes `options: { value, label, description?,
 * tone?, disabled? }[]` and resolves the value, or `null` when cancelled.
 *
 * ConfirmDialog props: the options, `open` / `defaultOpen` / `onOpenChange`,
 * `onConfirm` (may return a promise: the button waits), `onCancel`, `children`
 * (a trigger, wrapped in `AlertDialogTrigger asChild`).
 *
 * Parts: ConfirmDialog, ChoiceDialog, ConfirmDialogIcon, ConfirmDialogConfirmation,
 * ChoiceDialogOption, ConfirmHost; functions `confirm`, `choose`.
 *
 *   if (!(await confirm({ title: "Delete 3 files?", tone: "danger", confirmLabel: "Delete" }))) return;
 *
 * From Myne's `feedback/confirm-dialog.tsx` and `choice-dialog.tsx` (the `Effect`
 * veil and French labels removed, ported onto `alert-dialog`; the queue and the
 * typed confirmation are new).
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/base/ui/alert-dialog";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Spinner } from "@/registry/base/ui/spinner";
import { CircleHelpIcon, TriangleAlertIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type ConfirmTone = "default" | "danger";

export interface ConfirmOptions {
  title: React.ReactNode;
  description?: React.ReactNode;
  tone?: ConfirmTone;
  /** The verb: a button keeps the name of what it does. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** The mark beside the title. Default: a warning when `danger`, none otherwise; `false` for none. */
  icon?: React.ReactNode | false;
  /** The user must type this text before confirming (e.g. "DELETE"). */
  confirmationText?: string;
  /** The prompt above the field; default `Type <text> to confirm`. */
  confirmationLabel?: React.ReactNode;
}

export interface ChoiceOption<V extends string = string> {
  value: V;
  label: React.ReactNode;
  description?: React.ReactNode;
  tone?: ConfirmTone;
  disabled?: boolean;
}

export interface ChoiceOptions<V extends string = string> {
  title: React.ReactNode;
  description?: React.ReactNode;
  options: readonly ChoiceOption<V>[];
  cancelLabel?: string;
  icon?: React.ReactNode | false;
}

/* ── the mark ─────────────────────────────────────────────────────────── */

function ConfirmDialogIcon({
  tone = "default",
  className,
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogMedia> & { tone?: ConfirmTone }) {
  return (
    <AlertDialogMedia
      data-tone={tone}
      className={cn(
        "size-10 *:[svg:not([class*='size-'])]:size-5",
        tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children ?? (tone === "danger" ? <TriangleAlertIcon aria-hidden /> : <CircleHelpIcon aria-hidden />)}
    </AlertDialogMedia>
  );
}

/** The "type DELETE to confirm" field. */
function ConfirmDialogConfirmation({
  text,
  label,
  value,
  onValueChange,
  onSubmit,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "onSubmit"> & {
  text: string;
  label?: React.ReactNode;
  value: string;
  onValueChange(value: string): void;
  onSubmit(): void;
}) {
  const id = React.useId();
  return (
    <div data-slot="confirm-dialog-confirmation" className={cn("grid gap-2", className)} {...props}>
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label ?? (
          <>
            Type <span className="font-mono font-medium text-foreground">{text}</span> to confirm
          </>
        )}
      </label>
      <Input
        id={id}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && value === text) {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
    </div>
  );
}

/** In a container, a dialog shown open from the start does not pull the page's focus to itself. */
const leaveFocus = (container: HTMLElement | null | undefined) =>
  container === undefined
    ? undefined
    : (event: Event) => document.activeElement === document.body && event.preventDefault();

/* ── declarative ──────────────────────────────────────────────────────── */

export interface ConfirmDialogProps extends ConfirmOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  /** Runs on confirm; a promise keeps the dialog open and busy until it settles. */
  onConfirm?(): void | Promise<void>;
  onCancel?(): void;
  /** A trigger (one element), opened on click. */
  children?: React.ReactNode;
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
  className?: string;
}

function ConfirmDialog({
  title,
  description,
  tone = "default",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  icon,
  confirmationText,
  confirmationLabel,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onConfirm,
  onCancel,
  children,
  container,
  className,
}: ConfirmDialogProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [busy, setBusy] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const locked = confirmationText !== undefined && typed !== confirmationText;

  React.useEffect(() => {
    if (open) {
      setBusy(false);
      setTyped("");
    }
  }, [open]);

  const run = async () => {
    if (locked || busy) return;
    setBusy(true);
    try {
      await onConfirm?.();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog
      container={container}
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) onCancel?.();
        setOpen(next);
      }}
    >
      {children ? <AlertDialogTrigger asChild>{children}</AlertDialogTrigger> : null}
      <AlertDialogContent
        data-slot="confirm-dialog"
        data-tone={tone}
        onOpenAutoFocus={leaveFocus(container)}
        className={cn("sm:max-w-md", className)}
      >
        <AlertDialogHeader>
          {icon === false || (icon === undefined && tone === "default") ? null : (
            <ConfirmDialogIcon tone={tone}>{icon}</ConfirmDialogIcon>
          )}
          <AlertDialogTitle className={cn(!description && "sm:self-center")}>{title}</AlertDialogTitle>
          <AlertDialogDescription className={cn(!description && "sr-only")}>
            {description ?? title}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {confirmationText !== undefined ? (
          <ConfirmDialogConfirmation
            text={confirmationText}
            label={confirmationLabel}
            value={typed}
            onValueChange={setTyped}
            onSubmit={() => void run()}
          />
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel data-slot="confirm-dialog-cancel" disabled={busy}>
            {cancelLabel}
          </AlertDialogCancel>
          <Button
            data-slot="confirm-dialog-confirm"
            variant={tone === "danger" ? "destructive" : "default"}
            disabled={locked || busy}
            aria-busy={busy || undefined}
            onClick={() => void run()}
          >
            {busy ? <Spinner aria-hidden /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface ChoiceDialogProps<V extends string = string> extends ChoiceOptions<V> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  onChoose?(value: V): void;
  onCancel?(): void;
  children?: React.ReactNode;
  container?: HTMLElement | null;
  className?: string;
}

/** One full-width answer of a `ChoiceDialog`. */
function ChoiceDialogOption({
  tone = "default",
  description,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { tone?: ConfirmTone; description?: React.ReactNode }) {
  return (
    <Button
      type="button"
      data-slot="choice-dialog-option"
      variant="outline"
      // The answers weigh the same; a destructive one says so in its colour, not by being the loudest.
      className={cn(
        "h-auto min-h-11 w-full flex-col items-start justify-center gap-0.5 px-4 py-2.5 text-left whitespace-normal",
        tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive",
        className,
      )}
      {...props}
    >
      <span className="font-medium">{children}</span>
      {description ? <span className={"text-xs font-normal text-muted-foreground"}>{description}</span> : null}
    </Button>
  );
}

/** A confirmation with more than two answers ("this event / this and the following / all"). */
function ChoiceDialog<V extends string = string>({
  title,
  description,
  options,
  cancelLabel = "Cancel",
  icon,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onChoose,
  onCancel,
  children,
  container,
  className,
}: ChoiceDialogProps<V>) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const tone: ConfirmTone = options.some((o) => o.tone === "danger" && !o.disabled) ? "danger" : "default";
  const firstEnabled = options.findIndex((o) => !o.disabled);
  return (
    <AlertDialog
      container={container}
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel?.();
        setOpen(next);
      }}
    >
      {children ? <AlertDialogTrigger asChild>{children}</AlertDialogTrigger> : null}
      <AlertDialogContent
        data-slot="choice-dialog"
        data-tone={tone}
        onOpenAutoFocus={leaveFocus(container)}
        className={cn("sm:max-w-md", className)}
      >
        <AlertDialogHeader>
          {icon ? <ConfirmDialogIcon tone={tone}>{icon}</ConfirmDialogIcon> : null}
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className={cn(!description && "sr-only")}>
            {description ?? title}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div data-slot="choice-dialog-options" className="flex flex-col gap-2">
          {options.map((option, index) => (
            <ChoiceDialogOption
              key={option.value}
              tone={option.tone}
              description={option.description}
              disabled={option.disabled}
              autoFocus={index === firstEnabled}
              onClick={() => {
                onChoose?.(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </ChoiceDialogOption>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel variant="ghost">{cancelLabel}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ── imperative ───────────────────────────────────────────────────────── */

type Request =
  | { kind: "confirm"; options: ConfirmOptions; resolve(ok: boolean): void }
  | { kind: "choice"; options: ChoiceOptions; resolve(value: string | null): void };

let queue: readonly Request[] = [];
// Several hosts may be mounted (a page of demos, nested apps): the first one renders.
let hosts: readonly string[] = [];
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};
const push = (request: Request) => {
  queue = [...queue, request];
  emit();
};
const settle = (request: Request) => {
  queue = queue.filter((r) => r !== request);
  emit();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Asks; resolves `true` on confirm, `false` on cancel. Needs a mounted `<ConfirmHost />`. */
function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => push({ kind: "confirm", options, resolve }));
}

/** Asks for one of several answers; resolves its `value`, or `null` on cancel. Needs a mounted `<ConfirmHost />`. */
function choose<V extends string>(options: ChoiceOptions<V>): Promise<V | null> {
  return new Promise((resolve) =>
    push({ kind: "choice", options, resolve: resolve as (value: string | null) => void }),
  );
}

/** Renders the pending `confirm()` / `choose()` requests, one at a time. Mount it once. */
function ConfirmHost() {
  const id = React.useId();
  React.useEffect(() => {
    hosts = [...hosts, id];
    emit();
    return () => {
      hosts = hosts.filter((h) => h !== id);
      emit();
    };
  }, [id]);
  const leader = React.useSyncExternalStore(
    subscribe,
    () => hosts[0] ?? null,
    () => null,
  );
  const current = React.useSyncExternalStore(
    subscribe,
    () => (leader === id ? (queue[0] ?? null) : null),
    () => null,
  );
  // The last request stays rendered while the dialog plays its closing animation.
  const [shown, setShown] = React.useState<Request | null>(current);
  if (current && current !== shown) setShown(current);
  if (!shown) return null;
  const open = current === shown;

  if (shown.kind === "choice") {
    return (
      <ChoiceDialog
        {...shown.options}
        open={open}
        onChoose={(value) => {
          shown.resolve(value);
          settle(shown);
        }}
        onCancel={() => {
          shown.resolve(null);
          settle(shown);
        }}
      />
    );
  }
  return (
    <ConfirmDialog
      {...shown.options}
      open={open}
      onConfirm={() => {
        shown.resolve(true);
        settle(shown);
      }}
      onCancel={() => {
        shown.resolve(false);
        settle(shown);
      }}
    />
  );
}

export {
  ChoiceDialog,
  ChoiceDialogOption,
  ConfirmDialog,
  ConfirmDialogConfirmation,
  ConfirmDialogIcon,
  ConfirmHost,
  choose,
  confirm,
};
