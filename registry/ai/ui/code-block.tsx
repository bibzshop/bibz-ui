"use client";

/**
 * Code block — highlighted code in the active style's own colours (`codeTheme`: CSS variables, so
 * light, dark and every style follow), with a header slot, a copy button and an optional language
 * selector.
 * Props: `code`, `language`, `showLineNumbers`, `wrap` (long lines wrap instead of scrolling),
 * `maxLines` (a longer code folds behind "Show all 120 lines"), `labels`, `effect` (the surface
 * material; inherits the global effect); children go in the header (`CodeBlockHeader`,
 * `CodeBlockTitle`, `CodeBlockLanguage` — a dot tinted by language family —, `CodeBlockFilename`,
 * `CodeBlockActions`, `CodeBlockCopyButton`). The code scrolls inside its box.
 * Code that grows (a streamed answer) is coloured as it comes: settled lines never repaint.
 */
import type { ComponentProps, CSSProperties, HTMLAttributes } from "react";
import { createContext, memo, useContext, useMemo, useState } from "react";
import type { ThemedToken } from "shiki";
import { CodeTokens, useHighlighted } from "@/registry/ai/lib/code-tokens";
import { highlightCached } from "@/registry/ai/lib/highlighter";
import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

const LINE_NUMBER_CLASSES = cn(
  "before:content-[counter(line)] before:[counter-increment:line]",
  "before:mr-4 before:inline-block before:w-(--code-gutter) before:text-right before:text-subtle-foreground before:tabular-nums before:select-none",
);

/** One line. Its tokens keep their identity while the code grows, so a settled line renders once. */
const Line = memo(({ tokens, numbered, wrap }: { tokens: ThemedToken[]; numbered: boolean; wrap: boolean }) => (
  <span
    className={cn(
      "block",
      numbered && LINE_NUMBER_CLASSES,
      numbered && wrap && "pl-[calc(var(--code-gutter)+1rem)] before:-ml-[calc(var(--code-gutter)+1rem)]",
    )}
  >
    {tokens.length === 0 ? "\n" : <CodeTokens tokens={tokens} />}
  </span>
));
Line.displayName = "CodeBlockLine";

export interface CodeBlockLabels {
  /** The name of the code's box, before its language: "Code, typescript". */
  readonly code: string;
  readonly showAll: (lines: number) => string;
  readonly showLess: string;
}

const defaultLabels: CodeBlockLabels = {
  code: "Code",
  showAll: (lines) => `Show all ${lines} lines`,
  showLess: "Show less",
};

type CodeBlockContentProps = {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  /** Long lines wrap instead of scrolling sideways. */
  wrap?: boolean;
  /** Fold a longer code to this many lines, behind a button. */
  maxLines?: number;
  labels?: Partial<CodeBlockLabels>;
};

type CodeBlockProps = HTMLAttributes<HTMLDivElement> &
  CodeBlockContentProps & {
    /** Surface material; inherits the global `data-effect` when omitted. */
    effect?: EffectProp;
  };

interface CodeBlockContextType {
  code: string;
  language: string;
}

// Context
const CodeBlockContext = createContext<CodeBlockContextType>({
  code: "",
  language: "",
});

/** A tint per language family, as a token background (never a raw colour). */
const LANGUAGE_TINT: Record<string, string> = {
  ts: "bg-info",
  tsx: "bg-info",
  typescript: "bg-info",
  js: "bg-warning",
  jsx: "bg-warning",
  javascript: "bg-warning",
  py: "bg-chart-2",
  python: "bg-chart-2",
  go: "bg-chart-2",
  rs: "bg-chart-1",
  rust: "bg-chart-1",
  swift: "bg-chart-1",
  html: "bg-chart-1",
  css: "bg-chart-3",
  scss: "bg-chart-3",
  json: "bg-chart-5",
  yaml: "bg-chart-5",
  yml: "bg-chart-5",
  toml: "bg-chart-5",
  sql: "bg-chart-3",
  sh: "bg-success",
  bash: "bg-success",
  shell: "bg-success",
  zsh: "bg-success",
  diff: "bg-destructive",
  md: "bg-muted-foreground",
  markdown: "bg-muted-foreground",
};

