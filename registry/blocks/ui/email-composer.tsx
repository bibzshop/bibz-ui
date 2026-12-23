"use client";

/**
 * Email composer — a "new message" window: recipients (To, with Cc and Bcc on
 * demand), subject, a rich text body with its toolbar and a signature,
 * attachments, discard and send. The body goes out as HTML and plain text.
 * Props: `defaultTo`, `defaultSubject`, `defaultBody` (HTML), `signature` (HTML), `contacts`
 * (suggested addresses), `onSend(email)`, `onDiscard()`.
 *
 *   <EmailComposer contacts={addresses} onSend={(m) => api.send(m)} />
 */
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { TagsInput, TagsInputError, TagsInputField } from "@/registry/base/ui/tags-input";
import { MailCheck, Paperclip, Send, Trash2, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorEmojiPicker, emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import { EditorToolbar, EditorToolbarActions, EditorToolbarSeparator } from "@/registry/editor/ui/editor-toolbar";
import { alignActions, blockActions, historyActions, markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorContent,
  useRichTextEditor,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export interface EmailDraft {
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  html: string;
  text: string;
  attachments: File[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validate = (tag: string) => (EMAIL.test(tag) ? undefined : "Not an e-mail address");

const BODY =
  "<p>Hi Grace,</p><p>Can we move the launch review to Thursday at 10:00? Hugo needs the pricing page copy signed off first, and the staging build is green as of this morning.</p><p>I will send the agenda tonight. Shout if the new time clashes with anything.</p>";
const SIGNATURE = "<p>—<br>Ada Lovelace · Engineering lead</p>";

const formatSize = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 ** 2
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / 1024 ** 2).toFixed(1)} MB`;

function Recipients({
  label,
  value,
  onValueChange,
  contacts,
  trailing,
}: {
  label: string;
  value: string[];
  onValueChange: (v: string[]) => void;
  contacts: string[];
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 border-b border-line-subtle px-4 py-1.5 max-sm:px-3">
      <span className="flex h-8 w-16 shrink-0 items-center text-sm text-muted-foreground max-sm:w-14">{label}</span>
      <TagsInput
        value={value}
        onValueChange={onValueChange}
        suggestions={contacts}
        validate={validate}
        addOnBlur
        chipVariant="soft"
        placeholder={value.length ? "" : "name@example.com"}
        label={`${label} recipients`}
        className="min-w-0 flex-1 gap-0.5"
      >
        <TagsInputField className="min-h-8 border-0 bg-transparent px-0 shadow-none focus-within:ring-0 [&_input]:min-w-6 max-sm:[&_input]:min-w-2" />
        <TagsInputError />
      </TagsInput>
      {trailing}
    </div>
  );
}

function SendBar({
  onSend,
  onDiscard,
  attach,
}: {
  onSend: (html: string, text: string) => void;
  onDiscard: () => void;
  attach: () => void;
}) {
  const editor = useRichTextEditor();
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line-subtle px-3 py-2">
      <div className="flex items-center gap-1">
        <Button onClick={() => editor && onSend(editor.getHTML(), editor.getText())}>
          <Send />
          Send
        </Button>
        <Button variant="ghost" size="icon" aria-label="Attach files" onClick={attach}>
          <Paperclip />
        </Button>
        <EditorEmojiPicker />
      </div>
      <Button variant="ghost" size="icon" aria-label="Discard draft" onClick={onDiscard}>
        <Trash2 />
      </Button>
    </div>
  );
}

export interface EmailComposerProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  defaultTo?: string[];
  defaultSubject?: string;
  /** HTML the message starts with, before the signature. */
  defaultBody?: string;
  signature?: string;
  contacts?: string[];
  onSend?: (email: EmailDraft) => void;
  onDiscard?: () => void;
}

function EmailComposer({
  defaultTo = ["grace@example.com"],
  defaultSubject = "Launch review on Thursday",
  defaultBody = BODY,
  signature = SIGNATURE,
  contacts = ["grace@example.com", "alan@example.com", "margaret@example.com", "team@example.com"],
  onSend,
  onDiscard,
  className,
  ...props
}: EmailComposerProps) {
  const [to, setTo] = React.useState(defaultTo);
  const [cc, setCc] = React.useState<string[]>([]);
  const [bcc, setBcc] = React.useState<string[]>([]);
  const [showCopies, setShowCopies] = React.useState(false);
  const [subject, setSubject] = React.useState(defaultSubject);
  const [files, setFiles] = React.useState<File[]>([]);
  const [sent, setSent] = React.useState<EmailDraft | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [key, setKey] = React.useState(0);
  const picker = React.useRef<HTMLInputElement>(null);

  const reset = () => {
    setTo(defaultTo);
    setCc([]);
    setBcc([]);
    setSubject(defaultSubject);
    setFiles([]);
    setError(null);
    setKey((k) => k + 1);
  };

  const send = (html: string, text: string) => {
    if (!to.length) return setError("Add at least one recipient.");
    const email = { to, cc, bcc, subject, html, text, attachments: files };
    onSend?.(email);
    setSent(email);
  };

  if (sent) {
    return (
      <div
        data-slot="email-composer"
        className={cn(
          "mx-auto flex w-full max-w-2xl flex-col items-center gap-3 rounded-(--card-radius) border border-line bg-card surface-card p-10 text-center shadow-(--card-shadow)",
          className,
        )}
        {...props}
      >
        <MailCheck className="size-8 text-success" />
        <p className="type-display text-xl font-heading">Message sent to {sent.to.join(", ")}</p>
        <p className="text-sm text-muted-foreground">“{sent.subject || "(no subject)"}”</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSent(null);
            reset();
          }}
        >
          New message
        </Button>
      </div>
    );
  }

  return (
    <div
      data-slot="email-composer"
      className={cn(
        "mx-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between bg-surface-sunken surface-sunken px-4 py-2 max-sm:px-3">
        <span className="type-display text-sm font-heading">New message</span>
        <Button variant="ghost" size="icon-xs" aria-label="Close" onClick={onDiscard}>
          <X />
        </Button>
      </div>
      <Recipients
        label="To"
        value={to}
        onValueChange={(v) => {
          setTo(v);
          setError(null);
        }}
        contacts={contacts}
        trailing={
          !showCopies && (
            <Button variant="ghost" size="xs" className="mt-1" onClick={() => setShowCopies(true)}>
              Cc / Bcc
            </Button>
          )
        }
      />
      {showCopies && (
        <>
          <Recipients label="Cc" value={cc} onValueChange={setCc} contacts={contacts} />
          <Recipients label="Bcc" value={bcc} onValueChange={setBcc} contacts={contacts} />
        </>
      )}
      <div className="flex items-center gap-2 border-b border-line-subtle px-4 py-1.5 max-sm:px-3">
        <span className="w-16 max-sm:w-14 shrink-0 text-sm text-muted-foreground">Subject</span>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          aria-label="Subject"
          className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
      </div>
      <RichTextEditor
        key={key}
        variant="ghost"
        defaultValue={`${defaultBody}${signature}`}
        extensions={[emojiExtension()]}
        placeholder="Write your message"
        className="min-h-0"
      >
        <EditorToolbar className="px-2">
          {/* A phone keeps the marks, the link and the lists: the rest would hide behind a scroll. */}
          <EditorToolbarActions actions={historyActions} className="max-sm:hidden" />
          <EditorToolbarSeparator className="max-sm:hidden" />
          <EditorToolbarActions actions={markActions.slice(0, 4)} />
          <EditorLinkPopover />
          <EditorToolbarSeparator />
          <EditorToolbarActions actions={blockActions.slice(4, 7)} />
          <EditorToolbarSeparator className="max-sm:hidden" />
          <EditorToolbarActions actions={alignActions.slice(0, 3)} className="max-sm:hidden" />
        </EditorToolbar>
        <RichTextEditorContent className="min-h-48 px-4 text-sm max-sm:px-3" />
        {!!files.length && (
          <ul aria-label="Attachments" className="flex flex-wrap gap-2 px-4 pb-3">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="flex items-center gap-2 rounded-(--shape-md) border border-line bg-surface-sunken surface-sunken py-1 pr-1 pl-2.5 text-xs"
              >
                <Paperclip className="size-3.5 text-muted-foreground" />
                <span className="max-w-40 truncate">{f.name}</span>
                <span className="text-muted-foreground">{formatSize(f.size)}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="px-4 pb-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            setFiles((all) => [...all, ...picked]);
            e.target.value = "";
          }}
        />
        <SendBar
          onSend={send}
          onDiscard={() => {
            reset();
            onDiscard?.();
          }}
          attach={() => picker.current?.click()}
        />
      </RichTextEditor>
    </div>
  );
}

export { EmailComposer };
