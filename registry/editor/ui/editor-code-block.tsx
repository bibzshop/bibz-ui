"use client";

/**
 * Editor code block — code blocks highlighted by lowlight (highlight.js
 * grammars), with a language picker and a copy button. Token colours come
 * from the categorical palette (`--cat-*`) in `editor.css`, so they follow the
 * style and the mode. `codeBlockExtension({ languages })` replaces
 * StarterKit's plain code block; `languages` defaults to lowlight's `common` set.
 *
 *   <RichTextEditor extensions={[codeBlockExtension()]}>
 */
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps, ReactNodeViewRenderer } from "@tiptap/react";
import { common, createLowlight, type LanguageFn } from "lowlight";

import { CopyButton } from "@/registry/base/ui/copy-button";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";

const LABELS: Record<string, string> = {
  plaintext: "Plain text",
  bash: "Bash",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  css: "CSS",
  diff: "Diff",
  go: "Go",
  graphql: "GraphQL",
  ini: "INI",
  java: "Java",
  javascript: "JavaScript",
  json: "JSON",
  kotlin: "Kotlin",
  less: "Less",
  lua: "Lua",
  makefile: "Makefile",
  markdown: "Markdown",
  objectivec: "Objective-C",
  perl: "Perl",
  php: "PHP",
  "php-template": "PHP template",
  python: "Python",
  "python-repl": "Python REPL",
  r: "R",
  ruby: "Ruby",
  rust: "Rust",
  scss: "SCSS",
  shell: "Shell",
  sql: "SQL",
  swift: "Swift",
  typescript: "TypeScript",
  vbnet: "VB.NET",
  wasm: "WebAssembly",
  xml: "HTML / XML",
  yaml: "YAML",
};

function CodeBlockView({ node, updateAttributes, extension, editor }: ReactNodeViewProps) {
  const languages: string[] = extension.options.lowlight.listLanguages();
  const language = (node.attrs.language as string | null) ?? "plaintext";
  return (
    <NodeViewWrapper data-slot="editor-code-block" className="bibz-code-block">
      <div
        contentEditable={false}
        data-slot="editor-code-block-header"
        className="flex items-center justify-between gap-2 border-b border-line-subtle px-2 py-1 select-none"
      >
        <NativeSelect
          size="sm"
          aria-label="Language"
          value={language}
          disabled={!editor.isEditable}
          onChange={(e) => updateAttributes({ language: e.target.value })}
          className="h-7 border-transparent bg-transparent py-0 pr-7 pl-2 text-xs text-muted-foreground shadow-none"
        >
          {["plaintext", ...languages.filter((l) => l !== "plaintext").sort()].map((l) => (
            <NativeSelectOption key={l} value={l}>
              {LABELS[l] ?? l}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <CopyButton value={() => node.textContent} label="Copy code" size="sm" />
      </div>
      <pre spellCheck={false}>
        <NodeViewContent<"code"> as="code" className={`hljs language-${language}`} />
      </pre>
    </NodeViewWrapper>
  );
}

export interface CodeBlockExtensionOptions {
  /** Grammars to register, by name. Default: lowlight's `common` (about 35). */
  languages?: Record<string, LanguageFn>;
  defaultLanguage?: string;
}

function codeBlockExtension({ languages = common, defaultLanguage = "plaintext" }: CodeBlockExtensionOptions = {}) {
  return CodeBlockLowlight.extend({
    addNodeView() {
      return ReactNodeViewRenderer(CodeBlockView);
    },
  }).configure({
    lowlight: createLowlight(languages),
    defaultLanguage,
    HTMLAttributes: { class: "bibz-code" },
  });
}

export { codeBlockExtension, CodeBlockView };
