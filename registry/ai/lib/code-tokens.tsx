"use client";

/**
 * What every code surface shares (code block, diff, chat answer): `useHighlighted(code, language)`
 * gives the lines of a code as tokens, plain at first if the grammar is still loading, and
 * `<CodeTokens tokens>` paints one line. A line that did not change keeps its token array, so it
 * does not render again while the code grows below it.
 */
import { memo, useEffect, useMemo, useState } from "react";
import type { ThemedToken } from "shiki";

import { codeColor } from "@/registry/ai/lib/code-theme";
import { highlightCached } from "@/registry/ai/lib/highlighter";

/** Above this many characters the first read waits for a free moment, the plain text shows meanwhile. */
const HEAVY = 60_000;

const TEXT = codeColor("text");

const plainLines = (code: string): ThemedToken[][] =>
  code.split("\n").map((content) => (content ? [{ content, offset: 0 }] : []));

interface Late {
  readonly code: string;
  readonly language: string;
  readonly tokens: ThemedToken[][];
}

/** The lines of `code` as tokens. Never null: plain text until the colours are there. */
export function useHighlighted(code: string, language: string | undefined): ThemedToken[][] {
  const now = useMemo(
    () => (language && code.length < HEAVY ? (highlightCached(code, language)?.tokens ?? null) : null),
    [code, language],
  );
  const [late, setLate] = useState<Late | null>(null);
  useEffect(() => {
    if (!language || now) return undefined;
    let live = true;
    const land = (tokens: ThemedToken[][]) => {
      if (live) setLate({ code, language, tokens });
    };
    const id = setTimeout(
      () => {
        const hit = highlightCached(code, language, (result) => land(result.tokens));
        if (hit) land(hit.tokens);
      },
      code.length < HEAVY ? 0 : 50,
    );
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [code, language, now]);

  return useMemo(() => {
    if (now) return now;
    if (late && late.language === language) {
      if (late.code === code) return late.tokens;
      // Grown since: the coloured lines stay, the rest is plain until it lands.
      if (code.startsWith(late.code)) {
        const settled = late.tokens.slice(0, -1);
        return settled.concat(plainLines(code).slice(settled.length));
      }
    }
    return plainLines(code);
  }, [now, late, code, language]);
}

// Shiki's font styles are bit flags: 1 italic, 2 bold, 4 underline.
const style = (token: ThemedToken) => {
  const font = token.fontStyle && token.fontStyle > 0 ? token.fontStyle : 0;
  if (!font && (!token.color || token.color === TEXT)) return undefined;
  return {
    color: token.color,
    fontStyle: font & 1 ? "italic" : undefined,
    fontWeight: font & 2 ? 600 : undefined,
    textDecoration: font & 4 ? "underline" : undefined,
  };
};

/** One line of code. */
export const CodeTokens = memo(function CodeTokens({ tokens }: { readonly tokens: readonly ThemedToken[] }) {
  return tokens.map((token, index) => {
    const css = style(token);
    return css ? (
      <span key={index} style={css}>
        {token.content}
      </span>
    ) : (
      token.content
    );
  });
});
