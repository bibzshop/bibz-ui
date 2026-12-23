"use client";

/**
 * Editor toolbar — the fixed bar above a rich text editor, built from parts.
 * Parts: EditorToolbar (`sticky`), EditorToolbarGroup, EditorToolbarSeparator,
 * EditorToolbarButton (a toggle with a tooltip), EditorToolbarAction (one
 * `EditorAction`), EditorToolbarActions (`actions`; `exclusive`: one of them is
 * on, in a tray whose mark travels), EditorToolbarMenu (`actions` behind one
 * button), EditorBlockTypeMenu (turn the block into a paragraph, heading, list,
 * quote, code).
 *
 *   <EditorToolbar>
 *     <EditorToolbarActions actions={historyActions} />
 *     <EditorToolbarSeparator />
 *     <EditorBlockTypeMenu />
 *     <EditorToolbarActions actions={markActions} />
 *     <EditorToolbarActions exclusive aria-label="Alignment" actions={alignActions} />
 *   </EditorToolbar>
 */
import type { Editor } from "@tiptap/react";
import type * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Kbd } from "@/registry/base/ui/kbd";
import { Toggle, toggleVariants } from "@/registry/base/ui/toggle";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Check, ChevronDown, Plus } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";
import { blockActions, type EditorAction, isActionAvailable } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  useEditorSelector,
  useRichTextEditor,
  useRichTextEditorContext,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** `Mod-Shift-B` → `⌘⇧B` on a Mac, `Ctrl+Shift+B` elsewhere. */
function formatShortcut(shortcut: string) {
  const mac = isMac();
  const map: Record<string, string> = mac
    ? { Mod: "⌘", Shift: "⇧", Alt: "⌥", Ctrl: "⌃" }
    : { Mod: "Ctrl", Shift: "Shift", Alt: "Alt", Ctrl: "Ctrl" };
  return shortcut
    .split("-")
    .map((k) => map[k] ?? k)
    .join(mac ? "" : "+");
}

/**
 * A bar that floats over the page (selection, empty line, table). TipTap takes it out of the page
 * when it closes, so its entrance is a transition from `@starting-style`: it grows from the text it
 * is about, with the nerves of the style. The caller sets the origin and `--pop-y`.
 */
export const editorFloatingBar =
  "flex max-w-[calc(100vw-1rem)] items-center gap-0.5 overflow-x-auto rounded-[min(var(--overlay-radius),1.375rem)] border bg-popover p-1 [scrollbar-width:none] *:shrink-0 text-popover-foreground shadow-(--overlay-shadow) surface-overlay [--button-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-5px))] [transition:opacity_calc(var(--nerve-pop)*0.6)_var(--nerve-ease-pop),scale_var(--nerve-pop)_var(--nerve-ease-pop),translate_var(--nerve-pop)_var(--nerve-ease-pop)] starting:translate-y-(--pop-y) starting:scale-(--nerve-pop-scale) starting:opacity-0";

export interface EditorToolbarProps extends React.ComponentProps<"div"> {
  /** Sticks to the top of its scroll container. */
  sticky?: boolean;
  asChild?: boolean;
}

function EditorToolbar({ sticky, asChild, className, ...props }: EditorToolbarProps) {
  const { variant } = useRichTextEditorContext();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      role="toolbar"
      aria-label="Formatting"
      aria-orientation="horizontal"
      data-slot="editor-toolbar"
      data-sticky={sticky || undefined}
      className={cn(
        "flex min-h-11 items-center gap-0.5 border-b border-line-subtle py-1.5 sm:flex-wrap sm:gap-y-1",
        // One row on a phone: it scrolls, and fades where more buttons wait.
        "max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:pr-6! max-sm:[scrollbar-width:none] max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-1.75rem),transparent)] max-sm:*:shrink-0",
        variant === "outline" ? "px-1.5" : "px-0",
        // The page's own ground under the field's tint: the text goes under the bar, not through it.
        sticky &&
          "sticky top-0 z-10 rounded-t-[inherit] bg-surface-page bg-[linear-gradient(var(--field-fill),var(--field-fill))]",
        className,
      )}
      {...props}
    />
  );
}

function EditorToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="editor-toolbar-group"
      className={cn("flex items-center gap-0.5", className)}
      {...props}
    />
  );
}

function EditorToolbarSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      data-slot="editor-toolbar-separator"
      className={cn("mx-1.5 h-4 w-px shrink-0 bg-line", className)}
      {...props}
    />
  );
}

export interface EditorToolbarButtonProps extends React.ComponentProps<typeof Toggle> {
  /** The tooltip; also the accessible name when the button shows only an icon. */
  tooltip?: React.ReactNode;
  shortcut?: string;
}

