"use client";

/**
 * Editor composer — a compact rich text field for comments and chat: Enter
 * sends (Shift+Enter for a new line, or ⌘/Ctrl+Enter when `submitOnEnter` is
 * false), `@` mentions people, `:` and a picker add emoji, a few marks format.
 * Parts: EditorComposer (`onSubmit(value, editor)`, `users`, `format`,
 * `clearOnSubmit`), EditorComposerContent, EditorComposerFooter,
 * EditorComposerActions, EditorComposerMentionButton, EditorComposerSubmit.
 * Without children it renders the content, emoji, mention, bold, italic, link and send.
 *
 *   <EditorComposer users={team} onSubmit={(html) => post(html)} placeholder="Reply…" />
 */
import { type Editor, Extension } from "@tiptap/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { AtSign, Send } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorEmojiPicker, emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import { type MentionUser, mentionExtension } from "@/registry/editor/ui/editor-mention";
import { EditorToolbarAction, EditorToolbarButton } from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorContent,
  type RichTextEditorProps,
  type RichTextValue,
  readRichTextValue,
  useEditorSelector,
  useRichTextEditor,
  useRichTextEditorContext,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

type SubmitFn = () => boolean;

/** True while a suggestion menu (mention, emoji, slash) is open: Enter picks in it. */
const suggestionOpen = (editor: Editor) =>
  editor.state.plugins.some((p) => {
    const state = p.getState(editor.state) as { active?: unknown; range?: unknown } | undefined;
    return typeof state === "object" && state !== null && "range" in state && state.active === true;
  });
const ComposerContext = React.createContext<{ submit: SubmitFn; disabled: boolean }>({
  submit: () => false,
  disabled: false,
});

export interface EditorComposerProps extends Omit<RichTextEditorProps, "onSubmit"> {
  onSubmit?: (value: RichTextValue, editor: Editor) => void;
  users?: readonly MentionUser[];
  /** Enter sends. Default true; when false, ⌘/Ctrl+Enter sends. */
  submitOnEnter?: boolean;
  /** Empties the field after sending. Default true. */
  clearOnSubmit?: boolean;
  disabled?: boolean;
}

function EditorComposer({
  onSubmit,
  users,
  submitOnEnter = true,
  clearOnSubmit = true,
  disabled = false,
  extensions = [],
  starterKit,
  placeholder = "Write a message…",
  className,
  children,
  ...props
}: EditorComposerProps) {
  const submitRef = React.useRef<SubmitFn>(() => false);
  const enterRef = React.useRef(submitOnEnter);
  enterRef.current = submitOnEnter;
  const usersRef = React.useRef(users);
  usersRef.current = users;
  // Extensions are created once: the keymap reads the latest options through refs.
  // It runs before the core keymap (which would split the line) but yields to an open mention or emoji menu.
  const keymap = React.useMemo(
    () =>
      Extension.create({
        name: "composerSubmit",
        priority: 1000,
        addKeyboardShortcuts() {
          return {
            Enter: ({ editor }) => (enterRef.current && !suggestionOpen(editor) ? submitRef.current() : false),
            "Mod-Enter": ({ editor }) => !suggestionOpen(editor) && submitRef.current(),
          };
        },
      }),
    [],
  );
  return (
    <RichTextEditor
      data-slot="editor-composer"
      placeholder={placeholder}
      editable={!disabled}
      starterKit={{ heading: false, horizontalRule: false, ...starterKit }}
      extensions={[mentionExtension({ users: () => usersRef.current ?? [] }), emojiExtension(), keymap, ...extensions]}
      className={cn("gap-0", className)}
      {...props}
    >
      <ComposerSubmitBinder submitRef={submitRef} onSubmit={onSubmit} clearOnSubmit={clearOnSubmit} disabled={disabled}>
        {children ?? (
          <>
            <EditorComposerContent />
            <EditorComposerFooter>
              <EditorComposerActions>
                <EditorEmojiPicker />
                <EditorComposerMentionButton />
                <EditorToolbarAction action={markActions[0]!} />
                <EditorToolbarAction action={markActions[1]!} />
                <EditorLinkPopover />
              </EditorComposerActions>
              <EditorComposerSubmit />
            </EditorComposerFooter>
          </>
        )}
      </ComposerSubmitBinder>
    </RichTextEditor>
  );
}

function ComposerSubmitBinder({
  submitRef,
  onSubmit,
  clearOnSubmit,
  disabled,
  children,
}: {
  submitRef: React.RefObject<SubmitFn>;
  onSubmit: EditorComposerProps["onSubmit"];
  clearOnSubmit: boolean;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const { editor, format } = useRichTextEditorContext();
  const submit = React.useCallback<SubmitFn>(() => {
    if (!editor || disabled || editor.isEmpty) return false;
    onSubmit?.(readRichTextValue(editor, format), editor);
    if (clearOnSubmit) editor.commands.clearContent(true);
    return true;
  }, [editor, format, onSubmit, clearOnSubmit, disabled]);
  submitRef.current = submit;
  const value = React.useMemo(() => ({ submit, disabled }), [submit, disabled]);
  return <ComposerContext.Provider value={value}>{children}</ComposerContext.Provider>;
}

function EditorComposerContent({ className, ...props }: React.ComponentProps<typeof RichTextEditorContent>) {
  return (
    <RichTextEditorContent
      data-slot="editor-composer-content"
      className={cn("max-h-60 min-h-11 overflow-y-auto overscroll-contain px-3.5 pt-3 pb-1.5", className)}
      {...props}
    />
  );
}

function EditorComposerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="editor-composer-footer"
      className={cn("flex items-center justify-between gap-2 px-2 pb-2", className)}
      {...props}
    />
  );
}

function EditorComposerActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="editor-composer-actions" className={cn("flex items-center gap-0.5", className)} {...props} />;
}

function EditorComposerMentionButton(props: React.ComponentProps<typeof EditorToolbarButton>) {
  const editor = useRichTextEditor();
  return (
    <EditorToolbarButton
      tooltip="Mention someone"
      onClick={() => editor?.chain().focus().insertContent(" @").run()}
      {...props}
    >
      <AtSign />
    </EditorToolbarButton>
  );
}

function EditorComposerSubmit({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const { submit, disabled } = React.useContext(ComposerContext);
  const empty = useEditorSelector((e) => e.isEmpty, true);
  return (
    <Button
      type="button"
      size={children ? "sm" : "icon-sm"}
      aria-label={children ? undefined : "Send"}
      data-slot="editor-composer-submit"
      disabled={disabled || empty}
      onClick={() => submit()}
      className={className}
      {...props}
    >
      {children ?? <Send />}
    </Button>
  );
}

export {
  EditorComposer,
  EditorComposerActions,
  EditorComposerContent,
  EditorComposerFooter,
  EditorComposerMentionButton,
  EditorComposerSubmit,
};
