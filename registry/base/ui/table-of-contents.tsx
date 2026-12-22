"use client";

/**
 * Table of contents — the headings of a page as a list that follows the reading. A marker glides to
 * the section on screen; a click scrolls there, moves the focus and writes the address.
 *
 *   <TableOfContents target={article} />
 *   <TableOfContents items={[{ id: "install", title: "Install" }, { id: "npm", title: "npm", depth: 1 }]} />
 *
 * Props: `target` (a ref or a selector: its headings are read, and followed when they change) with
 * `headings` (default `"h2, h3"`), or `items` (`{ id, title, depth? }[]`); `root` (a ref to the scroll
 * container; default: the window), `offset` (px under a sticky header, default 24), `title` (default
 * "On this page", `null` for none), `updateHash` (default `true`), `onActiveChange`.
 */
import * as React from "react";
import { cn } from "@/registry/core/lib/utils";

export interface TableOfContentsItem {
  /** The id of the heading. */
  id: string;
  title: React.ReactNode;
  /** 0 (default) for a section, 1 for a sub-section, and so on. */
  depth?: number;
}

export interface TableOfContentsProps extends Omit<React.ComponentProps<"nav">, "title"> {
  items?: readonly TableOfContentsItem[];
  target?: React.RefObject<HTMLElement | null> | string;
  headings?: string;
  root?: React.RefObject<HTMLElement | null>;
  offset?: number;
  title?: React.ReactNode;
  updateHash?: boolean;
  onActiveChange?: (id: string) => void;
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "section";

/** Reads the headings, and gives an id to those that have none. */
function readHeadings(target: HTMLElement, selector: string): TableOfContentsItem[] {
  const found = Array.from(target.querySelectorAll<HTMLElement>(selector));
  const levels = found.map((heading) => Number(/^H(\d)$/.exec(heading.tagName)?.[1] ?? 2));
  const top = Math.min(...levels);
  return found.map((heading, index) => {
    if (!heading.id) {
      const base = slug(heading.textContent ?? "");
      let id = base;
      for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
      heading.id = id;
    }
    return { id: heading.id, title: heading.textContent, depth: (levels[index] ?? top) - top };
  });
}

const sameItems = (a: readonly TableOfContentsItem[], b: readonly TableOfContentsItem[]) =>
  a.length === b.length && a.every((item, i) => item.id === b[i]?.id && item.title === b[i]?.title);

function useHeadings(
  items: readonly TableOfContentsItem[] | undefined,
  target: TableOfContentsProps["target"],
  selector: string,
): readonly TableOfContentsItem[] {
  const [read, setRead] = React.useState<readonly TableOfContentsItem[]>([]);
  React.useEffect(() => {
    if (items) return;
    const element = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target?.current;
    if (!element) return;
    const update = () => {
      const next = readHeadings(element, selector);
      setRead((prev) => (sameItems(prev, next) ? prev : next));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(element, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [items, target, selector]);
  return items ?? read;
}

function TableOfContents({
  items: itemsProp,
  target,
  headings = "h2, h3",
  root,
  offset = 24,
  title = "On this page",
  updateHash = true,
  onActiveChange,
  className,
  ...props
}: TableOfContentsProps) {
  const items = useHeadings(itemsProp, target, headings);
  const labelId = React.useId();
  const nav = React.useRef<HTMLElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const [active, setActive] = React.useState<string | null>(null);
  const [marker, setMarker] = React.useState<{ y: number; h: number } | null>(null);
  /** While a click scrolls the page, the marker goes straight to its target instead of visiting every section. */
  const travelling = React.useRef(false);

  React.useEffect(() => {
    const container = root?.current ?? null;
    const source: HTMLElement | Window = container ?? window;
    let frame = 0;
    let arrival: ReturnType<typeof setTimeout> | undefined;

    const read = () => {
      frame = 0;
      if (travelling.current) return;
      const box = container ?? document.documentElement;
      const top = container ? container.getBoundingClientRect().top : 0;
      const atEnd = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
      let current: string | null = null;
      for (const item of items) {
        const heading = document.getElementById(item.id);
        if (!heading) continue;
        // The first section is the current one even before its heading reaches the top.
        if (current === null || atEnd || heading.getBoundingClientRect().top - top <= offset + 8) current = item.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (travelling.current) {
        clearTimeout(arrival);
        arrival = setTimeout(() => {
          travelling.current = false;
        }, 120);
        return;
      }
      if (!frame) frame = requestAnimationFrame(read);
    };

    read();
    source.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(arrival);
      travelling.current = false;
      source.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items, root, offset]);

  const notify = React.useEffectEvent((id: string) => onActiveChange?.(id));
  React.useEffect(() => {
    if (active) notify(active);
  }, [active]);

  React.useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const place = () => {
      const link = active ? ul.querySelector<HTMLElement>("[aria-current]") : null;
      setMarker((prev) => {
        if (!link) return null;
        const next = { y: link.offsetTop, h: link.offsetHeight };
        return prev && prev.y === next.y && prev.h === next.h ? prev : next;
      });
      // A list longer than its own box follows too, without ever moving the page.
      const box = nav.current;
      if (link && box && box.scrollHeight > box.clientHeight) {
        const row = link.getBoundingClientRect();
        const view = box.getBoundingClientRect();
        if (row.top < view.top) box.scrollTop -= view.top - row.top + 8;
        else if (row.bottom > view.bottom) box.scrollTop += row.bottom - view.bottom + 8;
      }
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(ul);
    return () => observer.disconnect();
  }, [active]);

  const goTo = (event: React.MouseEvent, id: string) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    const heading = document.getElementById(id);
    if (!heading) return;
    event.preventDefault();
    const container = root?.current ?? null;
    const box = container ?? document.documentElement;
    const top = heading.getBoundingClientRect().top - (container ? container.getBoundingClientRect().top : 0);
    const to = Math.max(0, Math.min(box.scrollTop + top - offset, box.scrollHeight - box.clientHeight));
    setActive(id);
    travelling.current = Math.abs(to - box.scrollTop) > 1;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ top: to, behavior: calm ? "instant" : "smooth" });
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (updateHash) window.history.pushState(window.history.state, "", `#${encodeURIComponent(id)}`);
  };

  if (items.length === 0) return null;
  return (
    <nav
      ref={nav}
      data-slot="table-of-contents"
      aria-labelledby={title ? labelId : undefined}
      aria-label={title ? undefined : "On this page"}
      className={cn("text-sm", className)}
      {...props}
    >
      {title ? (
        <p id={labelId} data-slot="table-of-contents-title" className="mb-2 font-medium text-foreground">
          {title}
        </p>
      ) : null}
      <ul ref={list} data-slot="table-of-contents-list" className="relative flex flex-col border-l border-line">
        {marker ? (
          <li
            aria-hidden
            data-slot="table-of-contents-marker"
            style={{ transform: `translateY(${marker.y}px) scaleY(${marker.h})` }}
            className="pointer-events-none absolute top-0 -left-px h-px w-0.5 origin-top bg-primary transition-transform duration-base ease-standard motion-reduced:transition-none"
          />
        ) : null}
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${encodeURIComponent(item.id)}`}
              data-slot="table-of-contents-link"
              data-depth={item.depth ?? 0}
              aria-current={active === item.id ? "location" : undefined}
              onClick={(event) => goTo(event, item.id)}
              style={{ paddingLeft: `${1 + (item.depth ?? 0) * 0.75}rem` }}
              className="block rounded-r-(--nav-radius) py-1 pr-2 text-pretty text-muted-foreground outline-none transition-colors duration-fast ease-standard hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-current:text-foreground pointer-coarse:py-2.5"
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export { TableOfContents };
