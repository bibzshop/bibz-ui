"use client";

/**
 * Editor floating menu — quick-insert buttons beside an empty line.
 * Props: `actions` (default: headings, lists, quote, code block), `placement`,
 * `shouldShow`; or any children (toolbar parts) instead of the buttons.
 *
 *   <EditorFloatingMenu actions={[...blockActions.slice(1), ...taskListActions]} />
 */
import { FloatingMenu, type FloatingMenuProps } from "@tiptap/react/menus";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { blockActions, type EditorAction } from "@/registry/editor/ui/rich-text-editor/actions";
import { useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export interface EditorFloatingMenuProps
  extends Omit<React.ComponentProps<"div">, "ref">,
    Pick<FloatingMenuProps, "shouldShow" | "pluginKey"> {
  actions?: readonly EditorAction[];
  placement?: NonNullable<FloatingMenuProps["options"]>["placement"];
}

function EditorFloatingMenu({
  actions = blockActions.filter((a) => a.id !== "paragraph"),
  shouldShow,
  pluginKey,
  placement = "bottom-start",
  className,
  children,
  ...props
}: EditorFloatingMenuProps) {
  const editor = useRichTextEditor();
  if (!editor) return null;
  return (
    <FloatingMenu
      editor={editor}
      pluginKey={pluginKey}
      shouldShow={shouldShow}
      options={{ placement, offset: 8, flip: true, shift: { padding: 8 } }}
      className="z-40"
    >
      <div
        data-slot="editor-floating-menu"
        className={cn(
          "flex items-center gap-0.5 rounded-(--overlay-radius) border bg-popover p-0.5 text-popover-foreground shadow-(--overlay-shadow) surface-overlay animate-in fade-in-0 duration-fast ease-enter",
          className,
        )}
        {...props}
      >
        {children ?? <EditorToolbarActions actions={actions} />}
      </div>
    </FloatingMenu>
  );
}

export { EditorFloatingMenu };
