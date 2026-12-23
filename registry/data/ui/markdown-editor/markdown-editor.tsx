"use client";

/**
 * MarkdownEditor — CodeMirror 6 on markdown source (GFM): syntax highlighting,
 * folding, history, a `/` slash-command menu (`MARKDOWN_SLASH_COMMANDS`, extend
 * or replace it) and extra autocomplete sources, themed with the tokens.
 * A built-in switch shows the source ("write"), the formatted text ("preview",
 * rendered by Streamdown) or both side by side ("split").
 * Uncontrolled doc: `initialValue` seeds it, `onChange` reports each edit;
 * remount with `key` to load another document. Mode: `mode`/`defaultMode`/
 * `onModeChange`, `modes` to offer fewer, `showModeSwitch={false}` to hide it,
 * `toolbar` for your own controls next to it, `labels` to translate.
 *
 *   <MarkdownEditor initialValue={note} onChange={save} className="h-96 rounded-md border" />
 */

import { autocompletion, type Completion, type CompletionSource, startCompletion } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import {
  bracketMatching,
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import {
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
  placeholder as placeholderExtension,
  type ViewUpdate,
} from "@codemirror/view";
import * as React from "react";
import { Streamdown } from "streamdown";
import { streamdownCode } from "@/registry/ai/lib/streamdown-code";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Columns2, Eye, PenLine } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  createSlashCommandSource,
  MARKDOWN_SLASH_COMMANDS,
  type SlashCommand,
  type SlashCompletion,
} from "./slash-command";

/** What the editor shows: the source, the formatted text, or both. */
export type MarkdownEditorMode = "write" | "preview" | "split";

export interface MarkdownEditorLabels {
  /** Accessible name of the mode switch. */
  readonly mode: string;
  readonly write: string;
  readonly preview: string;
  readonly split: string;
  /** Accessible name of the text field. */
  readonly source: string;
}

const DEFAULT_LABELS: MarkdownEditorLabels = {
  mode: "View",
  write: "Write",
  preview: "Preview",
  split: "Split",
  source: "Markdown",
};
const MODE_ICONS = { write: <PenLine />, preview: <Eye />, split: <Columns2 /> } as const;
const ALL_MODES: readonly MarkdownEditorMode[] = ["write", "preview", "split"];

