"use client";

/**
 * Editor media — images (resizable from their corners) and embeds (YouTube,
 * Vimeo, Loom, or any https page in a sandboxed iframe).
 * `mediaExtensions()` gives the Image and Embed nodes; `mediaActions` insert
 * them from the slash menu (asking for a URL). Parts: EditorMediaForm (URL
 * field and upload), EditorMediaPopover (a toolbar button around the form).
 * Uploads go through `onUpload(file) → url`; without it, files become data URLs.
 *
 *   <RichTextEditor extensions={[...mediaExtensions()]}>
 *     <EditorToolbar><EditorMediaPopover onUpload={upload} /></EditorToolbar>
 */
import { Image } from "@tiptap/extension-image";
import { type Editor, mergeAttributes, Node } from "@tiptap/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { ImagePlus, SquarePlay, Upload } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorToolbarButton } from "@/registry/editor/ui/editor-toolbar";
import { type EditorAction, hasExtension } from "@/registry/editor/ui/rich-text-editor/actions";
import { useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    embed: {
      /** Inserts an embed; the URL is turned into its player URL when known. */
      setEmbed: (options: { src: string; title?: string }) => ReturnType;
    };
  }
}

/** A watch or share URL → the URL to put in an iframe. Only https pages are embedded. */
function toEmbedUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtube.com" && u.searchParams.get("v"))
    return `https://www.youtube-nocookie.com/embed/${u.searchParams.get("v")}`;
  if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed${u.pathname}`;
  if (host === "vimeo.com" && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
  if (host === "loom.com" && u.pathname.startsWith("/share/"))
    return `https://www.loom.com/embed/${u.pathname.slice("/share/".length)}`;
  return u.toString();
}

/** Stored or pasted HTML may carry any src: keep only https, never javascript: or data:. */
function safeEmbedSrc(src: unknown): string | null {
  if (typeof src !== "string") return null;
  try {
    return new URL(src).protocol === "https:" ? src : null;
  } catch {
    return null;
  }
}

const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      title: { default: null },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-embed] iframe",
        getAttrs: (el) => {
          const src = safeEmbedSrc(el.getAttribute("src"));
          return src ? { src, title: el.getAttribute("title") } : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      { "data-embed": "", class: "bibz-embed" },
      [
        "iframe",
        mergeAttributes(HTMLAttributes, {
          src: safeEmbedSrc(HTMLAttributes.src),
          loading: "lazy",
          allowfullscreen: "true",
          referrerpolicy: "strict-origin-when-cross-origin",
          sandbox: "allow-scripts allow-same-origin allow-popups allow-presentation",
        }),
      ],
    ];
  },

  renderMarkdown: (node) => `[${node.attrs?.title ?? node.attrs?.src}](${node.attrs?.src})`,

  addCommands() {
    return {
      setEmbed:
        ({ src, title }) =>
        ({ commands }) => {
          const url = toEmbedUrl(src);
          return url ? commands.insertContent({ type: this.name, attrs: { src: url, title: title ?? null } }) : false;
        },
    };
  },
});

export interface MediaExtensionsOptions {
  /** Resize images by their corners. Default true. */
  resize?: boolean;
  /** Accept `data:` image URLs (pasted or read from a file). Default true. */
  allowBase64?: boolean;
}

function mediaExtensions({ resize = true, allowBase64 = true }: MediaExtensionsOptions = {}) {
  return [
    Image.configure({
      allowBase64,
      HTMLAttributes: { class: "bibz-image" },
      resize: resize
        ? { enabled: true, directions: ["bottom-left", "bottom-right"], minWidth: 80, alwaysPreserveAspectRatio: true }
        : false,
    }),
    Embed,
  ];
}

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export interface EditorMediaFormProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  kind?: "image" | "embed";
  /** Stores a file and returns its URL. Default: a data URL. */
  onUpload?: (file: File) => Promise<string>;
  onDone?: () => void;
}

/** The URL field and upload button; inserts into the editor of the nearest RichTextEditor. */
function EditorMediaForm({ kind = "image", onUpload, onDone, className, ...props }: EditorMediaFormProps) {
  const editor = useRichTextEditor();
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const file = React.useRef<HTMLInputElement>(null);

  const insert = (src: string) => {
    if (!editor) return;
    const ok =
      kind === "embed"
        ? editor.chain().focus().setEmbed({ src }).run()
        : editor.chain().focus().setImage({ src }).run();
    if (!ok) return setError(kind === "embed" ? "Use an https link." : "This image cannot be inserted.");
    setUrl("");
    setError(null);
    onDone?.();
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      insert(await (onUpload ?? readAsDataUrl)(f));
    } catch {
      setError("Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-slot="editor-media-form" className={cn("flex flex-col gap-2", className)} {...props}>
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) insert(url.trim());
        }}
      >
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={kind === "embed" ? "https://youtube.com/watch?v=…" : "https://…/image.png"}
          aria-label={kind === "embed" ? "Embed URL" : "Image URL"}
          aria-invalid={error ? true : undefined}
          className="h-8"
        />
        <Button type="submit" size="sm" disabled={!url.trim()}>
          {kind === "embed" ? "Embed" : "Insert"}
        </Button>
      </form>
      {kind === "image" && (
        <>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files?.[0])} />
          <Button type="button" variant="outline" size="sm" loading={busy} onClick={() => file.current?.click()}>
            <Upload />
            Upload a file
          </Button>
        </>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export interface EditorMediaPopoverProps
  extends Omit<React.ComponentProps<typeof PopoverContent>, "children">,
    Pick<EditorMediaFormProps, "kind" | "onUpload"> {
  trigger?: React.ReactNode;
}

function EditorMediaPopover({ kind = "image", onUpload, trigger, className, ...props }: EditorMediaPopoverProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <EditorToolbarButton tooltip={kind === "embed" ? "Embed" : "Image"}>
            {kind === "embed" ? <SquarePlay /> : <ImagePlus />}
          </EditorToolbarButton>
        )}
      </PopoverTrigger>
      <PopoverContent
        data-slot="editor-media-popover"
        align="start"
        className={cn("w-80 p-2", className)}
        onCloseAutoFocus={(e) => e.preventDefault()}
        {...props}
      >
        <EditorMediaForm kind={kind} onUpload={onUpload} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

const promptFor = (editor: Editor, kind: "image" | "embed") => {
  const src = typeof window !== "undefined" ? window.prompt(kind === "embed" ? "Embed URL" : "Image URL") : null;
  if (!src) return;
  if (kind === "embed") editor.chain().focus().setEmbed({ src }).run();
  else editor.chain().focus().setImage({ src }).run();
};

/** Slash-menu entries. They ask for a URL with `window.prompt`; pass your own `run` for a dialog. */
export const mediaActions: EditorAction[] = [
  {
    id: "image",
    label: "Image",
    description: "Insert an image from a link",
    icon: ImagePlus,
    keywords: ["picture", "photo", "img"],
    group: "Media",
    isAvailable: (e) => hasExtension(e, "image"),
    run: (e) => promptFor(e, "image"),
  },
  {
    id: "embed",
    label: "Embed",
    description: "YouTube, Vimeo, Loom or a page",
    icon: SquarePlay,
    keywords: ["video", "youtube", "iframe", "vimeo", "loom"],
    group: "Media",
    isAvailable: (e) => hasExtension(e, "embed"),
    run: (e) => promptFor(e, "embed"),
  },
];

export { mediaExtensions, Embed, EditorMediaForm, EditorMediaPopover, toEmbedUrl };
