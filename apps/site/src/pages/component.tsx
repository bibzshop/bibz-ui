import { Component, type ComponentType, type ErrorInfo, type ReactNode, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { cn } from "@/registry/core/lib/utils";
import { type DemoModule, type Entry, entry, installCommand, loadDemo, loadDemoSource, loadSource } from "../catalog";
import { CodeBlock, CopyButton } from "../code-block";
import { Sidebar } from "../sidebar";
import { NotFound } from "./not-found";

class DemoBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }
  override render() {
    if (this.state.error) {
      return <div className="text-sm text-destructive">This demo failed to render: {this.state.error.message}</div>;
    }
    return this.props.children;
  }
}

export function Preview({ Demo, layout }: { Demo: ComponentType; layout?: DemoModule["layout"] }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-(--card-radius) border border-line bg-surface-page surface-page",
        layout === "fullscreen" ? "h-[34rem]" : "min-h-56 p-8",
        layout !== "padded" && layout !== "fullscreen" && "flex items-center justify-center",
      )}
    >
      <DemoBoundary>
        <Demo />
      </DemoBoundary>
    </div>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1 border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={value === t}
          onClick={() => onChange(t)}
          className={cn(
            "-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground",
            value === t && "border-primary text-foreground",
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function useAsync<T>(load: (() => Promise<T> | undefined) | undefined, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the caller passes the deps.
  useEffect(() => {
    setValue(undefined);
    let live = true;
    void load?.()?.then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, deps);
  return value;
}

function Files({ item }: { item: Entry }) {
  const files = item.files ?? [];
  const [active, setActive] = useState(0);
  const file = files[active];
  const code = useAsync(() => (file ? loadSource(item, file) : undefined), [item.name, active]);
  if (!file) return null;
  return (
    <div>
      {files.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {files.map((f, i) => (
            <button
              key={f.path}
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                "rounded-md px-2 py-1 font-mono text-xs text-muted-foreground hover:bg-accent",
                i === active && "bg-selected text-selected-foreground",
              )}
            >
              {f.path.split("/").at(-1)}
            </button>
          ))}
        </div>
      )}
      {code !== undefined ? (
        <CodeBlock code={code} file={file.path} />
      ) : (
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      )}
    </div>
  );
}

export function ComponentPage() {
  const { name = "" } = useParams();
  const item = entry(name);
  const demo = useAsync(() => (item ? loadDemo(item) : undefined), [name]);
  const demoCode = useAsync(() => (item ? loadDemoSource(item) : undefined), [name]);
  const [tab, setTab] = useState("Preview");
  useEffect(() => setTab("Preview"), [name]);
  if (!item) return <NotFound />;
  const cmd = installCommand(item.name);
  const deps = item.registryDependencies ?? [];
  return (
    <div className="mx-auto flex max-w-7xl gap-8 px-4">
      <Sidebar />
      <main className="min-w-0 flex-1 py-10">
        <div className="text-sm text-muted-foreground">
          <Link to="/components" className="hover:text-foreground">
            Components
          </Link>{" "}
          / {item.family}
        </div>
        <h1 className="mt-1 text-3xl font-semibold type-display">{item.title ?? item.name}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{item.description}</p>

        <div className="mt-6 flex max-w-2xl items-center gap-2 rounded-md border border-line bg-surface-sunken py-1.5 pr-1.5 pl-3 font-mono text-sm">
          <span className="text-muted-foreground">$</span>
          <span className="flex-1 truncate">{cmd}</span>
          <CopyButton text={cmd} />
        </div>

        <section className="mt-8">
          <Tabs tabs={["Preview", "Code"]} value={tab} onChange={setTab} />
          <div className="mt-4">
            {tab === "Preview" ? (
              demo ? (
                <Preview Demo={demo.default} layout={demo.layout} />
              ) : item.hasDemo ? (
                <div className="h-56 animate-pulse rounded-lg bg-muted" />
              ) : (
                <div className="text-sm text-muted-foreground">No demo yet.</div>
              )
            ) : demoCode !== undefined ? (
              <CodeBlock code={demoCode} file="demo.tsx" />
            ) : null}
          </div>
        </section>

        {demo?.variants && Object.keys(demo.variants).length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold type-display">Variants</h2>
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              {Object.entries(demo.variants).map(([label, Variant]) => (
                <div key={label}>
                  <div className="mb-2 text-sm font-medium">{label}</div>
                  <Preview Demo={Variant} layout={demo.layout === "fullscreen" ? "padded" : demo.layout} />
                </div>
              ))}
            </div>
          </section>
        )}

        {demo?.props && demo.props.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold type-display">Props</h2>
            <div className="mt-4 overflow-x-auto rounded-lg border border-line">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Prop</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Default</th>
                    <th className="px-3 py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {demo.props.map((p) => (
                    <tr key={p.name} className="border-t border-line align-top">
                      <td className="px-3 py-2 font-mono text-xs">{p.name}</td>
                      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{p.type}</td>
                      <td className="px-3 py-2 font-mono text-xs">{p.default ?? "—"}</td>
                      <td className="px-3 py-2">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="mt-10">
          <h2 className="text-xl font-semibold type-display">Source</h2>
          <p className="mt-1 text-sm text-muted-foreground">What the install command copies into your project.</p>
          <div className="mt-4">
            <Files item={item} />
          </div>
        </section>

        {(deps.length > 0 || (item.dependencies?.length ?? 0) > 0) && (
          <section className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
            {deps.length > 0 && (
              <div>
                <h3 className="font-medium">Registry dependencies</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {deps.map((d) => {
                    const local = d.replace(/^@bibz\//, "");
                    return (
                      <li key={d}>
                        <Link
                          to={`/components/${local}`}
                          className="rounded-md border border-line px-2 py-0.5 font-mono text-xs hover:bg-accent"
                        >
                          {d}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {(item.dependencies?.length ?? 0) > 0 && (
              <div>
                <h3 className="font-medium">npm dependencies</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {item.dependencies?.map((d) => (
                    <li key={d} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs">
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
