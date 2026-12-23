/**
 * A demo alone on the screen, in a page of its own (`/preview/:name`), so its breakpoints, its
 * menus and its scrolling are the real ones. Escape closes it, from inside the demo too.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ArrowUpRight, Monitor, Smartphone, Tablet, X } from "@/registry/core/lib/icons";

const WIDTHS = { full: "100%", tablet: "768px", phone: "375px" } as const;

export function Fullscreen({ name, title, onClose }: { name: string; title: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [width, setWidth] = useState<keyof typeof WIDTHS>("full");
  const src = `/preview/${encodeURIComponent(name)}`;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && (e.data as { type?: string } | null)?.type === "bibz-preview-escape")
        el?.close();
    };
    window.addEventListener("message", onMessage);
    return () => {
      document.documentElement.style.overflow = overflow;
      window.removeEventListener("message", onMessage);
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={`${title}, full screen`}
      onClose={onClose}
      className="site-fullscreen m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-surface-sunken text-foreground open:flex"
    >
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-background px-3 sm:px-4">
        <h2 className="mr-auto truncate text-sm font-medium">{title}</h2>
        <SegmentedControl
          label="Width"
          size="sm"
          iconOnly
          className="max-md:hidden"
          value={width}
          onValueChange={setWidth}
          options={[
            { value: "full", label: "Whole screen", icon: <Monitor /> },
            { value: "tablet", label: "Tablet, 768 px", icon: <Tablet /> },
            { value: "phone", label: "Phone, 375 px", icon: <Smartphone /> },
          ]}
        />
        <Button asChild variant="ghost" size="icon-sm" title="Open in a new tab">
          <a href={src} target="_blank" rel="noreferrer" aria-label="Open in a new tab">
            <ArrowUpRight />
          </a>
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={() => dialog.current?.close()}>
          <X />
        </Button>
      </header>
      <iframe
        src={src}
        title={title}
        className="mx-auto block min-h-0 w-full flex-1 border-0 bg-surface-page transition-[max-width] duration-slow ease-standard motion-reduced:transition-none"
        style={{ maxWidth: WIDTHS[width] }}
      />
    </dialog>
  );
}
