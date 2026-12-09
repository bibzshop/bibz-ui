import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockTitle,
} from "@/registry/ai/ui/code-block";

const code = `import { useState } from "react";

export function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);
  return <button onClick={() => setCount((c) => c + 1)}>Clicked {count} times</button>;
}`;

export default function CodeBlockDemo() {
  return (
    <CodeBlock code={code} language="tsx" showLineNumbers className="max-w-2xl">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <CodeBlockFilename>counter.tsx</CodeBlockFilename>
        </CodeBlockTitle>
        <CodeBlockLanguage className="ml-auto" />
        <CodeBlockActions>
          <CodeBlockCopyButton aria-label="Copy code" />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  );
}

export const variants = {
  Plain: () => (
    <CodeBlock
      code={'curl -s https://api.example.com/v1/models | jq ".data[].id"'}
      language="bash"
      className="max-w-2xl"
    />
  ),
  "Language header": () => (
    <CodeBlock
      code={JSON.stringify({ model: "sonnet", temperature: 0.2, tools: ["search"] }, null, 2)}
      language="json"
      className="max-w-md"
    >
      <CodeBlockHeader>
        <CodeBlockLanguage />
        <CodeBlockActions>
          <CodeBlockCopyButton aria-label="Copy code" />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  ),
  Glass: () => (
    <CodeBlock code={code} language="tsx" effect="glass" className="max-w-2xl">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <CodeBlockFilename>counter.tsx</CodeBlockFilename>
        </CodeBlockTitle>
        <CodeBlockLanguage className="ml-auto" />
      </CodeBlockHeader>
    </CodeBlock>
  ),
};

export const props = [
  { name: "code", type: "string" },
  { name: "language", type: "string", description: "A fence tag (ts, py, sh…); unknown ones render as plain text." },
  { name: "showLineNumbers", type: "boolean", default: "false" },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    description: "Surface material; inherits the global effect when omitted.",
  },
];
