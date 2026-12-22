"use client";

/**
 * useScrollFocus — a ref that lets the keyboard reach a scroll container, but
 * only while it overflows: a box with nothing to scroll is not a tab stop.
 * It writes `tabindex` on the element itself, so nothing re-renders on resize.
 * With a `label`, the box is also announced as a region of that name while it scrolls.
 * Used by: table, scroll-area, code-block, diff-viewer, dot-matrix.
 */
import * as React from "react";

export function useScrollFocus<T extends HTMLElement>(forwarded?: React.Ref<T>, label?: string) {
  return React.useCallback(
    (node: T | null): undefined | (() => void) => {
      const cleanup = typeof forwarded === "function" ? forwarded(node) : undefined;
      const release = typeof cleanup === "function" ? cleanup : undefined;
      if (forwarded && typeof forwarded === "object") forwarded.current = node;
      if (!node || typeof ResizeObserver === "undefined" || node.hasAttribute("tabindex")) return release;
      const mark = (overflows: boolean) => {
        if (overflows) node.tabIndex = 0;
        else node.removeAttribute("tabindex");
        if (!label) return;
        if (overflows) {
          node.setAttribute("role", "region");
          node.setAttribute("aria-label", label);
        } else {
          node.removeAttribute("role");
          node.removeAttribute("aria-label");
        }
      };
      // One pixel of slack: fractional sizes round up on zoomed pages.
      const measure = () => mark(node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1);
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      const watchContent = () => {
        for (const child of node.children) observer.observe(child);
      };
      watchContent();
      // The content may be swapped whole: another file, colours that arrive.
      const swaps = new MutationObserver(watchContent);
      swaps.observe(node, { childList: true });
      return () => {
        observer.disconnect();
        swaps.disconnect();
        // A new label mounts the ref again: leave the element as it was found.
        mark(false);
        if (release) release();
        else if (typeof forwarded === "function") forwarded(null);
        else if (forwarded) forwarded.current = null;
      };
    },
    [forwarded, label],
  );
}
