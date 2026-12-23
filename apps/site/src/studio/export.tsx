/** One door to keep a theme: name it, save it here, or copy it in the form a project needs. */
import { useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { useCopy } from "@/registry/base/ui/copy-button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Textarea } from "@/registry/base/ui/textarea";
import { Braces, Check, Copy, Download, Link2, Palette, Terminal } from "@/registry/core/lib/icons";
import { parseTheme, slug, type Theme, themeToCss, themeToRegistryItem } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { installManyCommand, PACKAGE_MANAGERS, type PackageManager } from "../catalog";
import { packageManager } from "../stores";
import { themeWords } from "./describe";
import { useStudioContext } from "./state";
import { encodeTheme } from "./theme-ops";
import { Fold } from "./ui";

/** The one command that brings the engine, the style, the icon set and the faces of a theme. */
export function installOf(theme: Theme, pm: PackageManager): string {
  const faces = [theme.fonts.body, theme.fonts.display, theme.fonts.code].filter((f) => f !== "style");
  return installManyCommand(
    [
      "theme",
      `style-${theme.skin}`,
      ...(theme.icons.set === "lucide" ? [] : [`icons-${theme.icons.set}`]),
      ...[...new Set(faces)].map((f) => `font-${f}`),
    ],
    pm,
    "-y -o",
  );
}

const jsonOf = (theme: Theme) => `${JSON.stringify(theme, null, 2)}\n`;
export const linkOf = (theme: Theme) => `${window.location.origin}/theme#t=${encodeTheme(theme)}`;

function download(file: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: file.endsWith(".css") ? "text/css" : "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  URL.revokeObjectURL(url);
}

const FORMS = [
  { id: "install", icon: Terminal, name: "Install command", where: "Run it in your project, once." },
  { id: "json", icon: Braces, name: "JSON", where: "Give it to ThemeProvider as defaultTheme.", ext: ".json" },
  { id: "css", icon: Palette, name: "CSS", where: "Import it after bibz.css. No JavaScript.", ext: ".css" },
  { id: "link", icon: Link2, name: "Link", where: "Opens this very theme in the Studio." },
] as const;
type FormId = (typeof FORMS)[number]["id"];

function FormRow({ form, text, file }: { form: (typeof FORMS)[number]; text: () => string; file?: string }) {
  const { copied, copy } = useCopy();
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        data-export={form.id}
        onClick={() => void copy(text())}
        className="group/form flex min-w-0 flex-1 items-center gap-3 rounded-(--field-radius) px-2 py-2 text-left outline-none transition-colors duration-fast hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <form.icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">
            <span className="sr-only">Copy the </span>
            {form.name}
          </span>
          <span className="block text-xs text-pretty text-muted-foreground">{form.where}</span>
        </span>
        <span aria-live="polite" className={cn("text-xs text-muted-foreground", copied && "text-success")}>
          {copied ? (
            <span className="flex items-center gap-1">
              <Check className="size-3.5" /> Copied
            </span>
          ) : (
            <Copy aria-hidden className="size-3.5" />
          )}
        </span>
      </button>
      {file && (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={`Download ${file}`}
          title={file}
          onClick={() => download(file, text())}
        >
          <Download />
        </Button>
      )}
    </li>
  );
}

function JsonEditor() {
  const { theme, edit } = useStudioContext();
  const [text, setText] = useState(() => jsonOf(theme));
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-2">
      <Textarea
        aria-label="Theme as JSON"
        aria-invalid={error ? true : undefined}
        spellCheck={false}
        rows={8}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(undefined);
        }}
        className="max-h-64 font-mono text-xs"
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        onClick={() => {
          try {
            edit(parseTheme(JSON.parse(text)), { whole: true });
          } catch {
            setError("This is not valid JSON.");
          }
        }}
      >
        Wear this JSON
      </Button>
    </div>
  );
}

export function ExportMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { theme, edit, save } = useStudioContext();
  const pm = packageManager.use();
  const texts: Record<FormId, () => string> = {
    install: () => installOf(theme, pm),
    json: () => jsonOf(theme),
    css: () => themeToCss(theme),
    link: () => linkOf(theme),
  };
  const id = slug(theme.name);
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button type="button" size="sm" aria-label="Save or export the theme">
          <Download /> <span className="max-sm:hidden">Export</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(23rem,calc(100vw-1rem))] p-3"
        // The panel takes the focus, not the name: on a phone, a field would bring the keyboard up.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <PopoverTitle className="sr-only">Save or export the theme</PopoverTitle>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <Input
            aria-label="Name of the theme"
            size={12}
            maxLength={40}
            value={theme.name}
            onChange={(e) => edit((t) => ({ ...t, name: e.target.value }))}
            onBlur={(e) => !e.target.value.trim() && edit((t) => ({ ...t, name: "Untitled" }))}
            className="h-8 min-w-0 flex-1"
          />
          <Button type="submit" size="sm" variant="outline">
            Save here
          </Button>
        </form>
        <p className="mt-2 truncate px-2 text-xs text-muted-foreground" title={themeWords(theme)}>
          {themeWords(theme)}
        </p>
        <ul className="mt-1.5 mb-2 -mr-1 space-y-0.5">
          {FORMS.map((form) => (
            <FormRow
              key={form.id}
              form={form}
              text={texts[form.id]}
              file={"ext" in form ? `${id}${form.ext}` : undefined}
            />
          ))}
        </ul>
        <div className="px-2">
          <Fold title="More" summary="package manager, JSON, registry">
            <SegmentedControl<PackageManager>
              label="Package manager of the install command"
              stretch
              size="sm"
              value={pm}
              onValueChange={packageManager.set}
              options={PACKAGE_MANAGERS.map((p) => ({ value: p, label: p }))}
            />
            <JsonEditor key={theme.skin + theme.name} />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="w-full"
              onClick={() => download(`preset-${id}.json`, `${JSON.stringify(themeToRegistryItem(theme), null, 2)}\n`)}
            >
              <Download /> Registry item, for your own registry
            </Button>
          </Fold>
        </div>
      </PopoverContent>
    </Popover>
  );
}
