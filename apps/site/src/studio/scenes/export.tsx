/**
 * The export stage: the three steps to take the theme into a project (install,
 * apply on <html>, the file in the format picked in the bubble) and the JSON
 * to edit by hand.
 */
import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/registry/base/ui/textarea";
import { parseTheme, type Theme } from "@/registry/core/lib/theme";
import { CodeBlock } from "../../code-block";
import { buildCliCommand, buildHtmlSnippet } from "../../theme-builder/theme-utils";
import { exportFile } from "../panels-base";
import { type ThemeUpdate, useExportFormat } from "../state";
import { Bench } from "./parts";

function JsonEditor({ theme, onChange }: { theme: Theme; onChange: (next: ThemeUpdate) => void }) {
  const [text, setText] = useState(() => JSON.stringify(theme, null, 2));
  const [error, setError] = useState<string | null>(null);
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) {
      setText(JSON.stringify(theme, null, 2));
      setError(null);
    }
  }, [theme]);
  return (
    <div className="space-y-1.5">
      <Textarea
        aria-label="Theme JSON"
        spellCheck={false}
        rows={18}
        value={text}
        onFocus={() => {
          editing.current = true;
        }}
        onBlur={() => {
          editing.current = false;
          setText(JSON.stringify(theme, null, 2));
          setError(null);
        }}
        onChange={(e) => {
          setText(e.target.value);
          try {
            onChange(parseTheme(JSON.parse(e.target.value)));
            setError(null);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Invalid JSON");
          }
        }}
        className="font-mono text-xs leading-snug"
      />
      {error && <p className="font-mono text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export function ExportScene({ theme, onChange }: { theme: Theme; onChange: (next: ThemeUpdate) => void }) {
  const format = useExportFormat();
  const out = exportFile(theme, format);
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <div className="grid content-start gap-3">
        <Bench title="1 · Install" lead="The theme engine, the style, the icon set and the faces the theme uses.">
          <CodeBlock code={buildCliCommand(theme)} file="install.sh" dense />
        </Bench>
        <Bench
          title="2 · Apply on <html>"
          lead="For static or server-rendered pages. In a React app, ThemeProvider writes the same."
        >
          <CodeBlock code={buildHtmlSnippet(theme)} file="index.html" dense />
        </Bench>
        <Bench
          title="Edit by hand"
          lead="Every field is optional and read tolerantly: a wrong value falls back on its default. Changes apply as you type."
        >
          <JsonEditor theme={theme} onChange={onChange} />
        </Bench>
      </div>
      <Bench title={`3 · The file · ${out.file}`} lead="Pick the format in the bubble; download or copy it from there.">
        <CodeBlock code={out.text} file={out.file} />
      </Bench>
    </div>
  );
}
