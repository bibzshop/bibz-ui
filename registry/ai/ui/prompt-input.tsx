"use client";

/**
 * Prompt input — the composer: a rounded surface around a growing textarea (or
 * `PromptInputEditor` for `@` mentions, `/` commands and other trigger menus), with a header for
 * attachments and a toolbar for tools and actions. Focus is quiet: the border firms up and a soft
 * ring appears. Under a component `effect` (or the page's), a halo of the accent turns around it while
 * the answer streams (`glass` frosts the surface, `dither` and `dot` draw the halo as a trame,
 * `grainient` grains it, `afterglow` widens it, `shimmer` sweeps a glint along the top edge);
 * `halo` lights it on focus too, `halo={false}` never. Buttons are concentric with the surface. Files come in by the add menu, paste or drop (the surface says so
 * while a file hovers it).
 * Keyboard: Enter sends, Shift+Enter breaks the line, Escape stops the answer, Backspace in an empty
 * field drops the last file. While an answer streams nothing is sent and the draft stays in the field;
 * with `queue` it is sent. A send that fails gives the draft back.
 * Props: `onSubmit({ text, files, mentions? })`, `status` (drives the submit button and the halo),
 * `queue`, `effect`, `halo`, `accept`, `multiple`, `maxFiles`, `maxFileSize`, `globalDrop`, `onError`.
 * Parts: `PromptInputHeader`, `PromptInputAttachments` (image tiles and file chips),
 * `PromptInputTextarea` (or your own `<textarea name="message">`), `PromptInputFooter`, `PromptInputTools`, `PromptInputButton` (`tooltip`,
 * `pressed`), `PromptInputActionMenu` + `Trigger` (a "+" that turns into "×") + `Content` +
 * `PromptInputActionMenuItem` / `PromptInputActionAddAttachments`, `PromptInputUsage` (a context
 * ring), `PromptInputSubmit` (`status`, `onStop` or `onClick`: send and stop cross-fade in place; empty → disabled).
 */
import { nanoid } from "nanoid";
import type {
  ChangeEventHandler,
  ClipboardEventHandler,
  ComponentProps,
  CSSProperties,
  FormEvent,
  FormEventHandler,
  HTMLAttributes,
  KeyboardEventHandler,
  MouseEvent,
  ReactNode,
  RefObject,
} from "react";
import { Children, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ChatStatus, FileUIPart } from "@/registry/ai/lib/ai-types";
import type { PromptMentionItem } from "@/registry/ai/lib/prompt-mentions";
import { buttonVariants } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Kbd } from "@/registry/base/ui/kbd";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  ArrowUpIcon,
  CheckIcon,
  FileArchiveIcon,
  FileCodeIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  MusicIcon,
  PaperclipIcon,
  PlusIcon,
  RotateCcwIcon,
  VideoIcon,
  XIcon,
} from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import {
  type ComponentEffect,
  cn,
  type EffectProp,
  effectClass,
  effectProps,
  useActiveEffect,
} from "@/registry/core/lib/utils";

// ============================================================================
// Helpers
// ============================================================================

const convertBlobUrlToDataUrl = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

/** A file's icon and tone: images, PDFs, sheets, code, audio, video, archives. */
function fileLook(mediaType = "", filename = "") {
  const ext = filename.includes(".") ? (filename.split(".").at(-1) ?? "").toLowerCase() : "";
  if (mediaType.startsWith("image/")) return { Icon: ImageIcon, tone: "var(--chart-2)", ext };
  if (mediaType === "application/pdf" || ext === "pdf") return { Icon: FileTextIcon, tone: "var(--destructive)", ext };
  if (/sheet|excel|csv/.test(mediaType) || ["csv", "xlsx", "xls", "numbers"].includes(ext)) {
    return { Icon: FileSpreadsheetIcon, tone: "var(--success)", ext };
  }
  if (mediaType.startsWith("audio/")) return { Icon: MusicIcon, tone: "var(--chart-4)", ext };
  if (mediaType.startsWith("video/")) return { Icon: VideoIcon, tone: "var(--chart-5)", ext };
  if (/zip|tar|gzip|compressed/.test(mediaType)) return { Icon: FileArchiveIcon, tone: "var(--warning)", ext };
  if (
    mediaType.startsWith("text/") ||
    /json|javascript|typescript|xml|yaml/.test(mediaType) ||
    ["ts", "tsx", "js", "jsx", "py", "go", "rs", "rb", "java", "json", "md", "yml", "yaml", "sql", "sh"].includes(ext)
  ) {
    return { Icon: FileCodeIcon, tone: "var(--info)", ext };
  }
  return { Icon: FileIcon, tone: "var(--muted-foreground)", ext };
}

