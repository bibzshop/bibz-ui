"use client";

/**
 * Editor link — add, edit, open or remove the link on the selection.
 * Parts: EditorLinkEditor (the inline form: URL field, apply, open, remove;
 * `onDone`), EditorLinkPopover (a toolbar button that opens the form).
 * Uses StarterKit's Link (open on click off, autolink on).
 *
 *   <EditorToolbar><EditorLinkPopover /></EditorToolbar>
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Check, ExternalLink, Link, Unlink } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorToolbarButton } from "@/registry/editor/ui/editor-toolbar";
import { useEditorSelector, useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

/** `example.com` → `https://example.com`; mailto, tel, anchors and relative paths are kept. */
function normalizeUrl(url: string) {
  const v = url.trim();
  if (!v || /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(v)) return v;
  return `https://${v}`;
}

export interface EditorLinkEditorProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  /** Called after apply, remove or Escape. */
  onDone?: () => void;
  autoFocus?: boolean;
}

function EditorLinkEditor({ onDone, autoFocus = true, className, ...props }: EditorLinkEditorProps) {
  const editor = useRichTextEditor();
  const current = useEditorSelector((e) => (e.getAttributes("link").href as string | undefined) ?? "", "");
  const [url, setUrl] = React.useState(current);
  React.useEffect(() => setUrl(current), [current]);

  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editor) return;
    const href = normalizeUrl(url);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (href) chain.setLink({ href }).run();
    else chain.unsetLink().run();
    onDone?.();
  };
  const remove = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    onDone?.();
  };

  return (
    <form
      data-slot="editor-link-editor"
      onSubmit={apply}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          editor?.commands.focus();
          onDone?.();
        }
      }}
      className={cn("flex items-center gap-0.5", className)}
      {...props}
    >
      <Link aria-hidden className="ml-2 size-4 shrink-0 text-muted-foreground" />
      <Input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Paste or type a link"
        aria-label="Link URL"
        autoFocus={autoFocus}
        // The pane around it is the field: a frame inside a frame says nothing more.
        className="h-8 min-w-56 flex-1 border-transparent bg-transparent! px-2 shadow-none hover:border-transparent focus-visible:border-transparent focus-visible:ring-0"
      />
      <Button type="submit" size="icon-sm" variant="ghost" aria-label="Apply link">
        <Check />
      </Button>
      {current && (
        <>
          <Button size="icon-sm" variant="ghost" aria-label="Open link" asChild>
            <a href={current} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
            </a>
          </Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove link" onClick={remove}>
            <Unlink />
          </Button>
        </>
      )}
    </form>
  );
}

export interface EditorLinkPopoverProps extends React.ComponentProps<typeof PopoverContent> {
  trigger?: React.ReactNode;
}

function EditorLinkPopover({ trigger, className, ...props }: EditorLinkPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const state = useEditorSelector(
    (e) => ({ active: e.isActive("link"), enabled: e.isEditable && !e.isActive("codeBlock") }),
    { active: false, enabled: false },
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <EditorToolbarButton
            tooltip="Link"
            disabled={!state.enabled}
            data-active={state.active || undefined}
            className="data-active:bg-selected data-active:text-selected-foreground"
          >
            <Link />
          </EditorToolbarButton>
        )}
      </PopoverTrigger>
      <PopoverContent
        data-slot="editor-link-popover"
        align="start"
        className={cn("w-auto p-1", className)}
        onCloseAutoFocus={(e) => e.preventDefault()}
        {...props}
      >
        <EditorLinkEditor onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export { EditorLinkEditor, EditorLinkPopover, normalizeUrl };
