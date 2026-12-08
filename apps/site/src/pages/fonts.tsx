/**
 * The fonts: every face of the font axis by genre, each previewed in itself
 * (its CSS fetched as the card scrolls into view), with buttons that put it on
 * the theme and the line that installs it.
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { FONT_GENRES, FONTS, type FontId, type FontOption, type FontRole } from "@/registry/core/lib/fonts";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CopyButton } from "../code-block";
import { loadFont } from "../fonts";
import { Page, PageHeader, Panel } from "../page";

const ROLES: readonly { role: FontRole; label: string }[] = [
  { role: "body", label: "Body" },
  { role: "display", label: "Headings" },
  { role: "code", label: "Code" },
];

function FontCard({ font, sample }: { font: FontOption; sample: string }) {
  const { theme, setTheme } = useTheme();
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void loadFont(font.id as FontId).then(() => setReady(true));
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [font.id]);
  const install = `pnpm dlx shadcn@latest add @bibz/font-${font.id}`;
  return (
    <article ref={ref} className="flex flex-col gap-3 rounded-(--card-radius) border border-line bg-card p-4">
      <header className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{font.name}</span>
        <span className="text-xs text-muted-foreground">
          {font.pkg.startsWith("@fontsource-variable/") ? "variable" : "static"}
        </span>
      </header>
      <p
        className={cn("min-h-16 text-2xl leading-snug break-words transition-opacity", !ready && "opacity-40")}
        style={{ fontFamily: font.family }}
      >
        {sample}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {ROLES.filter(({ role }) => (font.roles as readonly FontRole[]).includes(role)).map(({ role, label }) => {
          const active = theme.fonts[role] === font.id;
          return (
            <Button
              key={role}
              size="xs"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => setTheme((t) => ({ ...t, fonts: { ...t.fonts, [role]: font.id } }))}
            >
              {label}
            </Button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 rounded-md bg-surface-sunken py-1 pr-1 pl-2 font-mono text-xs text-muted-foreground">
        <span className="flex-1 truncate">{install}</span>
        <CopyButton text={install} />
      </div>
    </article>
  );
}

export function FontsPage() {
  const [sample, setSample] = useState("The quick brown fox jumps over the lazy dog 0123456789");
  return (
    <Page>
      <PageHeader
        title="Fonts"
        lead={
          <>
            {FONTS.length} faces, self-hosted through Fontsource. Put one on the theme as the body, headings or code
            face; in your app, import its package once (
            <code className="font-mono">import "@fontsource-variable/inter"</code>) or load it when the theme picks it.
          </>
        }
      />
      <Panel>
        <Input
          className="max-w-xl"
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          aria-label="Sample text"
          placeholder="Type a sample…"
        />
        {FONT_GENRES.map((genre) => {
          const fonts = FONTS.filter((f) => f.genre === genre.id);
          return (
            <section key={genre.id} className="mt-10">
              <h2 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {genre.name} · {fonts.length}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {fonts.map((font) => (
                  <FontCard key={font.id} font={font} sample={sample || font.name} />
                ))}
              </div>
            </section>
          );
        })}
      </Panel>
    </Page>
  );
}