function formatBytes(bytes: number | undefined): string | undefined {
  if (bytes === undefined) return undefined;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** 950 → "950", 12_400 → "12.4k", 1_000_000 → "1M". */
function formatCount(n: number): string {
  const short = (v: number, unit: string) => `${Number(v.toFixed(v < 10 ? 1 : 0))}${unit}`;
  if (Math.abs(n) >= 1_000_000) return short(n / 1_000_000, "M");
  if (Math.abs(n) >= 1_000) return short(n / 1_000, "k");
  return String(Math.round(n));
}

// The halo: one light in the accent, tinted by its two neighbours on the colour wheel, turning behind the surface.
const HALO_GRADIENT =
  "bg-[conic-gradient(from_0deg,var(--primary),oklch(from_var(--primary)_l_c_calc(h-34))_14%,transparent_38%,transparent_62%,oklch(from_var(--primary)_l_c_calc(h+34))_86%,var(--primary))]";
// An alpha noise used as a mask: the `grainient` halo.
const GRAIN_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")";

// The glow ring around the surface, per effect: how far, how soft, which trame.
const GLOW_BY_EFFECT: Record<ComponentEffect, string> = {
  none: "-inset-1.5 blur-lg opacity-15 group-data-busy/prompt:opacity-35",
  glass: "-inset-1.5 blur-xl opacity-10 group-data-busy/prompt:opacity-25",
  shimmer: "-inset-1.5 blur-lg opacity-15 group-data-busy/prompt:opacity-35",
  afterglow: "-inset-2.5 blur-xl opacity-25 group-data-busy/prompt:opacity-45",
  grainient: "-inset-2.5 blur-sm opacity-60 group-data-busy/prompt:opacity-90",
  dither: "-inset-1.5 dither-mask-50 opacity-55 group-data-busy/prompt:opacity-90",
  dot: "-inset-2 trame-dot opacity-60 group-data-busy/prompt:opacity-95",
};

// ============================================================================
// Context & Hooks
// ============================================================================

export interface AttachmentsContext {
  files: (FileUIPart & { id: string; size?: number })[];
  add: (files: File[] | FileList) => void;
  remove: (id: string) => void;
  clear: () => void;
  openFileDialog: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
}

const LocalAttachmentsContext = createContext<AttachmentsContext | null>(null);

export const usePromptInputAttachments = () => {
  const context = useContext(LocalAttachmentsContext);
  if (!context) {
    throw new Error("usePromptInputAttachments must be used within a PromptInput");
  }
  return context;
};

/** What the composer's parts share: its status, its effect, whether it holds text. */
export interface PromptInputState {
  status: ChatStatus | undefined;
  busy: boolean;
  /** Enter sends even while an answer streams. */
  queue: boolean;
  /** The effect in force: the `effect` prop, else the page's. */
  effect: ComponentEffect;
  hasText: boolean;
  setHasText: (hasText: boolean) => void;
  /** Puts the caret in the text field (at the end). */
  focus: () => void;
}

const PromptInputStateContext = createContext<PromptInputState | null>(null);

/** The composer's shared state; null outside a PromptInput. */
export const usePromptInputState = () => useContext(PromptInputStateContext);

export interface PromptInputMessage {
  text: string;
  files: FileUIPart[];
  /** The chips of a `PromptInputEditor`, in order. */
  mentions?: PromptMentionItem[];
}

/** How `PromptInputEditor` hands its content to the form; returns the unbind function. */
export interface PromptInputEditorBinding {
  read: () => { text: string; mentions: PromptMentionItem[] };
  clear: () => void;
  /** Puts back what `clear` took, when the send failed. Not over new words. */
  restore?: () => void;
}

const EditorBindingContext = createContext<((binding: PromptInputEditorBinding) => () => void) | null>(null);

/** Used by `PromptInputEditor`; null outside a PromptInput. */
export const usePromptInputEditorBinding = () => useContext(EditorBindingContext);

export type PromptInputProps = Omit<HTMLAttributes<HTMLFormElement>, "onSubmit" | "onError"> & {
  // e.g., "image/*" or leave undefined for any
  accept?: string;
  /** Accessible name of the hidden file picker. */
  attachLabel?: string;
  multiple?: boolean;
  // When true, accepts drops anywhere on document. Default false (opt-in).
  globalDrop?: boolean;
  // Render a hidden input with given name and keep it in sync for native form posts. Default false.
  syncHiddenInput?: boolean;
  // Minimal constraints
  maxFiles?: number;
  // bytes
  maxFileSize?: number;
  onError?: (err: { code: "max_files" | "max_file_size" | "accept"; message: string }) => void;
  onSubmit: (message: PromptInputMessage, event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  /** The answer's status: the halo turns faster while it streams, and the submit button follows. */
  status?: ChatStatus;
  /** The surface's material; defaults to the page's effect. */
  effect?: EffectProp;
  /** Send while an answer streams (the app queues or steers); else Enter keeps the draft. */
  queue?: boolean;
  /** The turning halo. Default: while an answer streams, under an effect; `true`: on focus too. */
  halo?: boolean;
  /** Shown over the surface while a file hovers it. */
  dropLabel?: string;
  /** Class of the surface (the rounded frame inside the form). */
  surfaceClassName?: string;
};

const CONTROL = "[data-slot=prompt-input-control]";
/** A field the app draws itself, in place of ours. */
const OWN_FIELD = "[name=message]:not([data-slot=prompt-input-control])";
const INTERACTIVE = "button, a, input, textarea, select, [contenteditable=true], [role=menuitem], [data-no-focus]";

export const PromptInput = ({
  className,
  accept,
  attachLabel = "Attach files",
  multiple,
  globalDrop,
  syncHiddenInput,
  maxFiles,
  maxFileSize,
  onError,
  onSubmit,
  status,
  effect,
  queue = false,
  halo: haloProp,
  dropLabel = "Drop to attach",
  surfaceClassName,
  children,
  onFocus,
  onBlur,
  onKeyDown,
  onInput,
  ...props
}: PromptInputProps) => {
  // Refs
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const fx = useActiveEffect(effect);
  const halo = haloProp ?? fx !== "none";
  const busy = status === "submitted" || status === "streaming";
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hasText, setHasText] = useState(false);

  const [files, setItems] = useState<(FileUIPart & { id: string; size?: number })[]>([]);
  const editorRef = useRef<PromptInputEditorBinding | null>(null);
  const bindEditor = useCallback((binding: PromptInputEditorBinding) => {
    editorRef.current = binding;
    return () => {
      if (editorRef.current === binding) editorRef.current = null;
    };
  }, []);

  // The app's own field says nothing here: its text is read when it is typed in, and at each render.
  const readOwnField = useCallback((field: Element | null | undefined) => {
    if (field?.matches(OWN_FIELD)) setHasText((field as HTMLTextAreaElement).value.trim() !== "");
  }, []);
  useEffect(() => readOwnField(formRef.current?.querySelector(OWN_FIELD)));

  // The words of a send that failed. They go back after a render, not at once: an app that clears its own
  // `value` while sending has not emptied the field yet when the send fails straight away.
  const [failed, setFailed] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!failed) return;
    if (editorRef.current) {
      editorRef.current.restore?.();
      return;
    }
    const textarea = formRef.current?.querySelector<HTMLTextAreaElement>("textarea[name='message']");
    // New words were typed meanwhile: they win.
    if (textarea?.value !== "") return;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(textarea, failed.text);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }, [failed]);

  // Keep a ref to files for cleanup on unmount (avoids stale closure)
  const filesRef = useRef(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  const openFileDialog = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const focusControl = useCallback(() => {
    const control = formRef.current?.querySelector<HTMLElement>(CONTROL);
    if (!control) return;
    control.focus({ preventScroll: true });
    if (control instanceof HTMLTextAreaElement) {
      const end = control.value.length;
      control.setSelectionRange(end, end);
    } else {
      const selection = document.getSelection();
      const range = document.createRange();
      range.selectNodeContents(control);
      range.collapse(false);
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  }, []);

  const matchesAccept = useCallback(
    (f: File) => {
      if (!accept || accept.trim() === "") {
        return true;
      }

      const patterns = accept
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      return patterns.some((pattern) => {
        if (pattern.endsWith("/*")) {
          // e.g: image/* -> image/
          const prefix = pattern.slice(0, -1);
          return f.type.startsWith(prefix);
        }
        return f.type === pattern;
      });
    },
    [accept],
  );

  const add = useCallback(
    (fileList: File[] | FileList) => {
      const incoming = [...fileList];
      const accepted = incoming.filter((f) => matchesAccept(f));
      if (incoming.length && accepted.length === 0) {
        onError?.({
          code: "accept",
          message: "No files match the accepted types.",
        });
        return;
      }
      const withinSize = (f: File) => (maxFileSize ? f.size <= maxFileSize : true);
      const sized = accepted.filter(withinSize);
      if (accepted.length > 0 && sized.length === 0) {
        onError?.({
          code: "max_file_size",
          message: "All files exceed the maximum size.",
        });
        return;
      }

      setItems((prev) => {
        const capacity = typeof maxFiles === "number" ? Math.max(0, maxFiles - prev.length) : undefined;
        const capped = typeof capacity === "number" ? sized.slice(0, capacity) : sized;
        if (typeof capacity === "number" && sized.length > capacity) {
          onError?.({
            code: "max_files",
            message: "Too many files. Some were not added.",
          });
        }
        const next: (FileUIPart & { id: string; size?: number })[] = [];
        for (const file of capped) {
          next.push({
            filename: file.name,
            id: nanoid(),
            mediaType: file.type,
            size: file.size,
            type: "file",
            url: URL.createObjectURL(file),
          });
        }
        return [...prev, ...next];
      });
    },
    [matchesAccept, maxFiles, maxFileSize, onError],
  );

  const remove = useCallback(
    (id: string) =>
      setItems((prev) => {
        const found = prev.find((file) => file.id === id);
        if (found?.url) {
          URL.revokeObjectURL(found.url);
        }
        return prev.filter((file) => file.id !== id);
      }),
    [],
  );

  const clearAttachments = useCallback(
    () =>
      setItems((prev) => {
        for (const file of prev) {
          if (file.url) {
            URL.revokeObjectURL(file.url);
          }
        }
        return [];
      }),
    [],
  );

  // Note: File input cannot be programmatically set for security reasons
  // The syncHiddenInput prop is no longer functional
  useEffect(() => {
    if (syncHiddenInput && inputRef.current && files.length === 0) {
      inputRef.current.value = "";
    }
  }, [files, syncHiddenInput]);

  // Drops: on the form (default) or anywhere on the page (`globalDrop`).
  useEffect(() => {
    const target: HTMLElement | Document | null = globalDrop ? document : formRef.current;
    const form = formRef.current;
    if (!target || !form) return;
    const hasFiles = (e: DragEvent) => Boolean(e.dataTransfer?.types?.includes("Files"));
    const onDragOver = (e: DragEvent) => {
      if (hasFiles(e)) {
        e.preventDefault();
        setDragging(true);
      }
    };
    const onDragLeave = (e: DragEvent) => {
      const next = e.relatedTarget as Node | null;
      if (!next || !form.contains(next)) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      setDragging(false);
      if (hasFiles(e)) {
        e.preventDefault();
      }
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        add(e.dataTransfer.files);
      }
    };
    const t = target as HTMLElement;
    t.addEventListener("dragover", onDragOver);
    t.addEventListener("dragleave", onDragLeave);
    t.addEventListener("drop", onDrop);
    return () => {
      t.removeEventListener("dragover", onDragOver);
      t.removeEventListener("dragleave", onDragLeave);
      t.removeEventListener("drop", onDrop);
    };
  }, [add, globalDrop]);

  useEffect(
    () => () => {
      for (const f of filesRef.current) {
        if (f.url) {
          URL.revokeObjectURL(f.url);
        }
      }
    },
    [],
  );

  const handleChange: ChangeEventHandler<HTMLInputElement> = useCallback(
    (event) => {
      if (event.currentTarget.files) {
        add(event.currentTarget.files);
      }
      // Reset input value to allow selecting files that were previously removed
      event.currentTarget.value = "";
    },
    [add],
  );

  const attachmentsCtx = useMemo<AttachmentsContext>(
    () => ({
      add,
      clear: clearAttachments,
      fileInputRef: inputRef,
      files,
      openFileDialog,
      remove,
    }),
    [files, add, remove, clearAttachments, openFileDialog],
  );

  const stateCtx = useMemo<PromptInputState>(
    () => ({ status, busy, queue, effect: fx, hasText, setHasText, focus: focusControl }),
    [status, busy, queue, fx, hasText, focusControl],
  );

  const handleSubmit: FormEventHandler<HTMLFormElement> = useCallback(
    (event) => {
      event.preventDefault();
      if (busy && !queue) return;

      const form = event.currentTarget;
      const fromEditor = editorRef.current?.read();
      const text = (() => {
        if (fromEditor) return fromEditor.text;
        const textarea = form.querySelector<HTMLTextAreaElement>("textarea[name='message']");
        if (textarea) return textarea.value;
        const formData = new FormData(form);
        return (formData.get("message") as string) || "";
      })();

      // Reset form immediately after capturing text to avoid race condition
      // where user input during async blob conversion would be lost
      form.reset();
      editorRef.current?.clear();
      if (!fromEditor) setHasText(false);
      const restore = () => setFailed({ text });

      void (async () => {
        try {
          // Convert blob URLs to data URLs asynchronously
          const convertedFiles: FileUIPart[] = await Promise.all(
            files.map(async ({ id: _id, size: _size, ...item }) => {
              void _id;
              void _size;
              if (item.url?.startsWith("blob:")) {
                const dataUrl = await convertBlobUrlToDataUrl(item.url);
                // If conversion failed, keep the original blob URL
                return {
                  ...item,
                  url: dataUrl ?? item.url,
                };
              }
              return item;
            }),
          );

          const result = onSubmit(
            fromEditor
              ? { files: convertedFiles, text, mentions: fromEditor.mentions }
              : { files: convertedFiles, text },
            event,
          );

          // Handle both sync and async onSubmit
          if (result instanceof Promise) {
            try {
              await result;
              clearAttachments();
            } catch {
              restore();
            }
          } else {
            // Sync function completed without throwing, clear inputs
            clearAttachments();
          }
        } catch {
          restore();
        }
      })();
    },
    [files, onSubmit, clearAttachments, busy, queue],
  );

  const lit = halo && (busy || (focused && haloProp === true));

  return (
    <LocalAttachmentsContext.Provider value={attachmentsCtx}>
      <PromptInputStateContext.Provider value={stateCtx}>
        <EditorBindingContext.Provider value={bindEditor}>
          <input
            accept={accept}
            aria-label={attachLabel}
            className="hidden"
            multiple={multiple}
            onChange={handleChange}
            ref={inputRef}
            title={attachLabel}
            type="file"
          />
          <form
            data-slot="prompt-input"
            data-status={status}
            data-focused={focused || undefined}
            data-busy={busy || undefined}
            data-effect={fx}
            className={cn(
              "group/prompt relative isolate w-full [--prompt-radius:min(calc(var(--card-radius)*1.5),1.5rem)]",
              // Eight pixels in from the edge: the corner of a control follows the surface's, unless the style's is rounder.
              "[--prompt-control-radius:max(var(--button-radius),calc(var(--prompt-radius)-0.5rem))]",
              className,
            )}
            onSubmit={handleSubmit}
            onFocus={(event) => {
              onFocus?.(event);
              setFocused(true);
            }}
            onBlur={(event) => {
              onBlur?.(event);
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
            }}
            onInput={(event) => {
              onInput?.(event);
              readOwnField(event.target as Element);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.key !== "Escape" || event.defaultPrevented || !busy) return;
              // Not from a menu: its events bubble here through the React tree.
              if (!event.currentTarget.contains(event.target as Node)) return;
              const stop = event.currentTarget.querySelector<HTMLElement>("[data-slot=prompt-input-submit][data-stop]");
              if (!stop) return;
              event.preventDefault();
              stop.click();
            }}
            ref={formRef}
            {...props}
          >
            {halo ? (
              <span
                aria-hidden
                data-slot="prompt-input-halo"
                className={cn(
                  "-z-10 pointer-events-none absolute inset-0 rounded-(--prompt-radius) opacity-0 transition-opacity duration-slow ease-standard",
                  lit && "opacity-100",
                )}
              >
                <span
                  className={cn(
                    "absolute overflow-hidden rounded-[calc(var(--prompt-radius)+0.5rem)]",
                    GLOW_BY_EFFECT[fx],
                  )}
                  style={fx === "grainient" ? { maskImage: GRAIN_MASK, WebkitMaskImage: GRAIN_MASK } : undefined}
                >
                  <HaloSpinner />
                </span>
                <span className="-inset-px absolute overflow-hidden rounded-[calc(var(--prompt-radius)+1px)] p-px opacity-60 group-data-busy/prompt:opacity-100 [mask:linear-gradient(var(--background)_0_0)_content-box_exclude,linear-gradient(var(--background)_0_0)]">
                  <HaloSpinner />
                </span>
              </span>
            ) : null}
            <div
              data-slot="prompt-input-surface"
              {...effectProps(effect)}
              className={cn(
                "@container/prompt relative flex w-full min-w-0 flex-col rounded-(--prompt-radius) border border-line bg-surface-raised surface-raised text-foreground shadow-(--card-shadow)",
                "transition-[border-color,box-shadow,background-color] duration-base ease-standard",
                "hover:border-line-strong",
                lit ? "border-transparent!" : focused && "border-ring! ring-[3px] ring-ring/20",
                effectClass(fx),
                surfaceClassName,
              )}
              onMouseDown={(event) => {
                const target = event.target as HTMLElement;
                if (target.closest(INTERACTIVE) || target.closest(CONTROL)) return;
                event.preventDefault();
                focusControl();
              }}
            >
              {fx === "shimmer" && busy ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-6 top-0 h-px overflow-hidden motion-reduced:hidden"
                >
                  <span className="block h-full w-1/3 animate-[bibz-fx-shimmer-sweep_1.8s_ease-in-out_infinite] bg-linear-to-r from-transparent via-primary to-transparent" />
                </span>
              ) : null}
              {children}
              {dragging ? (
                <div
                  aria-hidden
                  data-slot="prompt-input-drop"
                  className="absolute -inset-px z-10 flex animate-in items-center justify-center gap-2 rounded-[inherit] border-2 border-primary border-dashed bg-[color-mix(in_oklab,var(--primary)_8%,var(--surface-raised))] font-medium text-primary text-sm duration-fast ease-enter fade-in-0 motion-reduced:animate-none"
                >
                  <PaperclipIcon className="size-4" />
                  {dropLabel}
                </div>
              ) : null}
            </div>
          </form>
        </EditorBindingContext.Provider>
      </PromptInputStateContext.Provider>
    </LocalAttachmentsContext.Provider>
  );
};

