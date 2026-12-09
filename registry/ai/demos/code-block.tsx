import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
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
        <CodeBlockActions>
          <CodeBlockCopyButton aria-label="Copy code" />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  );
}

export const variants = {
  Plain: () => <CodeBlock code={'curl -s https://api.example.com/v1/models | jq ".data[].id"'} language="bash" />,
  JSON: () => (
    <CodeBlock
      code={JSON.stringify({ model: "sonnet", temperature: 0.2, tools: ["search"] }, null, 2)}
      language="json"
    />
  ),
};

export const props = [
  { name: "code", type: "string" },
  { name: "language", type: "string", description: "A fence tag (ts, py, sh…); unknown ones render as plain text." },
  { name: "showLineNumbers", type: "boolean", default: "false" },
];
