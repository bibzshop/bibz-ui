import { Button } from "@/registry/base/ui/button";
import { CopyButton, useCopy } from "@/registry/base/ui/copy-button";
import { CheckIcon, CopyIcon } from "@/registry/core/lib/icons";

export default function CopyButtonDemo() {
  return (
    <div className="flex w-full max-w-sm items-center gap-2 rounded-(--field-radius) border bg-field py-1 pr-1 pl-3 font-mono text-sm">
      <span className="min-w-0 flex-1 truncate">pnpm dlx shadcn add @bibz/copy-button</span>
      <CopyButton value="pnpm dlx shadcn add @bibz/copy-button" label="Copy command" tooltip size="sm" />
    </div>
  );
}

function CustomTrigger() {
  const { copied, copy } = useCopy();
  return (
    <Button variant="outline" size="sm" onClick={() => void copy("a1b2-c3d4-e5f6")}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "Copied" : "Copy the invite code"}
    </Button>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-center gap-2">
      <CopyButton value="xs" size="xs" />
      <CopyButton value="sm" size="sm" />
      <CopyButton value="md" />
      <CopyButton value="lg" size="lg" variant="outline" />
    </div>
  ),
  "useCopy hook": CustomTrigger,
};

export const props = [
  { name: "value", type: "string | (() => string)", description: "What to copy; a function is read on click." },
  { name: "label", type: "string", default: '"Copy"', description: "Accessible name before copying." },
  { name: "copiedLabel", type: "string", default: '"Copied"', description: "Announced once copied." },
  { name: "tooltip", type: "boolean", default: "false", description: "Show the label in a tooltip." },
  { name: "timeout", type: "number", default: "2000", description: "How long the check stays, in ms." },
  { name: "onCopy", type: "(text: string) => void" },
  { name: "onError", type: "(error: Error) => void" },
  { name: "variant / size", type: "IconButton's", default: '"ghost" / "md"' },
];