/** The rotating gradient inside a halo layer: slow on focus, quicker while streaming. */
function HaloSpinner() {
  return (
    <span
      className={cn(
        "absolute top-1/2 left-1/2 aspect-square w-[max(150%,24rem)] -translate-x-1/2 -translate-y-1/2",
        HALO_GRADIENT,
        "animate-[spin_10s_linear_infinite] group-data-busy/prompt:animate-[spin_3.2s_linear_infinite] motion-reduced:animate-none!",
      )}
    />
  );
}

export type PromptInputBodyProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputBody = ({ className, ...props }: PromptInputBodyProps) => (
  <div data-slot="prompt-input-body" className={cn("contents", className)} {...props} />
);

export type PromptInputAttachmentsProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Renders one attachment; defaults to `PromptInputAttachment`. */
  children?: (attachment: FileUIPart & { id: string }) => ReactNode;
};

/** The files attached so far: image tiles and file chips in a row that scrolls sideways. */
export const PromptInputAttachments = ({ className, children, ...props }: PromptInputAttachmentsProps) => {
  const attachments = usePromptInputAttachments();
  if (attachments.files.length === 0) {
    return null;
  }
  return (
    <div
      data-slot="prompt-input-attachments"
      className={cn(
        "-mx-1 -mt-1.5 flex w-[calc(100%+0.5rem)] snap-x items-center gap-2 overflow-x-auto px-1 pt-1.5 pb-1 [scrollbar-width:none]",
        className,
      )}
      {...props}
    >
      {attachments.files.map((file) =>
        children ? (
          <span key={file.id} className="shrink-0 snap-start">
            {children(file)}
          </span>
        ) : (
          <PromptInputAttachment data={file} key={file.id} />
        ),
      )}
    </div>
  );
};

