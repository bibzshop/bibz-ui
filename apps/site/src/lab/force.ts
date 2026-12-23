/**
 * Shows a control hovered, focused or pressed without touching it. The rules of
 * the page that wait for `:hover`, `:focus-visible`… are written once more for
 * a `data-force` attribute, each in its own layer, so they weigh what they
 * weighed. The attribute then goes on the controls of a cell and on what holds
 * them, as the real state would.
 */
export type Forced = "hover" | "focus" | "active";

const PSEUDO = /(?<!\\):(hover|focus-visible|focus-within|focus|active)(?![\w-])/g;
const CONTROLS =
  'button, a[href], input, textarea, select, summary, [role="slider"], [role="switch"], [role="tab"], [tabindex="0"]';

/** `hover:` utilities wait for a mouse (`@media (hover: hover)`): a forced state does not. */
const rewrite = (css: string) =>
  css.replace(/@media \(hover:\s*hover\)/g, "@media all").replace(PSEUDO, '[data-force~="$1"]');

function collect(rules: CSSRuleList): string {
  let out = "";
  for (const rule of rules) {
    const text = rule.cssText;
    if (!PSEUDO.test(text)) continue;
    PSEUDO.lastIndex = 0;
    if (rule instanceof CSSStyleRule) out += `${rewrite(text)}\n`;
    else if (rule instanceof CSSGroupingRule) {
      const inside = collect(rule.cssRules);
      if (inside) out += `${rewrite(text.slice(0, text.indexOf("{")))}{${inside}}\n`;
    }
  }
  return out;
}

let written = false;
/** Called when the states are first looked at: a page that never shows them pays nothing. */
export function prepareForce(): void {
  if (written) return;
  written = true;
  let css = "";
  for (const sheet of document.styleSheets) {
    try {
      css += collect(sheet.cssRules);
    } catch {
      // A sheet of another origin cannot be read.
    }
  }
  const style = document.createElement("style");
  style.dataset.labForce = "";
  style.textContent = css;
  document.head.append(style);
}

const NAMES: Record<Forced, string> = {
  hover: "hover",
  focus: "focus focus-visible",
  active: "hover active",
};

/** Puts every control of `cell` in the state. Safe to call again when the cell has changed. */
export function force(cell: HTMLElement, state: Forced): void {
  for (const el of cell.querySelectorAll<HTMLElement>(CONTROLS)) {
    if (el.closest("[aria-hidden=true]")) continue;
    el.setAttribute("data-force", NAMES[state]);
    const around = state === "focus" ? "focus-within" : NAMES[state];
    for (let up = el.parentElement; up && up !== cell; up = up.parentElement)
      if (!up.hasAttribute("data-force")) up.setAttribute("data-force", around);
  }
}
