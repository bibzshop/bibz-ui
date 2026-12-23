"use client";

/**
 * Editor callout — a highlighted block (note, info, tip, warning, danger)
 * holding any blocks. The icon switches the kind. Serialises as
 * `<div data-callout="info">…</div>`, and to markdown as a GitHub alert
 * (`> [!NOTE]`). `Callout` is the extension; `calloutActions` insert one.
 *
 *   <RichTextEditor extensions={[Callout]}>
 */
import {
  mergeAttributes,
  Node,
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
  ReactNodeViewRenderer,
} from "@tiptap/react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import {
  Check,
  CircleCheck,
  type IconComponent,
  Info,
  Lightbulb,
  OctagonAlert,
  StickyNote,
  TriangleAlert,
} from "@/registry/core/lib/icons";
import { type EditorAction, hasExtension } from "@/registry/editor/ui/rich-text-editor/actions";

export type CalloutKind = "note" | "info" | "tip" | "success" | "warning" | "danger";

export const CALLOUT_KINDS: Record<CalloutKind, { label: string; icon: IconComponent; alert: string }> = {
  note: { label: "Note", icon: StickyNote, alert: "NOTE" },
  info: { label: "Info", icon: Info, alert: "NOTE" },
  tip: { label: "Tip", icon: Lightbulb, alert: "TIP" },
  success: { label: "Success", icon: CircleCheck, alert: "TIP" },
  warning: { label: "Warning", icon: TriangleAlert, alert: "WARNING" },
  danger: { label: "Danger", icon: OctagonAlert, alert: "CAUTION" },
};

const isKind = (v: unknown): v is CalloutKind => typeof v === "string" && Object.hasOwn(CALLOUT_KINDS, v);

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    callout: {
      /** Wraps the selected blocks in a callout. */
      setCallout: (kind?: CalloutKind) => ReturnType;
      toggleCallout: (kind?: CalloutKind) => ReturnType;
      unsetCallout: () => ReturnType;
    };
  }
}

function CalloutView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const kind: CalloutKind = isKind(node.attrs.kind) ? node.attrs.kind : "info";
  const { icon: Icon, label } = CALLOUT_KINDS[kind];
  return (
    <NodeViewWrapper data-slot="editor-callout" data-callout={kind} className="bibz-callout">
      <div contentEditable={false} className="bibz-callout-icon">
        {editor.isEditable ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label={`${label} callout, change kind`}
              className="press flex size-6 cursor-pointer items-center justify-center rounded-[min(var(--button-radius),0.5rem)] outline-none hover:bg-[color-mix(in_oklab,var(--callout-tone)_14%,transparent)] focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-[color-mix(in_oklab,var(--callout-tone)_14%,transparent)]"
            >
              <Icon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              {(Object.keys(CALLOUT_KINDS) as CalloutKind[]).map((k) => {
                const K = CALLOUT_KINDS[k];
                return (
                  <DropdownMenuItem key={k} data-callout={k} onSelect={() => updateAttributes({ kind: k })}>
                    <K.icon className="text-(--callout-ink)!" />
                    <span className="flex-1">{K.label}</span>
                    {k === kind && <Check className="text-primary" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="flex size-6 items-center justify-center" role="img" aria-label={label}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <NodeViewContent className="bibz-callout-content" />
    </NodeViewWrapper>
  );
}

const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      kind: {
        default: "info",
        parseHTML: (el) => (isKind(el.getAttribute("data-callout")) ? el.getAttribute("data-callout") : "info"),
        renderHTML: (attrs) => ({ "data-callout": attrs.kind }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes({ class: "bibz-callout" }, HTMLAttributes), 0];
  },

  renderMarkdown: (node, h) => {
    const kind = isKind(node.attrs?.kind) ? node.attrs.kind : "info";
    const body = h.renderChildren(node.content ?? [], "\n\n");
    return [`[!${CALLOUT_KINDS[kind].alert}]`, ...body.split("\n")].map((l) => (l ? `> ${l}` : ">")).join("\n");
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutView);
  },

  addCommands() {
    return {
      setCallout:
        (kind = "info") =>
        ({ commands }) =>
          commands.wrapIn(this.name, { kind }),
      toggleCallout:
        (kind = "info") =>
        ({ commands }) =>
          commands.toggleWrap(this.name, { kind }),
      unsetCallout:
        () =>
        ({ commands }) =>
          commands.lift(this.name),
    };
  },

  addKeyboardShortcuts() {
    return {
      // Backspace at the start of an empty callout lifts its content out.
      Backspace: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        if (!empty || $from.parentOffset > 0) return false;
        const depth = $from.depth - 1;
        if (depth < 1 || $from.node(depth).type.name !== this.name) return false;
        if ($from.index(depth) !== 0 || $from.parent.textContent) return false;
        return editor.commands.lift(this.name);
      },
    };
  },
});

export const calloutActions: EditorAction[] = [
  {
    id: "callout",
    label: "Callout",
    description: "Make a block stand out",
    icon: Info,
    keywords: ["note", "info", "warning", "tip", "alert", "admonition"],
    group: "Advanced",
    isAvailable: (e) => hasExtension(e, "callout"),
    isActive: (e) => e.isActive("callout"),
    run: (e) => e.chain().focus().toggleCallout().run(),
  },
];

export { Callout, CalloutView, isKind as isCalloutKind };
