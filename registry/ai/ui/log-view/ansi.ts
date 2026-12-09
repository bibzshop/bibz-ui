/**
 * Basic ANSI SGR parsing for LogView: the 16 colours, bold, dim, italic, underline and reset.
 * 256-colour and true-colour codes are read and dropped (the theme owns the colours); other escape
 * sequences (cursor moves, OSC titles and links) are removed. Written for Bibz UI.
 */

export type AnsiColor = "black" | "red" | "green" | "yellow" | "blue" | "magenta" | "cyan" | "white";

export interface AnsiStyle {
  fg?: AnsiColor;
  bg?: AnsiColor;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface AnsiSegment extends AnsiStyle {
  text: string;
}

const COLORS: AnsiColor[] = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];

// CSI … m (SGR), other CSI sequences, OSC … BEL/ST, and lone two-byte escapes.
// biome-ignore lint/suspicious/noControlCharactersInRegex: matching terminal escape sequences is the point
const ESCAPE = /\u001b\[([0-9;?]*)([A-Za-z])|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)|\u001b[@-Z\\-_]/g;

function apply(style: AnsiStyle, params: string): AnsiStyle {
  const codes = params === "" ? [0] : params.split(";").map((n) => Number(n) || 0);
  const next: AnsiStyle = { ...style };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i] ?? 0;
    if (code === 0) {
      for (const key of Object.keys(next) as (keyof AnsiStyle)[]) delete next[key];
    } else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 3) next.italic = true;
    else if (code === 4) next.underline = true;
    else if (code === 22) {
      delete next.bold;
      delete next.dim;
    } else if (code === 23) delete next.italic;
    else if (code === 24) delete next.underline;
    else if (code >= 30 && code <= 37) next.fg = COLORS[code - 30];
    else if (code >= 90 && code <= 97) next.fg = COLORS[code - 90];
    else if (code === 39) delete next.fg;
    else if (code >= 40 && code <= 47) next.bg = COLORS[code - 40];
    else if (code >= 100 && code <= 107) next.bg = COLORS[code - 100];
    else if (code === 49) delete next.bg;
    else if (code === 38 || code === 48) {
      // 38;5;n or 38;2;r;g;b: skipped.
      i += codes[i + 1] === 5 ? 2 : codes[i + 1] === 2 ? 4 : 0;
    }
  }
  return next;
}

/** The segments of one line; `carry` is the style left open by the previous line. */
export function parseAnsi(line: string, carry: AnsiStyle = {}): { segments: AnsiSegment[]; style: AnsiStyle } {
  const segments: AnsiSegment[] = [];
  let style = carry;
  let last = 0;
  ESCAPE.lastIndex = 0;
  for (let match = ESCAPE.exec(line); match !== null; match = ESCAPE.exec(line)) {
    if (match.index > last) segments.push({ ...style, text: line.slice(last, match.index) });
    if (match[2] === "m") style = apply(style, match[1] ?? "");
    last = match.index + match[0].length;
  }
  if (last < line.length) segments.push({ ...style, text: line.slice(last) });
  return { segments, style };
}

/** The line without escape sequences (for search and copy). */
export function stripAnsi(line: string): string {
  return line.replace(ESCAPE, "");
}