const SVG_ICONS: Record<string, string> = {
  h1: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="m17 12 3-2v8"/></svg>`,
  h2: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg>`,
  h3: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .5 4-1.5a2 2 0 0 0-2-2"/></svg>`,
  quote: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/></svg>`,
  code: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  divider: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="12" y2="12"/></svg>`,
  bullet: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" x2="20" y1="6" y2="6"/><line x1="9" x2="20" y1="12" y2="12"/><line x1="9" x2="20" y1="18" y2="18"/><circle cx="4" cy="6" r="1.5" fill="currentColor"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="4" cy="18" r="1.5" fill="currentColor"/></svg>`,
  numbered: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>`,
  todo: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`,
  wiki: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/></svg>`,
  tag: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/></svg>`,
  bold: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/></svg>`,
  italic: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/></svg>`,
  strike: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/></svg>`,
  highlight: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`,
  inlinecode: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>`,
  sub: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 5 8 8"/><path d="m12 5-8 8"/><path d="M20 19h-4c0-1.5.44-2 1.5-2.5S20 15.33 20 14c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07"/></svg>`,
  sup: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 19 8-8"/><path d="m12 19-8-8"/><path d="M20 12h-4c0-1.5.44-2 1.5-2.5S20 8.33 20 7c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07"/></svg>`,
  deflist: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/></svg>`,
  link: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  image: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></svg>`,
  table: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/></svg>`,
  footnote: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12"/><path d="M17.2 9 6.8 15"/><path d="m6.8 9 10.4 6"/></svg>`,
  fallback: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`,
};

function renderCompletionIcon(completion: Completion): Node {
  const span = document.createElement("span");
  span.className = "cm-slash-icon";
  const slashComp = completion as SlashCompletion;
  const iconId =
    slashComp.iconId ?? (completion.type === "constant" ? "tag" : completion.type === "variable" ? "wiki" : "fallback");
  span.innerHTML = SVG_ICONS[iconId] ?? SVG_ICONS.fallback ?? "";
  return span;
}

function renderCompletionDescription(completion: Completion): Node | null {
  const slashComp = completion as SlashCompletion;
  const desc = slashComp.description;
  if (!desc) return null;
  const span = document.createElement("span");
  span.className = "cm-slash-desc";
  span.textContent = desc;
  return span;
}

const buildAutocompletionExtension = (sources: readonly CompletionSource[]) =>
  autocompletion({
    activateOnTyping: true,
    override: sources,
    icons: false,
    addToOptions: [
      {
        render: (completion) => renderCompletionIcon(completion),
        position: 10,
      },
      {
        render: (completion) => renderCompletionDescription(completion),
        position: 60,
      },
    ],
  });

export interface MarkdownEditorProps {
  /** The seed. The editor owns its doc after mount — remount with `key` to reload. */
  readonly initialValue: string;
  readonly onChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly className?: string;
  readonly placeholder?: string;
  /**
   * The `/` menu. Defaults to the generic markdown set; an app adds its own
   * blocks with `[...MARKDOWN_SLASH_COMMANDS, ...mine]`. `[]` disables it.
   */
  readonly slashCommands?: readonly SlashCommand[];
  /**
   * Extra autocomplete sources (e.g. `[[wiki]]` titles and `#tags`).
   * Swapped in place when the array identity changes — memoise it, or the
   * editor re-wires on every render.
   */
  readonly completionSources?: readonly CompletionSource[];
  /** Controlled mode. */
  readonly mode?: MarkdownEditorMode;
  /** Uncontrolled starting mode. Default `"write"`. */
  readonly defaultMode?: MarkdownEditorMode;
  readonly onModeChange?: (mode: MarkdownEditorMode) => void;
  /** The modes the switch offers, in order. Default all three. */
  readonly modes?: readonly MarkdownEditorMode[];
  /** Show the mode switch (and the toolbar row). Default `true`. */
  readonly showModeSwitch?: boolean;
  /** Your own controls, at the start of the toolbar row. */
  readonly toolbar?: React.ReactNode;
  /** Optional max height for the editor body. */
  readonly maxHeight?: number | string;
  /** Frame treatment. Default `"default"`. */
  readonly variant?: "default" | "bordered" | "flush";
  /** Material effect modifier. Default `"inherit"`. */
  readonly effect?: EffectProp;
  readonly labels?: Partial<MarkdownEditorLabels>;
}

/** Code fences of the preview go through the shared highlighter. */
const previewPlugins = { code: streamdownCode };

/** A task's box says its state; the text beside it is not a label. */
const previewComponents = {
  input: ({ node: _node, ...props }: React.ComponentProps<"input"> & { node?: unknown }) => (
    <input
      {...props}
      aria-label={props.checked ? "Done" : "To do"}
      className="mr-2 size-3.5 align-[-0.125em] accent-primary"
    />
  ),
};

/** CodeMirror's default style, its fixed inks swapped for the roles so every style and dark mode follow. */
const ROLE_INK: Record<string, string> = {
  "#404740": "var(--muted-foreground)",
  "#940": "var(--muted-foreground)",
  "#a11": "var(--success-ink)",
  "#e40": "var(--warning-ink)",
  "#f00": "var(--destructive-ink)",
};
const roleHighlightStyle = HighlightStyle.define(
  defaultHighlightStyle.specs.map(({ color, textDecoration, ...spec }) => ({
    ...spec,
    ...(color ? { color: ROLE_INK[color] ?? "var(--info-ink)" } : {}),
    ...(textDecoration && !spec.fontWeight ? { textDecoration } : {}),
  })),
);

