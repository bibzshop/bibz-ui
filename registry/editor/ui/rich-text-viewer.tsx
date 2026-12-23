"use client";

/**
 * Rich text viewer — shows HTML, JSON or markdown written by the editor,
 * read-only, with the same prose styles and node views (callouts, code,
 * tables). Pass the extensions the content needs (for a block editor's
 * documents: `blockEditorExtensions()`); unknown nodes are dropped.
 * Props: `value`, `format`, `extensions`, `className`.
 *
 *   <RichTextViewer value={comment.html} />
 */
import type { AnyExtension } from "@tiptap/react";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import {
  RichTextEditor,
  RichTextEditorContent,
  type RichTextFormat,
  type RichTextValue,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export interface RichTextViewerProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  value: RichTextValue;
  format?: RichTextFormat;
  extensions?: AnyExtension[];
}

function RichTextViewer({ value, format = "html", extensions, className, ...props }: RichTextViewerProps) {
  return (
    <RichTextEditor
      value={value}
      format={format}
      extensions={extensions}
      editable={false}
      variant="ghost"
      data-slot="rich-text-viewer"
      aria-label="Text"
      className={className}
      starterKit={{ link: { openOnClick: true } }}
      {...props}
    >
      <RichTextEditorContent className={cn("min-h-0 cursor-auto py-0")} />
    </RichTextEditor>
  );
}

export { RichTextViewer };