const TOUCH_HIT =
  "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2 pointer-coarse:after:content-['']";

/**
 * Tokens of a code, synchronously when its grammar is loaded, else `null` then `callback`.
 * Kept for custom renderers; `<CodeBlock>` reads the same cache.
 */
export const highlightCode = highlightCached;

export const CodeBlockContainer = ({
  className,
  language,
  effect,
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { language: string; effect?: EffectProp }) => {
  const fx = useActiveEffect(effect);
  return (
    <div
      data-slot="code-block"
      className={cn(
        "group @container/code-block relative w-full min-w-0 overflow-hidden rounded-(--shape-lg) border border-line bg-surface-sunken surface-sunken text-foreground",
        effectClass(fx),
        className,
      )}
      data-language={language}
      {...effectProps(effect)}
      style={style}
      {...props}
    />
  );
};

export const CodeBlockHeader = ({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="code-block-header"
    className={cn(
      "flex min-w-0 items-center justify-between h-9 gap-2 border-line border-b px-3.5 text-muted-foreground text-xs",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export const CodeBlockTitle = ({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div data-slot="code-block-title" className={cn("flex min-w-0 items-center gap-2", className)} {...props}>
    {children}
  </div>
);

export const CodeBlockFilename = ({ children, className, ...props }: HTMLAttributes<HTMLSpanElement>) => (
  <span
    data-slot="code-block-filename"
    className={cn("min-w-0 truncate font-medium font-mono text-foreground", className)}
    {...props}
  >
    {children}
  </span>
);

/** The block's language with a dot tinted by its family ("tsx" → info, "bash" → success). */
export const CodeBlockLanguage = ({ children, className, ...props }: HTMLAttributes<HTMLSpanElement>) => {
  const { language } = useContext(CodeBlockContext);
  const key = language.toLowerCase();
  return (
    <span
      data-slot="code-block-language"
      data-language={key}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 font-mono text-muted-foreground text-xs lowercase",
        className,
      )}
      {...props}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", LANGUAGE_TINT[key] ?? "bg-primary")} />
      {children ?? key}
    </span>
  );
};

export const CodeBlockActions = ({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div data-slot="code-block-actions" className={cn("-mr-2 flex items-center gap-0.5", className)} {...props}>
    {children}
  </div>
);

/** Rough height of a line, for the space an off-screen block keeps before it has been painted. */
const LINE_PX = 21;
/** Below this many lines, skipping an off-screen block's paint is not worth a scroll that shifts. */
const LONG = 60;

export const CodeBlockContent = ({
  code: source,
  language,
  showLineNumbers = false,
  wrap = false,
  maxLines,
  labels,
}: CodeBlockContentProps) => {
  const l = { ...defaultLabels, ...labels };
  // The line break that ends a file is not a line of code.
  const code = source.endsWith("\n") ? source.slice(0, -1) : source;
  const lines = useHighlighted(code, language);
  const ref = useScrollFocus<HTMLDivElement>();
  const [unfolded, setUnfolded] = useState(false);
  // A fold that would hide two or three lines costs more than it saves.
  const folds = maxLines !== undefined && lines.length > maxLines + 3;
  const shown = folds && !unfolded ? lines.slice(0, maxLines) : lines;

  return (
    <>
      <div
        ref={ref}
        // A named group, not a region: an answer with ten snippets would put ten landmarks on the page.
        role="group"
        aria-label={language && language !== "text" ? `${l.code}, ${language}` : l.code}
        data-slot="code-block-content"
        className={cn(
          "relative overflow-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          // A long line melts at the edge it goes on past.
          !wrap && !(folds && !unfolded) && "scroll-fade-x",
          folds && !unfolded && "[mask-image:linear-gradient(to_bottom,black_calc(100%-3rem),transparent)]",
        )}
        style={
          shown.length > LONG
            ? { contentVisibility: "auto", containIntrinsicSize: `auto ${shown.length * LINE_PX + 24}px` }
            : undefined
        }
      >
        <pre
          className={cn(
            "m-0 min-w-full px-3.5 py-3 text-[13px] leading-[21px]",
            wrap ? "whitespace-pre-wrap break-words" : "w-max",
          )}
          style={{ "--code-gutter": `${Math.max(2, String(lines.length).length)}ch` } as CSSProperties}
        >
          <code className={cn("font-mono", showLineNumbers && "[counter-reset:line]")}>
            {shown.map((tokens, index) => (
              <Line key={index} tokens={tokens} numbered={showLineNumbers} wrap={wrap} />
            ))}
          </code>
        </pre>
      </div>
      {folds ? (
        <button
          type="button"
          data-slot="code-block-fold"
          aria-expanded={unfolded}
          onClick={() => setUnfolded((open) => !open)}
          className="flex h-8 w-full items-center justify-center gap-1.5 border-line border-t text-muted-foreground text-xs outline-none transition-colors duration-fast hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:h-10"
        >
          {unfolded ? l.showLess : l.showAll(lines.length)}
          <ChevronDownIcon
            aria-hidden
            className={cn("size-3.5 transition-transform duration-fast ease-standard", unfolded && "rotate-180")}
          />
        </button>
      ) : null}
    </>
  );
};

export const CodeBlock = ({
  code,
  language,
  showLineNumbers = false,
  wrap,
  maxLines,
  labels,
  effect,
  className,
  children,
  ...props
}: CodeBlockProps) => {
  const contextValue = useMemo(() => ({ code, language }), [code, language]);

  return (
    <CodeBlockContext.Provider value={contextValue}>
      <CodeBlockContainer className={className} language={language} effect={effect} {...props}>
        {children}
        <CodeBlockContent
          code={code}
          language={language}
          showLineNumbers={showLineNumbers}
          wrap={wrap}
          maxLines={maxLines}
          labels={labels}
        />
      </CodeBlockContainer>
    </CodeBlockContext.Provider>
  );
};

export type CodeBlockCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
  /** Accessible name, before and after the copy. */
  label?: string;
  copiedLabel?: string;
};

export const CodeBlockCopyButton = ({
  onCopy,
  onError,
  timeout = 2000,
  label = "Copy code",
  copiedLabel = "Copied",
  children,
  className,
  ...props
}: CodeBlockCopyButtonProps) => {
  const { code } = useContext(CodeBlockContext);
  const { copied, copy } = useCopy({ timeout, onCopy: onCopy && (() => onCopy()), onError });
  const Icon = copied ? CheckIcon : CopyIcon;

  return (
    <Button
      className={cn("shrink-0 text-muted-foreground hover:text-foreground", TOUCH_HIT, className)}
      onClick={() => {
        if (!copied) void copy(code);
      }}
      size="icon-xs"
      variant="ghost"
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      {...props}
    >
      {children ?? (
        <Icon
          key={copied ? "check" : "copy"}
          className={cn(
            "size-3.5 animate-in fade-in-0 zoom-in-75 duration-fast ease-enter motion-reduced:animate-none",
            copied && "text-success",
          )}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? copiedLabel : ""}
      </span>
    </Button>
  );
};

export type CodeBlockLanguageSelectorProps = ComponentProps<typeof Select>;

export const CodeBlockLanguageSelector = (props: CodeBlockLanguageSelectorProps) => <Select {...props} />;

export type CodeBlockLanguageSelectorTriggerProps = ComponentProps<typeof SelectTrigger>;

export const CodeBlockLanguageSelectorTrigger = ({ className, ...props }: CodeBlockLanguageSelectorTriggerProps) => (
  <SelectTrigger
    className={cn("h-7 border-none bg-transparent px-2 text-xs shadow-none", className)}
    size="sm"
    {...props}
  />
);

export type CodeBlockLanguageSelectorValueProps = ComponentProps<typeof SelectValue>;

export const CodeBlockLanguageSelectorValue = (props: CodeBlockLanguageSelectorValueProps) => (
  <SelectValue {...props} />
);

export type CodeBlockLanguageSelectorContentProps = ComponentProps<typeof SelectContent>;

export const CodeBlockLanguageSelectorContent = ({
  align = "end",
  ...props
}: CodeBlockLanguageSelectorContentProps) => <SelectContent align={align} {...props} />;

export type CodeBlockLanguageSelectorItemProps = ComponentProps<typeof SelectItem>;

export const CodeBlockLanguageSelectorItem = (props: CodeBlockLanguageSelectorItemProps) => <SelectItem {...props} />;
