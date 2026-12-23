/** Code on the site: the library's own code block, in the colours of the active style. */
import {
  CodeBlockActions,
  CodeBlockFilename,
  CodeBlockHeader,
  CodeBlock as LibraryCodeBlock,
} from "@/registry/ai/ui/code-block";
import { CopyButton as LibraryCopyButton } from "@/registry/base/ui/copy-button";
import { cn } from "@/registry/core/lib/utils";

export function CopyButton({ text, className }: { text: string; className?: string }) {
  return <LibraryCopyButton value={text} size="xs" className={className} />;
}

const langOf = (file: string) => file.split(".").at(-1) ?? "tsx";

export function CodeBlock({
  code,
  file,
  className,
  dense = false,
}: {
  code: string;
  /** Names the block and gives its language; a `.sh` is a command and needs no name. */
  file: string;
  className?: string;
  /** A shorter block: folds sooner. */
  dense?: boolean;
}) {
  const lang = langOf(file);
  if (lang === "sh")
    return (
      <LibraryCodeBlock
        code={code}
        language="bash"
        labels={{ code: `Command: ${code}` }}
        className={cn("[&_pre]:pr-12", className)}
      >
        <CopyButton text={code} className="absolute top-1.5 right-1.5 z-10 bg-surface-sunken" />
      </LibraryCodeBlock>
    );
  return (
    <LibraryCodeBlock
      code={code}
      language={lang}
      maxLines={dense ? 18 : 32}
      labels={{ code: `${file}: ${code.trim().split("\n", 1)[0]}` }}
      className={className}
    >
      <CodeBlockHeader>
        <CodeBlockFilename className="font-normal text-muted-foreground">{file}</CodeBlockFilename>
        <CodeBlockActions>
          <CopyButton text={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
    </LibraryCodeBlock>
  );
}