export type PromptInputAttachmentProps = HTMLAttributes<HTMLDivElement> & {
  data: FileUIPart & { id: string; size?: number };
  removeLabel?: string;
};

// Twelve pixels in from the surface's edge.
const TILE_RADIUS =
  "[--tile-radius:max(min(var(--shape-md),0.5rem),calc(var(--prompt-radius,var(--card-radius))-0.75rem))]";

/** One attached file: an image as a square tile, any other file as a chip with its type's icon. */
export const PromptInputAttachment = ({
  data,
  removeLabel = "Remove attachment",
  className,
  ...props
}: PromptInputAttachmentProps) => {
  const attachments = usePromptInputAttachments();
  const isImage = Boolean(data.mediaType?.startsWith("image/") && data.url);
  const look = fileLook(data.mediaType, data.filename);
  const meta = [look.ext.toUpperCase() || undefined, formatBytes(data.size)].filter(Boolean).join(" · ");
  const remove = (
    <button
      aria-label={`${removeLabel}: ${data.filename ?? "file"}`}
      className={cn(
        "absolute -top-1.5 -right-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-inverse text-inverse-foreground outline-none ring-2 ring-surface-raised transition-[opacity,scale] duration-fast",
        "opacity-0 group-hover/attachment:opacity-100 group-focus-within/attachment:opacity-100 pointer-coarse:size-6 pointer-coarse:opacity-100 focus-visible:opacity-100 focus-visible:ring-ring active:scale-90",
        "before:absolute before:-inset-2 before:content-['']",
      )}
      onClick={() => attachments.remove(data.id)}
      title={removeLabel}
      type="button"
    >
      <XIcon className="size-3" />
    </button>
  );
  if (isImage) {
    return (
      <div
        data-slot="prompt-input-attachment"
        data-kind="image"
        title={data.filename}
        className={cn("group/attachment relative size-14 shrink-0 animate-pop-in snap-start", TILE_RADIUS, className)}
        {...props}
      >
        <img
          alt={data.filename ?? ""}
          className="size-full rounded-(--tile-radius) object-cover outline-1 -outline-offset-1 outline-[color-mix(in_oklab,var(--text)_10%,transparent)]"
          src={data.url}
        />
        {remove}
      </div>
    );
  }
  return (
    <div
      data-slot="prompt-input-attachment"
      data-kind="file"
      title={data.filename}
      style={{ "--tone": look.tone } as CSSProperties}
      className={cn(
        "group/attachment relative flex h-14 w-52 max-w-[70vw] shrink-0 animate-pop-in snap-start items-center gap-2.5 rounded-(--tile-radius) border border-line bg-surface-sunken p-[7px] pr-3 text-xs",
        TILE_RADIUS,
        className,
      )}
      {...props}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[max(2px,calc(var(--tile-radius)-7px))] bg-[color-mix(in_oklab,var(--tone)_15%,transparent)] text-(--tone)">
        <look.Icon className="size-4.5" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate font-medium text-foreground text-sm">{data.filename ?? "file"}</span>
        {meta ? <span className="truncate text-muted-foreground">{meta}</span> : null}
      </span>
      {remove}
    </div>
  );
};

