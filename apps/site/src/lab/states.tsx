/** Every state of a component at once, side by side with another theme if asked. */
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/registry/core/lib/utils";
import { entry, loadDemo, type PrimitivesId } from "../catalog";
import { DemoBoundary, useAsync } from "../demo";
import { ThemeFrame } from "../studio/live";
import { type Forced, force, prepareForce } from "./force";
import type { Look } from "./scene";
import { SPECS, STATES, STILL, type StateId } from "./specs";

const FORCED: Partial<Record<StateId, Forced>> = { hover: "hover", focus: "focus", active: "active" };

function Cell({ state, wide, children }: { state: StateId; wide: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const forced = FORCED[state];
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !forced) return;
    prepareForce();
    force(el, forced);
    // A demo may arrive or grow later.
    const seen = new MutationObserver(() => force(el, forced));
    seen.observe(el, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, [forced]);
  return (
    <section
      data-lab-state={state}
      className={cn(
        "flex min-w-0 flex-col gap-4 border-r border-b border-line p-4 [content-visibility:auto] [contain-intrinsic-size:auto_10rem]",
        wide && "col-span-full",
      )}
    >
      <h3 className="text-xs text-muted-foreground">{STATES.find((s) => s.id === state)?.name}</h3>
      <div
        ref={ref}
        dir={state === "rtl" ? "rtl" : undefined}
        // A picture of a state is not a control to use: only the first one is.
        inert={forced ? true : undefined}
        className="flex min-h-20 flex-1 items-center justify-center"
      >
        <DemoBoundary>{children}</DemoBoundary>
      </div>
    </section>
  );
}

const flags = (id: StateId) => ({
  disabled: id === "disabled",
  loading: id === "loading",
  error: id === "error" ? (true as const) : undefined,
  long: id === "long",
  rtl: id === "rtl",
});

const Grid = memo(function Grid({ item, lib }: { item: string; lib: PrimitivesId }) {
  const spec = SPECS[item];
  const e = entry(item);
  const demo = useAsync(() => (e && !spec ? loadDemo(e, lib) : undefined), [item, lib]);
  if (spec) {
    const still = STILL.has(item);
    const shown = STATES.filter(
      (s) =>
        s.id === "default" ||
        s.id === "rtl" ||
        (s.id in FORCED || s.id === "disabled" ? !still : spec.also?.includes(s.id as "long")),
    );
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))]">
        {shown.map((s) => (
          <Cell key={s.id} state={s.id} wide={false}>
            {spec.render(flags(s.id))}
          </Cell>
        ))}
      </div>
    );
  }
  const Demo = demo?.default;
  if (!Demo) return <div className="m-4 h-40 animate-pulse rounded-(--card-radius) bg-muted" />;
  const full = demo.layout === "fullscreen";
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(28rem,100%),1fr))]">
      {(["default", "hover", "focus", "disabled", "rtl"] as const).map((id) => (
        <Cell key={id} state={id} wide={full}>
          <fieldset
            disabled={id === "disabled"}
            className={cn(
              "w-full min-w-0",
              demo.layout !== "padded" && "flex justify-center",
              full && "relative h-[34rem] overflow-hidden",
            )}
          >
            <Demo />
          </fieldset>
        </Cell>
      ))}
    </div>
  );
});

export function States({ item, looks, lib }: { item: string; looks: readonly Look[]; lib: PrimitivesId }) {
  const box = useRef<HTMLDivElement>(null);
  const two = looks.length > 1;
  useEffect(() => {
    if (!two) return;
    const panes = [...(box.current?.querySelectorAll<HTMLElement>("[data-lab-pane]") ?? [])];
    let lead: EventTarget | null = null;
    const off = panes.flatMap((pane) => {
      const take = () => {
        lead = pane;
      };
      const move = () => {
        if (lead === pane) for (const p of panes) if (p !== pane) p.scrollTop = pane.scrollTop;
      };
      for (const t of ["pointerenter", "wheel", "touchstart", "focusin"])
        pane.addEventListener(t, take, { passive: true });
      pane.addEventListener("scroll", move, { passive: true });
      return [
        () => {
          for (const t of ["pointerenter", "wheel", "touchstart", "focusin"]) pane.removeEventListener(t, take);
          pane.removeEventListener("scroll", move);
        },
      ];
    });
    return () => {
      for (const f of off) f();
    };
  }, [two]);
  return (
    <div
      ref={box}
      className={cn(
        "grid min-h-0 flex-1",
        two && "max-md:grid-rows-2 max-md:divide-y md:grid-cols-2 md:divide-x divide-line",
      )}
    >
      {looks.map((look) => (
        <div key={look.key} className="flex min-h-0 min-w-0 flex-col">
          {two && (
            <p className="flex h-7 shrink-0 items-center justify-center border-b border-line bg-background text-xs text-muted-foreground">
              {look.label}
            </p>
          )}
          <ThemeFrame live theme={look.theme} className="min-h-0 flex-1">
            <div
              data-lab-pane
              role="group"
              aria-label={`States, ${look.label}`}
              className="absolute inset-0 overflow-auto outline-none"
            >
              <Grid item={item} lib={lib} />
            </div>
          </ThemeFrame>
        </div>
      ))}
    </div>
  );
}