/** The formatted text: GFM through Streamdown, lists and quotes put back after Preflight. */
function MarkdownPreview({ value, label }: { readonly value: string; readonly label: string }) {
  return (
    <section
      data-slot="markdown-editor-preview"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be reachable by keyboard
      tabIndex={0}
      className="h-full min-h-0 overflow-auto p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:p-4"
    >
      <Streamdown
        className={cn(
          "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
          "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
          "[&_li]:my-1 [&_li]:marker:text-muted-foreground [&_ul_ul]:my-1 [&_ol_ol]:my-1",
          "[&_li:has(>input)]:-ml-5 [&_li:has(>input)]:list-none",
          "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        )}
        plugins={previewPlugins}
        components={previewComponents}
        mode="static"
      >
        {value}
      </Streamdown>
    </section>
  );
}

/**
 * Markdown editor — CodeMirror 6 on the markdown SOURCE.
 *
 * - "Live decoration" = `syntaxHighlighting(defaultHighlightStyle)` over the
 *   Lezer markdown tree (GFM base), plus markdown folding / bracket / indent.
 * - Uncontrolled: `initialValue` seeds the doc, `onChange` reports every
 *   edit, `onBlur` fires when focus leaves the content. Reload by changing
 *   the `key` (e.g. when navigating to another document).
 * - Autocomplete: the `/` slash menu (`slashCommands`) plus any app sources
 *   (`completionSources`), re-wired through a `Compartment` on prop change
 *   without remounting (no focus loss, no cursor reset).
 * - Themed with the app tokens (`--popover`, `--accent`, `--ring`, …); 16px
 *   on phones so iOS does not zoom on focus, gutters hidden below `md`.
 */
export function MarkdownEditor({
  initialValue,
  onChange,
  onBlur,
  className,
  placeholder,
  slashCommands,
  completionSources,
  mode: modeProp,
  defaultMode = "write",
  onModeChange,
  modes = ALL_MODES,
  showModeSwitch = true,
  toolbar,
  maxHeight,
  variant = "default",
  effect = "inherit",
  labels: labelsProp,
}: MarkdownEditorProps): React.JSX.Element {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [innerMode, setInnerMode] = React.useState(defaultMode);
  const mode = modeProp ?? innerMode;
  const setMode = (next: MarkdownEditorMode) => {
    if (modeProp === undefined) setInnerMode(next);
    onModeChange?.(next);
  };
  // The preview reads the doc; deferred so typing in split view never waits on rendering.
  const [doc, setDoc] = React.useState(initialValue);
  const previewDoc = React.useDeferredValue(doc);
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const viewRef = React.useRef<EditorView | null>(null);
  const onChangeRef = React.useRef(onChange);
  const onBlurRef = React.useRef(onBlur);
  const sourcesCompartment = React.useRef(new Compartment()).current;

  React.useLayoutEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  React.useLayoutEffect(() => {
    onBlurRef.current = onBlur;
  }, [onBlur]);

  const sources = React.useMemo<readonly CompletionSource[]>(() => {
    const commands = slashCommands ?? MARKDOWN_SLASH_COMMANDS;
    return [...(commands.length > 0 ? [createSlashCommandSource(commands)] : []), ...(completionSources ?? [])];
  }, [slashCommands, completionSources]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: mount-once; the parent reloads with `key`
  React.useEffect(() => {
    const host = hostRef.current;
    if (host === null) return undefined;

    const extensions = [
      lineNumbers(),
      foldGutter(),
      history(),
      indentOnInput(),
      bracketMatching(),
      EditorView.lineWrapping,
      highlightActiveLine(),
      ...(placeholder === undefined ? [] : [placeholderExtension(placeholder)]),
      // GFM base (tables, ~~strike~~, task lists) plus sub/superscript and
      // emoji — the plain `markdown()` default is bare CommonMark.
      markdown({ base: markdownLanguage }),
      syntaxHighlighting(roleHighlightStyle),
      EditorView.contentAttributes.of({ "aria-label": labels.source, tabindex: "0" }),
      keymap.of([
        indentWithTab,
        ...defaultKeymap,
        ...historyKeymap,
        ...foldKeymap,
        // Ctrl-Space manually triggers the completion popover. The slash
        // menu fires automatically on `/` via `activateOnTyping: true`,
        // but the explicit keybinding gives the user a way to surface
        // the menu when they need a nudge (e.g. dropped typing pause).
        { key: "Ctrl-Space", run: startCompletion },
      ]),
      sourcesCompartment.of(buildAutocompletionExtension(sources)),
      EditorView.updateListener.of((u: ViewUpdate) => {
        if (u.docChanged) {
          const value = u.state.doc.toString();
          setDoc(value);
          onChangeRef.current(value);
        }
      }),
      EditorView.domEventObservers({
        blur: () => {
          onBlurRef.current?.();
        },
      }),
      EditorView.theme({
        // `&` is the editor root (`.cm-editor`) itself. Writing
        // `.cm-editor` here would compile to a DESCENDANT selector
        // (`.ͼX .cm-editor`) and match nothing — the root carries the
        // generated theme class, it is not a child of it.
        "&": {
          height: "100%",
          maxWidth: "100%",
          // 16px on a phone. iOS Safari zooms the viewport when an editable
          // element smaller than that takes focus, and it does not zoom back
          // out — which left you typing into a note two-thirds off-screen.
          // Back to 14px from `md`, where it was always fine.
          fontSize: "1rem",
          backgroundColor: "transparent",
        },
        // Bordered, the frame takes the focus ring; flush, the source draws its own.
        "&.cm-focused": { outline: "var(--md-outline, 2px solid var(--ring))", outlineOffset: "-2px" },
        ".cm-scroller": {
          fontFamily: "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)",
          overflow: "auto",
        },
        ".cm-content": { padding: "0.75rem", caretColor: "var(--foreground)" },
        // CodeMirror's own active line is a fixed light blue.
        ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "transparent" },
        "&.cm-focused .cm-activeLine": {
          backgroundColor: "color-mix(in oklab, var(--foreground) 5%, transparent)",
        },
        "&.cm-focused .cm-activeLineGutter": { color: "var(--foreground)" },
        // Line numbers and fold arrows cost ~3rem of a 360px screen and buy
        // nothing while writing prose on a phone. Hidden by CSS rather than
        // by dropping the extensions, so nothing has to re-configure the
        // editor on rotate.
        ".cm-gutters": { display: "none" },
        "@media (min-width: 768px)": {
          "&": { fontSize: "0.875rem" },
          ".cm-gutters": {
            display: "flex",
            backgroundColor: "transparent",
            borderRight: "1px solid var(--border)",
            color: "var(--muted-foreground)",
          },
        },
        // Modern slash command & autocomplete popover
        ".cm-tooltip.cm-tooltip-autocomplete": {
          backgroundColor: "var(--popover) !important",
          color: "var(--popover-foreground) !important",
          border: "1px solid var(--border) !important",
          // Shape, depth and blur are the active style's overlay roles (the
          // same ones a DropdownMenu reads); kebab keys, as style-mod takes both.
          borderRadius: "var(--overlay-radius) !important",
          boxShadow: "var(--overlay-shadow) !important",
          padding: "6px !important",
          minWidth: "300px !important",
          maxWidth: "360px !important",
          backdropFilter: "var(--overlay-backdrop) !important",
          overflow: "hidden !important",
          zIndex: "100 !important",
        },
        ".cm-tooltip.cm-tooltip-autocomplete > ul": {
          fontFamily: "var(--font-sans, system-ui, -apple-system, sans-serif) !important",
          maxHeight: "340px !important",
          display: "flex !important",
          flexDirection: "column !important",
          gap: "2px !important",
          padding: "0 !important",
          margin: "0 !important",
          listStyle: "none !important",
          scrollbarWidth: "thin !important",
        },
        // The list is a fixed-height flex column and CodeMirror's base theme
        // gives rows `overflow-x: hidden`, which drops their min-height to 0:
        // without this, eleven rows squeezed into 340px each render half-cut
        // instead of the list scrolling.
        ".cm-tooltip.cm-tooltip-autocomplete > ul > li, .cm-tooltip.cm-tooltip-autocomplete > ul > completion-section":
          {
            flexShrink: "0 !important",
          },
        ".cm-tooltip-autocomplete ul li": {
          display: "grid !important",
          gridTemplateColumns: "32px 1fr auto !important",
          gridTemplateAreas: '"icon label detail" "icon desc detail" !important',
          columnGap: "10px !important",
          rowGap: "2px !important",
          alignItems: "center !important",
          padding: "6px 8px !important",
          borderRadius: "var(--shape-md) !important",
          cursor: "pointer !important",
          lineHeight: "1.2 !important",
          border: "none !important",
          transition: "background-color 0.1s ease, color 0.1s ease !important",
        },
        ".cm-tooltip-autocomplete ul li:not(:has(.cm-slash-desc)) .cm-completionLabel": {
          gridRow: "1 / span 2 !important",
          alignSelf: "center !important",
        },
        ".cm-tooltip-autocomplete ul li .cm-slash-icon": {
          gridArea: "icon !important",
          display: "flex !important",
          alignItems: "center !important",
          justifyContent: "center !important",
          width: "32px !important",
          height: "32px !important",
          borderRadius: "var(--shape-sm) !important",
          backgroundColor: "var(--muted) !important",
          color: "var(--muted-foreground) !important",
          border: "1px solid var(--border) !important",
          flexShrink: "0 !important",
          alignSelf: "center !important",
        },
        ".cm-tooltip-autocomplete ul li .cm-completionLabel": {
          gridArea: "label !important",
          fontSize: "13px !important",
          fontWeight: "600 !important",
          color: "var(--foreground) !important",
          lineHeight: "1.25 !important",
          overflow: "hidden !important",
          textOverflow: "ellipsis !important",
          whiteSpace: "nowrap !important",
        },
        ".cm-tooltip-autocomplete ul li .cm-slash-desc": {
          gridArea: "desc !important",
          fontSize: "11px !important",
          color: "var(--muted-foreground) !important",
          lineHeight: "1.2 !important",
          overflow: "hidden !important",
          textOverflow: "ellipsis !important",
          whiteSpace: "nowrap !important",
        },
        ".cm-tooltip-autocomplete ul li .cm-completionDetail": {
          gridArea: "detail !important",
          fontSize: "11px !important",
          fontFamily: "var(--font-mono, monospace) !important",
          fontStyle: "normal !important",
          color: "var(--muted-foreground) !important",
          backgroundColor: "var(--muted) !important",
          padding: "2px 6px !important",
          borderRadius: "var(--shape-sm) !important",
          border: "1px solid var(--border) !important",
          alignSelf: "center !important",
          marginLeft: "auto !important",
          flexShrink: "0 !important",
        },
        // Active / Selected state - matches app tokens, overrides CodeMirror's hardcoded blue
        ".cm-tooltip-autocomplete ul li[aria-selected]": {
          backgroundColor: "var(--accent) !important",
          color: "var(--accent-foreground) !important",
        },
        ".cm-tooltip-autocomplete ul li[aria-selected] .cm-slash-icon": {
          backgroundColor: "var(--background) !important",
          color: "var(--foreground) !important",
          borderColor: "var(--border) !important",
        },
        ".cm-tooltip-autocomplete ul li[aria-selected] .cm-completionLabel": {
          color: "var(--accent-foreground) !important",
        },
        ".cm-tooltip-autocomplete ul li[aria-selected] .cm-slash-desc": {
          color: "var(--accent-foreground) !important",
          opacity: "0.85 !important",
        },
        ".cm-tooltip-autocomplete ul li[aria-selected] .cm-completionDetail": {
          backgroundColor: "var(--background) !important",
          color: "var(--foreground) !important",
          borderColor: "var(--border) !important",
        },
        // Clean highlight on matched query text (no retro underline!)
        ".cm-completionMatchedText": {
          color: "var(--primary) !important",
          fontWeight: "700 !important",
          textDecoration: "none !important",
        },
        // Section headers
        ".cm-tooltip-autocomplete completion-section": {
          display: "block !important",
          padding: "8px 10px 4px 10px !important",
          fontSize: "10px !important",
          fontWeight: "700 !important",
          textTransform: "uppercase !important",
          letterSpacing: "0.08em !important",
          color: "var(--muted-foreground) !important",
          border: "none !important",
          opacity: "0.9 !important",
        },
        // Suppress secondary floating bubble window
        ".cm-tooltip.cm-completionInfo": {
          display: "none !important",
        },
      }),
    ];

    const view = new EditorView({
      state: EditorState.create({ doc: initialValue, extensions }),
      parent: host,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []); // mount-once — parent drives reloads via `key`

  // Re-wire completion sources whenever the props change, WITHOUT
  // remounting the editor. The compartment's `reconfigure` effect
  // swaps the autocompletion extension in place — cursor position,
  // selection, and scroll position are all preserved.
  React.useEffect(() => {
    const view = viewRef.current;
    if (view === null) return;
    view.dispatch({
      effects: sourcesCompartment.reconfigure(buildAutocompletionExtension(sources)),
    });
  }, [sources, sourcesCompartment]);

  // The source stays mounted while hidden (cursor, history, scroll survive): re-measure when it shows again.
  React.useEffect(() => {
    if (mode !== "preview") viewRef.current?.requestMeasure();
  }, [mode]);

  return (
    <div
      data-slot="markdown-editor"
      data-mode={mode}
      data-variant={variant}
      data-fx-effect={effect !== "inherit" ? effect : undefined}
      className={cn(
        "flex min-h-0 flex-col transition-[border-color,box-shadow] duration-base ease-standard",
        variant === "bordered" &&
          "rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card [--md-outline:none] has-[.cm-focused]:border-ring has-[.cm-focused]:ring-[3px] has-[.cm-focused]:ring-ring/50",
        variant === "flush" && "border-0 bg-transparent",
        effect !== "shimmer" && effectClass(effect),
        className,
      )}
    >
      {showModeSwitch ? (
        <div
          data-slot="markdown-editor-toolbar"
          {...effectProps(effect)}
          className={cn("flex shrink-0 items-center gap-2 border-b border-line px-2 py-1.5", effectClass(effect))}
        >
          {toolbar}
          <SegmentedControl
            label={labels.mode}
            size="sm"
            value={mode}
            onValueChange={setMode}
            options={modes.map((m) => ({ value: m, label: labels[m], icon: MODE_ICONS[m] }))}
            className="ml-auto"
          />
        </div>
      ) : null}
      <div
        data-slot="markdown-editor-body"
        style={maxHeight ? { maxHeight } : undefined}
        className={cn(
          "grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]",
          mode === "split" &&
            "grid-rows-[minmax(0,1fr)_minmax(0,1fr)] divide-y divide-line md:grid-cols-2 md:grid-rows-[minmax(0,1fr)] md:divide-x md:divide-y-0",
        )}
      >
        <div data-slot="markdown-editor-source" ref={hostRef} hidden={mode === "preview"} className="min-h-0" />
        {mode === "write" ? null : <MarkdownPreview value={previewDoc} label={labels.preview} />}
      </div>
    </div>
  );
}