/** As long as the padding: nothing fades at rest, and a long draft melts at the edges as it scrolls. */
export const promptInputFade =
  "[mask-image:linear-gradient(to_bottom,transparent,black_0.875rem,black_calc(100%-0.375rem),transparent)]";

export type PromptInputTextareaProps = ComponentProps<"textarea">;

export const PromptInputTextarea = ({
  onChange,
  onKeyDown,
  className,
  placeholder = "What would you like to know?",
  value,
  defaultValue,
  ...props
}: PromptInputTextareaProps) => {
  const attachments = usePromptInputAttachments();
  const state = usePromptInputState();
  const setHasText = state?.setHasText;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [isComposing, setIsComposing] = useState(false);

  // A controlled value (dictation, a draft restored) counts as text, not only typing.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read when the value changes from outside.
  useEffect(() => {
    setHasText?.((ref.current?.value ?? "").trim() !== "");
  }, [value, defaultValue, setHasText]);

  // Where CSS cannot size a field to its content, grow it by hand.
  const grow = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el || typeof CSS === "undefined" || CSS.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read when the value changes from outside.
  useEffect(() => grow(ref.current), [value, grow]);

  const handleKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = useCallback(
    (e) => {
      // Call the external onKeyDown handler first
      onKeyDown?.(e);

      // If the external handler prevented default, don't run internal logic
      if (e.defaultPrevented) {
        return;
      }

      if (e.key === "Enter") {
        if (isComposing || e.nativeEvent.isComposing) {
          return;
        }
        if (e.shiftKey) {
          return;
        }
        e.preventDefault();

        // Check if the submit button is disabled before submitting
        const { form } = e.currentTarget;
        const submitButton = form?.querySelector('button[type="submit"]') as HTMLButtonElement | null;
        if (submitButton?.disabled || (state?.busy && !state.queue)) {
          return;
        }

        if (form) {
          if (typeof form.requestSubmit === "function") {
            form.requestSubmit(submitButton ?? undefined);
          } else {
            form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
          }
        }
      }

      // Remove last attachment when Backspace is pressed and textarea is empty
      if (e.key === "Backspace" && e.currentTarget.value === "" && attachments.files.length > 0) {
        e.preventDefault();
        const lastAttachment = attachments.files.at(-1);
        if (lastAttachment) {
          attachments.remove(lastAttachment.id);
        }
      }
    },
    [onKeyDown, isComposing, attachments, state?.busy, state?.queue],
  );

  const handlePaste: ClipboardEventHandler<HTMLTextAreaElement> = useCallback(
    (event) => {
      const items = event.clipboardData?.items;

      if (!items) {
        return;
      }

      const files: File[] = [];

      for (const item of items) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            files.push(file);
          }
        }
      }

      if (files.length > 0) {
        event.preventDefault();
        attachments.add(files);
      }
    },
    [attachments],
  );

  const handleCompositionEnd = useCallback(() => setIsComposing(false), []);
  const handleCompositionStart = useCallback(() => setIsComposing(true), []);

  return (
    <textarea
      ref={ref}
      data-slot="prompt-input-control"
      className={cn(
        "field-sizing-content max-h-[min(40dvh,15rem)] min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-1.5 text-base leading-relaxed caret-[var(--primary-ink)] outline-none [scrollbar-width:thin] placeholder:text-subtle-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:text-[0.9375rem]",
        promptInputFade,
        className,
      )}
      name="message"
      onCompositionEnd={handleCompositionEnd}
      onCompositionStart={handleCompositionStart}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      placeholder={placeholder}
      rows={1}
      value={value}
      defaultValue={defaultValue}
      {...props}
      onChange={(event) => {
        setHasText?.(event.currentTarget.value.trim() !== "");
        grow(event.currentTarget);
        onChange?.(event);
      }}
    />
  );
};

