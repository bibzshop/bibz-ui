"use client";

/**
 * Code block — highlighted code (Shiki, light and dark themes) with a header slot,
 * a copy button and an optional language selector.
 * Props: `code`, `language`, `showLineNumbers`, `effect` (the surface material; inherits the
 * global effect); children go in the header (`CodeBlockHeader`, `CodeBlockTitle`,
 * `CodeBlockLanguage` — a dot tinted by language family —, `CodeBlockFilename`,
 * `CodeBlockActions`, `CodeBlockCopyButton`). The code scrolls inside its box.
 */
import type { ComponentProps, HTMLAttributes } from "react";
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ThemedToken } from "shiki";

import { highlightCached } from "@/registry/ai/lib/highlighter";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { CheckIcon, CopyIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

// Shiki uses bitflags for font styles: 1=italic, 2=bold, 4=underline
const isItalic = (fontStyle: number | undefined) => fontStyle && fontStyle & 1;
const isBold = (fontStyle: number | undefined) => fontStyle && fontStyle & 2;
const isUnderline = (fontStyle: number | undefined) => fontStyle && fontStyle & 4;

// Transform tokens to include pre-computed keys to avoid noArrayIndexKey lint
interface KeyedToken {
  token: ThemedToken;
  key: string;
}
interface KeyedLine {
  tokens: KeyedToken[];
  key: string;
}

const addKeysToTokens = (lines: ThemedToken[][]): KeyedLine[] =>
  lines.map((line, lineIdx) => ({
    key: `line-${lineIdx}`,
    tokens: line.map((token, tokenIdx) => ({
      key: `line-${lineIdx}-${tokenIdx}`,
      token,
    })),
  }));

// Token rendering component
const TokenSpan = ({ token }: { token: ThemedToken }) => (
  <span
    className="dark:!text-[var(--shiki-dark)]"
    style={{
      color: token.color,
      fontStyle: isItalic(token.fontStyle) ? "italic" : undefined,
      fontWeight: isBold(token.fontStyle) ? "bold" : undefined,
      textDecoration: isUnderline(token.fontStyle) ? "underline" : undefined,
      ...token.htmlStyle,
    }}
  >
    {token.content}
  </span>
);

// Line number styles using CSS counters
const LINE_NUMBER_CLASSES = cn(
  "block",
  "before:content-[counter(line)]",
  "before:inline-block",
  "before:[counter-increment:line]",
  "before:w-6",
  "before:mr-3",
  "@sm/code-block:before:w-8",
  "@sm/code-block:before:mr-4",
  "before:text-right",
  "before:text-muted-foreground/50",
  "before:font-mono",
  "before:select-none",
);

// Line rendering component
const LineSpan = ({ keyedLine, showLineNumbers }: { keyedLine: KeyedLine; showLineNumbers: boolean }) => (
  <span className={showLineNumbers ? LINE_NUMBER_CLASSES : "block"}>
    {keyedLine.tokens.length === 0
      ? "\n"
      : keyedLine.tokens.map(({ token, key }) => <TokenSpan key={key} token={token} />)}
  </span>
);

// Types
type CodeBlockProps = HTMLAttributes<HTMLDivElement> & {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  /** Surface material; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
};

interface TokenizedCode {
  tokens: ThemedToken[][];
  fg: string;
  bg: string;
}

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
  "relative pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']";

// Create raw tokens for immediate display while highlighting loads
const createRawTokens = (code: string): TokenizedCode => ({
  bg: "transparent",
  fg: "inherit",
  tokens: code.split("\n").map((line) =>
    line === ""
      ? []
      : [
          {
            color: "inherit",
            content: line,
          } as ThemedToken,
        ],
  ),
});

const toTokenized = (result: { tokens: ThemedToken[][]; fg?: string; bg?: string }): TokenizedCode => ({
  bg: result.bg ?? "transparent",
  fg: result.fg ?? "inherit",
  tokens: result.tokens,
});

// Synchronous highlight with callback for async results — through the one
// token cache the markdown renderer's code plugin also reads.
export const highlightCode = (
  code: string,
  language: string,
  callback?: (result: TokenizedCode) => void,
): TokenizedCode | null => {
  const hit = highlightCached(code, language, callback && ((result) => callback(toTokenized(result))));
  return hit && toTokenized(hit);
};

const CodeBlockBody = memo(
  ({
    tokenized,
    showLineNumbers,
    className,
  }: {
    tokenized: TokenizedCode;
    showLineNumbers: boolean;
    className?: string;
  }) => {
    // The surface paints the background, so the box keeps its material (glass, …) under the code.
    const preStyle = useMemo(() => ({ color: tokenized.fg }), [tokenized.fg]);

    const keyedLines = useMemo(() => addKeysToTokens(tokenized.tokens), [tokenized.tokens]);

    return (
      <pre
        className={cn("m-0 w-max min-w-full p-4 text-[13px] leading-relaxed dark:!text-[var(--shiki-dark)]", className)}
        style={preStyle}
      >
        <code className={cn("font-mono", showLineNumbers && "[counter-increment:line_0] [counter-reset:line]")}>
          {keyedLines.map((keyedLine) => (
            <LineSpan key={keyedLine.key} keyedLine={keyedLine} showLineNumbers={showLineNumbers} />
          ))}
        </code>
      </pre>
    );
  },
  (prevProps, nextProps) =>
    prevProps.tokenized === nextProps.tokenized &&
    prevProps.showLineNumbers === nextProps.showLineNumbers &&
    prevProps.className === nextProps.className,
);

CodeBlockBody.displayName = "CodeBlockBody";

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
        "group @container/code-block relative w-full min-w-0 overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken surface-sunken text-foreground",
        effectClass(fx),
        className,
      )}
      data-language={language}
      {...effectProps(effect)}
      style={{
        containIntrinsicSize: "auto 200px",
        contentVisibility: "auto",
        ...style,
      }}
      {...props}
    />
  );
};

export const CodeBlockHeader = ({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="code-block-header"
    className={cn(
      "flex min-w-0 items-center justify-between gap-2 border-line border-b bg-surface-raised/70 surface-raised px-3 py-1.5 text-muted-foreground text-xs",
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
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-base/60 surface-base px-2 py-0.5 font-mono text-[11px] text-muted-foreground lowercase",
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
  <div data-slot="code-block-actions" className={cn("-my-1 -mr-1 flex items-center gap-1", className)} {...props}>
    {children}
  </div>
);

export const CodeBlockContent = ({
  code,
  language,
  showLineNumbers = false,
}: {
  code: string;
  language: string;
  showLineNumbers?: boolean;
}) => {
  // Memoized raw tokens for immediate display
  const rawTokens = useMemo(() => createRawTokens(code), [code]);

  // Synchronous cache lookup — avoids setState in effect for cached results
  const syncTokens = useMemo(() => highlightCode(code, language) ?? rawTokens, [code, language, rawTokens]);

  // Async highlighting result (populated after shiki loads)
  const [asyncTokens, setAsyncTokens] = useState<TokenizedCode | null>(null);
  const asyncKeyRef = useRef({ code, language });

  // Invalidate stale async tokens synchronously during render
  if (asyncKeyRef.current.code !== code || asyncKeyRef.current.language !== language) {
    asyncKeyRef.current = { code, language };
    setAsyncTokens(null);
  }

  useEffect(() => {
    let cancelled = false;

    highlightCode(code, language, (result) => {
      if (!cancelled) {
        setAsyncTokens(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  const tokenized = asyncTokens ?? syncTokens;

  return (
    <div data-slot="code-block-content" className="relative overflow-auto overscroll-x-contain">
      <CodeBlockBody showLineNumbers={showLineNumbers} tokenized={tokenized} />
    </div>
  );
};

export const CodeBlock = ({
  code,
  language,
  showLineNumbers = false,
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
        <CodeBlockContent code={code} language={language} showLineNumbers={showLineNumbers} />
      </CodeBlockContainer>
    </CodeBlockContext.Provider>
  );
};

export type CodeBlockCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export const CodeBlockCopyButton = ({
  onCopy,
  onError,
  timeout = 2000,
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
      size="icon"
      variant="ghost"
      {...props}
    >
      {children ?? <Icon size={14} className={copied ? "text-success" : undefined} />}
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
