// Makes visible the characters the eye cannot see: a command can hide a bidi control, a zero-width
// space or a carriage return. Each becomes ⟨U+XXXX⟩, shown before anyone allows it.
// Copied from Maestro (`apps/web/src/features/decisions/reveal.ts`).

// Format (Cf): bidi, zero width, joiners, BOM, soft hyphen. Control (Cc) except newline and tab.
// Line and paragraph separators.
const HIDDEN = /[\p{Cf}\p{Cc}\p{Zl}\p{Zp}]/gu;
const KEPT = new Set(["\n", "\t"]);

export function revealHidden(text: string): string {
  return text.replace(HIDDEN, (char) => {
    if (KEPT.has(char)) return char;
    const hex = (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
    return `⟨U+${hex}⟩`;
  });
}

export function hasHidden(text: string): boolean {
  return revealHidden(text) !== text;
}

/** A folded preview of a long text: its first lines, capped in characters. */
export function collapse(text: string, maxLines = 3, maxChars = 240): { text: string; cut: boolean } {
  const lines = text.split("\n");
  let kept = lines.slice(0, maxLines).join("\n");
  let cut = lines.length > maxLines;
  if (kept.length > maxChars) {
    kept = kept.slice(0, maxChars);
    cut = true;
  }
  return { text: kept, cut };
}