function EditorToolbarButton({
  tooltip,
  shortcut,
  size = "sm",
  className,
  children,
  ...props
}: EditorToolbarButtonProps) {
  const label = typeof tooltip === "string" ? tooltip : undefined;
  // A toggle only when it has a state: undo is a button, bold a toggle.
  const button =
    props.pressed === undefined ? (
      <button
        type="button"
        data-slot="editor-toolbar-button"
        aria-label={label}
        className={cn(toggleVariants({ size }), className)}
        {...(props as React.ComponentProps<"button">)}
      >
        {children}
      </button>
    ) : (
      <Toggle
        data-slot="editor-toolbar-button"
        aria-label={label}
        size={size}
        // A tooltip trigger overwrites `data-state`; `aria-pressed` carries the state.
        className={cn(
          "aria-pressed:bg-selected aria-pressed:text-selected-foreground aria-pressed:hover:bg-[color-mix(in_oklab,var(--fill-selected),var(--text)_5%)]",
          className,
        )}
        {...props}
      >
        {children}
      </Toggle>
    );
  if (!tooltip) return button;
  return (
    <TooltipProvider delayDuration={400}>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent sideOffset={6} className="flex items-center gap-2">
          {tooltip}
          {shortcut && <Kbd className="-mr-1">{formatShortcut(shortcut)}</Kbd>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const actionState = (editor: Editor, action: EditorAction) => ({
  available: isActionAvailable(editor, action),
  active: action.isActive?.(editor) ?? false,
  enabled: editor.isEditable && (action.canRun?.(editor) ?? true),
});

export interface EditorToolbarActionProps extends Omit<EditorToolbarButtonProps, "pressed" | "onPressedChange"> {
  action: EditorAction;
}

function EditorToolbarAction({ action, ...props }: EditorToolbarActionProps) {
  const editor = useRichTextEditor();
  const state = useEditorSelector((e) => actionState(e, action), { available: true, active: false, enabled: false });
  if (!state.available) return null;
  const Icon = action.icon;
  const run = () => editor && action.run(editor);
  return (
    <EditorToolbarButton
      tooltip={action.label}
      shortcut={action.shortcut}
      disabled={!state.enabled}
      data-action={action.id}
      {...(action.isActive ? { pressed: state.active, onPressedChange: run } : { onClick: run })}
      {...props}
    >
      <Icon />
    </EditorToolbarButton>
  );
}

export interface EditorToolbarActionsProps extends React.ComponentProps<"div"> {
  actions: readonly EditorAction[];
  /** One of them is always the case (alignment): they sit in the tray of the style, under one mark. */
  exclusive?: boolean;
}

function EditorToolbarActions({ actions, exclusive, className, ...props }: EditorToolbarActionsProps) {
  if (exclusive)
    return (
      <EditorToolbarGroup
        data-exclusive=""
        className={cn(
          "group/exclusive relative h-8 items-stretch gap-(--tray-gap) rounded-(--tray-radius) border border-(--tray-line) bg-(--tray-fill) p-[max(0px,calc(var(--tray-pad)-1px))] shadow-(--tray-shadow)",
          className,
        )}
        {...props}
      >
        <SelectionMark
          active="[aria-pressed=true]"
          className="rounded-(--mark-radius) border border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] shadow-(--mark-shadow)"
        />
        {actions.map((a) => (
          <EditorToolbarAction
            key={a.id}
            action={a}
            className="z-10 h-auto min-w-7 rounded-(--mark-radius) px-1.5 [--motion-press-scale:1] hover:bg-transparent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:bg-transparent! aria-pressed:text-(--mark-text)!"
          />
        ))}
      </EditorToolbarGroup>
    );
  return (
    <EditorToolbarGroup className={className} {...props}>
      {actions.map((a) => (
        <EditorToolbarAction key={a.id} action={a} />
      ))}
    </EditorToolbarGroup>
  );
}

export interface EditorToolbarMenuProps extends Omit<EditorToolbarButtonProps, "pressed" | "onPressedChange"> {
  actions: readonly EditorAction[];
}

/** Actions one needs now and then, behind one button (default: a plus, "Insert"). */
function EditorToolbarMenu({ actions, tooltip = "Insert", children, ...props }: EditorToolbarMenuProps) {
  const editor = useRichTextEditor();
  const editable = useEditorSelector((e) => e.isEditable, false);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <EditorToolbarButton tooltip={tooltip} disabled={!editable} {...props}>
          {children ?? <Plus />}
        </EditorToolbarButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52" onCloseAutoFocus={(e) => e.preventDefault()}>
        {actions
          .filter((a) => !editor || isActionAvailable(editor, a))
          .map((a) => (
            <DropdownMenuItem key={a.id} onSelect={() => editor && a.run(editor)}>
              <a.icon />
              <span className="flex-1">{a.label}</span>
              {a.shortcut && <DropdownMenuShortcut>{formatShortcut(a.shortcut)}</DropdownMenuShortcut>}
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface EditorBlockTypeMenuProps extends React.ComponentProps<typeof DropdownMenuTrigger> {
  actions?: readonly EditorAction[];
}

function EditorBlockTypeMenu({ actions = blockActions, className, ...props }: EditorBlockTypeMenuProps) {
  const editor = useRichTextEditor();
  const current = useEditorSelector(
    (e) => [...actions].reverse().find((a) => isActionAvailable(e, a) && a.isActive?.(e))?.id,
    undefined as string | undefined,
  );
  const editable = useEditorSelector((e) => e.isEditable, false);
  const active = actions.find((a) => a.id === current);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        data-slot="editor-block-type-menu"
        disabled={!editable}
        className={cn(
          toggleVariants({ size: "sm" }),
          "w-36 justify-between px-2.5 text-foreground data-[state=open]:bg-accent",
          className,
        )}
        {...props}
      >
        <span className="truncate">{active?.label ?? "Text"}</span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52" onCloseAutoFocus={(e) => e.preventDefault()}>
        {actions
          .filter((a) => !editor || isActionAvailable(editor, a))
          .map((a) => (
            <DropdownMenuItem
              key={a.id}
              data-current={a.id === current || undefined}
              className="data-current:font-medium"
              onSelect={() => editor && a.run(editor)}
            >
              <a.icon />
              <span className="flex-1">{a.label}</span>
              {a.id === current && <Check className="ml-auto text-primary" />}
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export {
  EditorBlockTypeMenu,
  EditorToolbar,
  EditorToolbarAction,
  EditorToolbarActions,
  EditorToolbarButton,
  EditorToolbarGroup,
  EditorToolbarMenu,
  EditorToolbarSeparator,
  formatShortcut,
};
