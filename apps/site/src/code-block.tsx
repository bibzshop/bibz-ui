import { useEffect, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Check, Copy } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      className={className}
      aria-label="Copy"
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}

const langOf = (file: string) => file.split(".").at(-1) ?? "tsx";

/** Highlighted source, Shiki loaded on demand, light and dark themes. */
export function CodeBlock({
  code,
  file,
  className,
  dense = false,
}: {
  code: string;
  file: string;
  className?: string;
  /** A shorter block (usage snippets): scrolls sooner. */
  dense?: boolean;
}) {
  const body = cn("overflow-auto p-4 font-mono text-[13px] leading-relaxed", dense ? "max-h-72" : "max-h-[32rem]");
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void import("shiki/bundle/web").then(({ codeToHtml }) =>
      codeToHtml(code, { lang: langOf(file), themes: { light: "github-light", dark: "github-dark" } }).then((out) => {
        if (live) setHtml(out);
      }),
    );
    return () => {
      live = false;
    };
  }, [code, file]);
  return (
    <div className={cn("relative min-w-0 max-w-full rounded-lg border border-line bg-surface-sunken", className)}>
      <CopyButton text={code} className="absolute top-2 right-2" />
      {html ? (
        <div
          className={body}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki output of our own source files.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className={body}>{code}</pre>
      )}
    </div>
  );
}
