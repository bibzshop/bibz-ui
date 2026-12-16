/**
 * The export layer: install the theme in a project (CLI and the attributes on
 * <html>), or take it as CSS, JSON or a registry item; and edit the JSON by hand.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Textarea } from "@/registry/base/ui/textarea";
import { Download } from "@/registry/core/lib/icons";
import { parseTheme, slug, themeToCss, themeToRegistryItem } from "@/registry/core/lib/theme";
import { CodeBlock, CopyButton } from "../code-block";
import { buildCliCommand, buildHtmlSnippet, downloadTextFile } from "../theme-builder/theme-utils";
import { Field, LayerIntro, type LayerProps, Note, Section } from "./ui";

type Format = "css" | "json" | "registry";

const FORMAT_WORDS: Record<Format, string> = {
  css: "A stylesheet that reproduces the theme without JavaScript (needs bibz.css). Overlay reveals and the liquid refraction still need the engine's runtime.",
  json: "The theme as data: keep it in your repository, or load it with parseTheme().",
  registry: "A shadcn registry item that installs the style, the fonts and the icon set it uses.",
};

function JsonEditor({ theme, onChange }: LayerProps) {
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
        rows={16}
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
        className="font-mono text-[11px] leading-snug"
      />
      {error && <p className="font-mono text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export function ExportLayer({ theme, onChange }: LayerProps) {
  const [format, setFormat] = useState<Format>("json");
  const id = slug(theme.name);
  const cli = buildCliCommand(theme);
  const html = buildHtmlSnippet(theme);
  const files: Record<Format, { file: string; mime: string; text: string }> = {
    css: { file: `${id}.css`, mime: "text/css", text: themeToCss(theme) },
    json: { file: `${id}.json`, mime: "application/json", text: `${JSON.stringify(theme, null, 2)}\n` },
    registry: {
      file: `preset-${id}.json`,
      mime: "application/json",
      text: `${JSON.stringify(themeToRegistryItem(theme), null, 2)}\n`,
    },
  };
  const out = files[format];
  return (
    <div>
      <LayerIntro
        title="Export"
        lead="Take the theme into a project. Install what it is made of with one command, then put its attributes on <html>, or take it as a file."
      />

      <Section title="1. Install" hint="The theme engine, the style, the icon set and the faces it uses.">
        <div className="flex items-center justify-end">
          <CopyButton text={cli} />
        </div>
        <CodeBlock code={cli} file="install.sh" dense />
      </Section>

      <Section
        title="2. Apply on <html>"
        hint="For static or server-rendered pages; ThemeProvider writes the same in a React app."
      >
        <div className="flex items-center justify-end">
          <CopyButton text={html} />
        </div>
        <CodeBlock code={html} file="index.html" dense />
      </Section>

      <Section title="Files">
        <SegmentedControl<Format>
          label="Format"
          stretch
          size="sm"
          value={format}
          onValueChange={setFormat}
          options={[
            { value: "json", label: "Theme JSON" },
            { value: "css", label: "CSS" },
            { value: "registry", label: "Registry item" },
          ]}
        />
        <p className="text-xs text-muted-foreground">{FORMAT_WORDS[format]}</p>
        <CodeBlock code={out.text} file={out.file} dense />
        <Button type="button" className="w-full" onClick={() => downloadTextFile(out.file, out.text, out.mime)}>
          <Download /> Download {out.file}
        </Button>
        <Note>
          To ship it as a preset of the library, save the JSON as{" "}
          <code className="font-mono text-foreground">registry/themes/presets/{id}.json</code> and run{" "}
          <code className="font-mono text-foreground">pnpm gen</code>.
        </Note>
      </Section>

      <Section
        title="Edit the JSON"
        hint="Every field is optional and read tolerantly: a wrong value falls back on its default."
      >
        <Field label="Theme">
          <JsonEditor theme={theme} onChange={onChange} />
        </Field>
      </Section>
    </div>
  );
}