export type PromptInputHeaderProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputHeader = ({ className, ...props }: PromptInputHeaderProps) => (
  <div
    data-slot="prompt-input-header"
    className={cn("order-first flex flex-wrap items-center gap-1 px-3 pt-3 empty:hidden", className)}
    {...props}
  />
);

export type PromptInputFooterProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputFooter = ({ className, ...props }: PromptInputFooterProps) => (
  <div
    data-slot="prompt-input-footer"
    className={cn("flex min-w-0 items-center justify-between gap-1.5 px-2 pt-1 pb-2", className)}
    {...props}
  />
);

export type PromptInputToolsProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputTools = ({ className, ...props }: PromptInputToolsProps) => (
  <div
    data-slot="prompt-input-tools"
    className={cn(
      // The margin gives the focus rings and the shadows of the buttons room inside the scroller.
      "-m-1.5 flex min-w-0 items-center gap-0.5 overflow-x-auto p-1.5 [scrollbar-width:none] sm:gap-1 [&:last-child:not(:first-child)]:shrink-0 [&:last-child:not(:first-child)]:overflow-visible",
      className,
    )}
    {...props}
  />
);

export type PromptInputButtonTooltip =
  | string
  | {
      content: ReactNode;
      shortcut?: string;
      side?: ComponentProps<typeof TooltipContent>["side"];
    };

type ButtonSize = "icon" | "label";
type ButtonVariant = "ghost" | "outline" | "default" | "secondary";

/** The toolbar button look, for your own buttons (a dictation button, a link) to match. */
export function promptInputButtonClass({
  size = "icon",
  variant = "ghost",
}: {
  size?: ButtonSize;
  variant?: ButtonVariant;
} = {}): string {
  return cn(
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-[var(--prompt-control-radius,var(--button-radius))] text-[0.8125rem] [font-weight:var(--button-weight)] outline-none press",
    "focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
    size === "icon" ? "size-8 pointer-coarse:size-10" : "h-8 px-2.5 pointer-coarse:h-10 pointer-coarse:px-3.5",
    variant === "default" && "bg-primary bg-[image:var(--button-sheen)] text-primary-foreground hover:bg-primary/90",
    variant === "secondary" && "bg-secondary text-secondary-foreground hover:bg-accent",
    (variant === "ghost" || variant === "outline") &&
      "text-muted-foreground hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground",
    variant === "outline" && "shadow-[inset_0_0_0_1px_var(--color-line)]",
    // A tool that is on wears the accent (or `--tool-tone`).
    "aria-pressed:bg-[color-mix(in_oklab,var(--tool-tone,var(--primary))_10%,transparent)] aria-pressed:text-(--tool-tone,var(--primary-ink)) aria-pressed:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tool-tone,var(--primary))_24%,transparent)] aria-pressed:hover:bg-[color-mix(in_oklab,var(--tool-tone,var(--primary))_16%,transparent)]",
    // A narrow composer keeps a labelled tool's icon only.
    size === "label" &&
      "@max-[30rem]/prompt:size-8 @max-[30rem]/prompt:px-0 @max-[30rem]/prompt:pointer-coarse:size-10 @max-[30rem]/prompt:[&>[data-slot=prompt-input-button-label]]:sr-only",
  );
}

export type PromptInputButtonProps = Omit<ComponentProps<"button">, "size"> & {
  tooltip?: PromptInputButtonTooltip;
  /** A tool that stays on (web search, deep research): tinted while pressed. */
  pressed?: boolean;
  /** `icon` (default with one child) or a labelled pill; older sizes ("icon-sm", "sm"…) still work. */
  size?: ButtonSize | "icon-sm" | "icon-xs" | "sm" | "xs";
  variant?: ButtonVariant;
  asChild?: boolean;
};

