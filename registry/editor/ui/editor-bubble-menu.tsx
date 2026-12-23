"use client";

/**
 * Editor bubble menu — a small bar that floats over a text selection.
 * Parts: EditorBubbleMenu (`shouldShow`, `placement`; default content: the
 * marks and a link button), EditorBubbleMenuLink (swaps the bar for the link
 * form). Any toolbar part works inside it.
 *
 *   <EditorBubbleMenu />
 *   <EditorBubbleMenu><EditorToolbarActions actions={markActions} /></EditorBubbleMenu>
 */
import type { Editor } from "@tiptap/react";
import { BubbleMenu, type BubbleMenuProps } from "@tiptap/react/menus";
import * as React from "react";

import { Link } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorLinkEditor } from "@/registry/editor/ui/editor-link";
import {
  EditorToolbarActions,
  EditorToolbarButton,
  EditorToolbarSeparator,
  editorFloatingBar,
} from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { useEditorSelector, useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const BubbleLinkContext = React.createContext<(open: boolean) => void>(() => {});

/** Shows on a non-empty text selection, outside code blocks and selected nodes (images, embeds). */
function defaultShouldShow({ editor, from, to }: { editor: Editor; from: number; to: number }) {
  if (!editor.isEditable || from === to || editor.isActive("codeBlock")) return false;
  const { selection } = editor.state;
  if ("node" in selection) return false;
  return editor.state.doc.textBetween(from, to).trim().length > 0;
}

export interface EditorBubbleMenuProps
  extends Omit<React.ComponentProps<"div">, "ref">,
    Pick<BubbleMenuProps, "shouldShow" | "pluginKey" | "getReferencedVirtualElement" | "updateDelay"> {
  placement?: NonNullable<BubbleMenuProps["options"]>["placement"];
}

function EditorBubbleMenu({
  shouldShow = defaultShouldShow,
  pluginKey,
  getReferencedVirtualElement,
  updateDelay,
  placement = "top",
  className,
  children,
  ...props
}: EditorBubbleMenuProps) {
  const editor = useRichTextEditor();
  const [linkOpen, setLinkOpen] = React.useState(false);
  if (!editor) return null;
  return (
    <BubbleMenu
      editor={editor}
      pluginKey={pluginKey}
      shouldShow={shouldShow}
      getReferencedVirtualElement={getReferencedVirtualElement}
      updateDelay={updateDelay}
      options={{ placement, offset: 8, flip: true, shift: { padding: 8 }, onHide: () => setLinkOpen(false) }}
      className="z-50"
    >
      <div
        data-slot="editor-bubble-menu"
        className={cn(
          editorFloatingBar,
          placement.startsWith("bottom")
            ? "origin-top [--pop-y:calc(var(--nerve-pop-y)*-1)]"
            : "origin-bottom [--pop-y:var(--nerve-pop-y)]",
          className,
        )}
        {...props}
      >
        <BubbleLinkContext.Provider value={setLinkOpen}>
          {linkOpen ? (
            <EditorLinkEditor onDone={() => setLinkOpen(false)} />
          ) : (
            (children ?? (
              <>
                <EditorToolbarActions actions={markActions} />
                <EditorToolbarSeparator />
                <EditorBubbleMenuLink />
              </>
            ))
          )}
        </BubbleLinkContext.Provider>
      </div>
    </BubbleMenu>
  );
}

function EditorBubbleMenuLink(props: React.ComponentProps<typeof EditorToolbarButton>) {
  const setLinkOpen = React.useContext(BubbleLinkContext);
  const active = useEditorSelector((e) => e.isActive("link"), false);
  return (
    <EditorToolbarButton
      tooltip="Link"
      data-active={active || undefined}
      className="data-active:bg-selected data-active:text-selected-foreground"
      onClick={() => setLinkOpen(true)}
      {...props}
    >
      <Link />
    </EditorToolbarButton>
  );
}

export { EditorBubbleMenu, EditorBubbleMenuLink };
