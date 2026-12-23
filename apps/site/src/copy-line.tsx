/** One command to copy: the whole line is the button. */
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export function CopyLine({
  text,
  command = true,
  className,
}: {
  text: string;
  /** A line for the terminal, marked with a prompt. */
  command?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "flex min-h-10 min-w-0 max-w-full cursor-pointer items-center gap-3 rounded-sm text-left font-mono text-[13px] text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {command && (
        <span aria-hidden className="text-primary">
          $
        </span>
      )}
      <span className="min-w-0 truncate">{text}</span>
      {copied ? <Check className="size-3.5 shrink-0 text-success" /> : <Copy className="size-3.5 shrink-0" />}
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