export const PromptInputButton = ({
  variant = "ghost",
  className,
  size,
  tooltip,
  pressed,
  asChild = false,
  ...props
}: PromptInputButtonProps) => {
  const count = Children.count(props.children);
  const resolved: ButtonSize =
    size === undefined ? (count > 1 ? "label" : "icon") : size.startsWith("icon") ? "icon" : "label";
  const Comp = asChild ? Slot : "button";
  const { children, ...rest } = props;
  // Text children get a span, so a narrow composer can keep only the icon.
  const content =
    asChild || resolved === "icon"
      ? children
      : Children.map(children, (child) =>
          typeof child === "string" ? <span data-slot="prompt-input-button-label">{child.trim()}</span> : child,
        );

  const button = (
    <Comp
      data-slot="prompt-input-button"
      data-size={resolved}
      type="button"
      aria-pressed={pressed}
      className={cn(promptInputButtonClass({ size: resolved, variant }), className)}
      {...rest}
    >
      {content}
    </Comp>
  );

  // An icon-only button says what it does on hover, from its label when no tooltip is given.
  const label = props["aria-label"];
  const tip = tooltip ?? (resolved === "icon" && typeof label === "string" ? label : undefined);
  if (!tip) {
    return button;
  }

  const tooltipContent = typeof tip === "string" ? tip : tip.content;
  const shortcut = typeof tip === "string" ? undefined : tip.shortcut;
  const side = typeof tip === "string" ? "top" : (tip.side ?? "top");

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side={side}>
          {tooltipContent}
          {shortcut && <Kbd className="ml-1">{shortcut}</Kbd>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export type PromptInputActionMenuProps = ComponentProps<typeof DropdownMenu>;
export const PromptInputActionMenu = (props: PromptInputActionMenuProps) => <DropdownMenu {...props} />;

export type PromptInputActionMenuTriggerProps = PromptInputButtonProps;

/** The add button: a "+" that turns into "×" while its menu is open. */
export const PromptInputActionMenuTrigger = ({
  className,
  children,
  "aria-label": ariaLabel = "Add files and tools",
  ...props
}: PromptInputActionMenuTriggerProps) => (
  <DropdownMenuTrigger asChild>
    <PromptInputButton
      aria-label={ariaLabel}
      className={cn(
        "[&>svg]:transition-transform [&>svg]:duration-base [&>svg]:ease-standard data-[state=open]:[&>svg]:rotate-45",
        className,
      )}
      {...props}
    >
      {children ?? <PlusIcon />}
    </PromptInputButton>
  </DropdownMenuTrigger>
);

export type PromptInputActionMenuContentProps = ComponentProps<typeof DropdownMenuContent>;

export const PromptInputActionMenuContent = ({ className, ...props }: PromptInputActionMenuContentProps) => {
  const state = usePromptInputState();
  return (
    <DropdownMenuContent
      data-slot="prompt-input-action-menu"
      align="start"
      side="top"
      sideOffset={10}
      collisionPadding={8}
      className={cn("w-72 max-w-[calc(100vw-1rem)]", state?.effect === "glass" && effectClass("glass"), className)}
      {...props}
    />
  );
};

export type PromptInputActionMenuItemProps = ComponentProps<typeof DropdownMenuItem> & {
  icon?: ReactNode;
  /** A second, muted line. */
  description?: ReactNode;
  /** The icon tile's colour, a CSS colour token (`var(--info)`); the primary by default. */
  tone?: string;
  /** A tool that is on: a check at the right. */
  checked?: boolean;
  /** At the right: a shortcut or a badge. */
  hint?: ReactNode;
};

/** A row of the add menu: a tinted icon tile, a label, a description, a check when on. */
export const PromptInputActionMenuItem = ({
  icon,
  description,
  tone = "var(--primary)",
  checked,
  hint,
  className,
  children,
  style,
  ...props
}: PromptInputActionMenuItemProps) => (
  <DropdownMenuItem
    data-slot="prompt-input-action-menu-item"
    data-checked={checked || undefined}
    style={{ "--tone": tone, ...style } as CSSProperties}
    className={cn("gap-2.5 px-1.5 py-1.5 pointer-coarse:min-h-12", className)}
    {...props}
  >
    {icon ? (
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-[min(var(--shape-md),max(var(--shape-sm),calc(var(--overlay-radius)-10px)))] bg-[color-mix(in_oklab,var(--tone)_12%,transparent)] [&_svg]:size-4 [&_svg]:text-(--tone)!"
      >
        {icon}
      </span>
    ) : null}
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-foreground">{children}</span>
      {description ? <span className="truncate text-muted-foreground text-xs">{description}</span> : null}
    </span>
    {hint ? <span className="shrink-0 text-subtle-foreground text-xs">{hint}</span> : null}
    {checked ? <CheckIcon aria-hidden className="size-4 shrink-0 text-primary!" /> : null}
  </DropdownMenuItem>
);

export type PromptInputActionAddAttachmentsProps = Omit<PromptInputActionMenuItemProps, "icon"> & {
  label?: string;
};

export const PromptInputActionAddAttachments = ({
  label = "Add photos or files",
  description = "Images, PDFs, code, sheets",
  ...props
}: PromptInputActionAddAttachmentsProps) => {
  const attachments = usePromptInputAttachments();

  const handleSelect = useCallback(
    (e: Event) => {
      e.preventDefault();
      attachments.openFileDialog();
    },
    [attachments],
  );

  return (
    <PromptInputActionMenuItem
      icon={<PaperclipIcon />}
      description={description}
      tone="var(--info)"
      {...props}
      onSelect={handleSelect}
    >
      {label}
    </PromptInputActionMenuItem>
  );
};

export type PromptInputUsageProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Tokens used so far. */
  used: number;
  /** The context window. */
  total: number;
  /** The tooltip's first line. */
  label?: string;
  /** The percentage beside the ring: always, never, or once the composer is wide enough (default). */
  showValue?: boolean | "auto";
};

/**
 * How full the context is: a small ring (primary, then warning from 60 %, danger from 85 %) with
 * the numbers on hover. Dotted under the `dot` effect, stepped under `dither`.
 */
export const PromptInputUsage = ({
  used,
  total,
  label = "Context",
  showValue = "auto",
  className,
  ...props
}: PromptInputUsageProps) => {
  const state = usePromptInputState();
  const fx = useActiveEffect(state?.effect);
  const ratio = total > 0 ? Math.min(1, Math.max(0, used / total)) : 0;
  const tone = ratio >= 0.85 ? "var(--destructive)" : ratio >= 0.6 ? "var(--warning)" : "var(--primary)";
  const size = 18;
  const r = 7;
  const length = 2 * Math.PI * r;
  const percent = Math.round(ratio * 100);
  // Under `dot` and `dither` the ring is twelve marks, lit up to the ratio.
  const marks = fx === "dot" || fx === "dither" ? 12 : 0;
  const lit = Math.round(ratio * marks);
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            role="meter"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={used}
            aria-valuetext={`${formatCount(used)} / ${formatCount(total)} (${percent}%)`}
            data-slot="prompt-input-usage"
            className={cn(
              "flex h-8 shrink-0 cursor-default items-center gap-1.5 rounded-[var(--prompt-control-radius,var(--button-radius))] px-1.5 text-muted-foreground text-xs tabular-nums outline-none transition-colors duration-fast hover:bg-accent hover:text-accent-foreground pointer-coarse:h-10 @max-[22rem]/prompt:hidden",
              className,
            )}
            style={{ "--tone": tone } as CSSProperties}
            {...props}
          >
            <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
              {marks > 0 ? (
                Array.from({ length: marks }, (_, i) => {
                  const angle = (i / marks) * 2 * Math.PI;
                  const x = size / 2 + r * Math.cos(angle);
                  const y = size / 2 + r * Math.sin(angle);
                  const on = i < lit;
                  return fx === "dot" ? (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={1.15}
                      className={on ? "fill-(--tone)" : "fill-muted-foreground/30"}
                    />
                  ) : (
                    <rect
                      key={i}
                      x={x - 1.1}
                      y={y - 1.1}
                      width={2.2}
                      height={2.2}
                      className={on ? "fill-(--tone)" : "fill-muted-foreground/30"}
                    />
                  );
                })
              ) : (
                <>
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={2.25}
                    className="stroke-muted-foreground/20"
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={2.25}
                    strokeLinecap="round"
                    strokeDasharray={`${length} ${length}`}
                    strokeDashoffset={length * (1 - ratio)}
                    className="stroke-(--tone) transition-[stroke-dashoffset] duration-slow ease-standard"
                  />
                </>
              )}
            </svg>
            {showValue ? (
              <span className={cn(showValue === "auto" && "hidden @[34rem]/prompt:inline")}>{percent}%</span>
            ) : null}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top">
          <span className="font-medium">{label}</span>
          <span className="ml-2 tabular-nums">
            {formatCount(used)} / {formatCount(total)} · {percent}%
          </span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export type PromptInputSubmitProps = Omit<ComponentProps<"button">, "size"> & {
  status?: ChatStatus;
  /** Stops the answer. Without it, `onClick` gets the click while an answer comes. */
  onStop?: () => void;
  submitLabel?: string;
  stopLabel?: string;
  /** Kept for compatibility: the submit button has one look. */
  variant?: string;
  /** Kept for compatibility: the submit button has one size (larger under a coarse pointer). */
  size?: string;
};

const FACE =
  "absolute inset-0 flex items-center justify-center transition-[opacity,scale,translate] duration-base ease-enter motion-reduced:transition-opacity";

/**
 * Send, in the style's own button: disabled while the composer is empty. While an answer comes the
 * arrow leaves upward and a square takes its place, inside a thin turning trace; with `queue`, a draft
 * turns it back into send.
 */
export const PromptInputSubmit = ({
  className,
  variant: _variant,
  size: _size,
  status: statusProp,
  onStop,
  onClick,
  submitLabel = "Send",
  stopLabel = "Stop",
  children,
  disabled,
  ...props
}: PromptInputSubmitProps) => {
  void _variant;
  void _size;
  const state = usePromptInputState();
  const attachments = useContext(LocalAttachmentsContext);
  const status = statusProp ?? state?.status;
  const generating = status === "submitted" || status === "streaming";
  const empty = state !== null && !state.hasText && (attachments?.files.length ?? 0) === 0;
  const stops = generating && !(state?.queue && !empty);
  const canStop = Boolean(onStop ?? onClick);
  const isDisabled = disabled ?? (stops ? !canStop : empty);
  const label = stops ? stopLabel : submitLabel;

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (stops && onStop) {
        e.preventDefault();
        onStop();
        return;
      }
      onClick?.(e);
    },
    [stops, onStop, onClick],
  );

  return (
    <button
      aria-label={label}
      title={label}
      data-slot="prompt-input-submit"
      data-status={status}
      data-stop={(stops && canStop) || undefined}
      className={cn(
        buttonVariants({ size: "icon-sm" }),
        "relative rounded-[var(--prompt-control-radius,var(--button-radius))] pointer-coarse:size-10",
        // Empty, it is only a place: no colour, no depth.
        "disabled:pointer-events-none disabled:border-transparent disabled:bg-muted disabled:bg-none disabled:text-subtle-foreground disabled:opacity-100 disabled:shadow-none",
        className,
      )}
      disabled={isDisabled}
      onClick={handleClick}
      type={stops ? "button" : "submit"}
      {...props}
    >
      {/* The one live trace of the composer: it runs along the inside of the button's edge. */}
      {generating ? (
        <span
          aria-hidden
          className="absolute inset-[2px] animate-in overflow-hidden rounded-[max(0px,calc(var(--prompt-control-radius,var(--button-radius))-3px))] p-[1.5px] duration-slow fade-in-0 [mask:linear-gradient(black_0_0)_content-box_exclude,linear-gradient(black_0_0)] motion-reduced:hidden"
        >
          <span className="absolute top-1/2 left-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 animate-[spin_1.4s_linear_infinite] bg-[conic-gradient(transparent_45%,currentColor)]" />
        </span>
      ) : null}
      {children ?? (
        <>
          <span aria-hidden className={cn(FACE, stops && "-translate-y-2 scale-75 opacity-0")}>
            {status === "error" ? (
              <RotateCcwIcon className="size-4" />
            ) : (
              <ArrowUpIcon className="size-4 stroke-[2.5]" />
            )}
          </span>
          <span aria-hidden className={cn(FACE, !stops && "scale-50 opacity-0")}>
            <span className="size-2.5 rounded-[min(2px,var(--shape-sm))] bg-current" />
          </span>
        </>
      )}
    </button>
  );
};
