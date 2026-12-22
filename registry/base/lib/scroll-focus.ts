"use client";

/**
 * useScrollFocus — a ref that lets the keyboard reach a scroll container, but
 * only while it overflows: a box with nothing to scroll is not a tab stop.
 * It writes `tabindex` on the element itself, so nothing re-renders on resize.
 * Used by: table, scroll-area.
 */
import * as React from "react";

export function useScrollFocus<T extends HTMLElement>(forwarded?: React.Ref<T>) {
  return React.useCallback(
    (node: T | null) => {
      const release = typeof forwarded === "function" ? forwarded(node) : undefined;
      if (forwarded && typeof forwarded === "object") forwarded.current = node;
      if (!node || typeof ResizeObserver === "undefined" || node.hasAttribute("tabindex")) return release;
      const measure = () => {
        // One pixel of slack: fractional sizes round up on zoomed pages.
        const overflows = node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1;
        if (overflows) node.tabIndex = 0;
        else node.removeAttribute("tabindex");
      };
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      if (node.firstElementChild) observer.observe(node.firstElementChild);
      return () => {
        observer.disconnect();
        if (typeof release === "function") release();
        else if (typeof forwarded === "function") forwarded(null);
        else if (forwarded) forwarded.current = null;
      };
    },
    [forwarded],
  );
}
