/**
 * Anatomy: one real Card, taken apart in depth. Each part sits on its own
 * layer (`translateZ`) and carries a numbered callout, keyed to the same
 * number in the code beside it; pointing at a line outlines its part.
 * Scrolling through the section brings the layers down until the card is
 * whole and seen face on. Reduced motion or a phone: a still, half-open view.
 */
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/base/ui/card";
import { Progress } from "@/registry/base/ui/progress";
import { cn } from "@/registry/core/lib/utils";
import { useInView, useMedia, useReducedMotion } from "./hooks";

type LayerId =
  | "card"
  | "card-header"
  | "card-title"
  | "card-action"
  | "card-content"
  | "progress"
  | "card-footer"
  | "button";

/** Each part, its depth, and its line in the listing (indent, open tag). */
const LAYERS: readonly { id: LayerId; z: number; indent: number; line: string }[] = [
  { id: "card", z: 0, indent: 0, line: "<Card>" },
  { id: "card-header", z: 1, indent: 1, line: "<CardHeader>" },
  { id: "card-title", z: 2, indent: 2, line: "<CardTitle>Release 2.4</CardTitle>" },
  { id: "card-action", z: 3, indent: 2, line: "<CardAction><Badge>Ready</Badge></CardAction>" },
  { id: "card-content", z: 1, indent: 1, line: "<CardContent>" },
  { id: "progress", z: 2, indent: 2, line: "<Progress value={86} />" },
  { id: "card-footer", z: 1, indent: 1, line: "<CardFooter>" },
  { id: "button", z: 2, indent: 2, line: "<Button>Publish</Button>" },
];

/** Closing tags, printed after the line of the layer they close. */
const CLOSE: Partial<Record<LayerId, string[]>> = {
  "card-action": ["</CardHeader>"],
  progress: ["</CardContent>"],
  button: ["</CardFooter>", "</Card>"],
};

const DEPTH = 64;

function within(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Anatomy() {
  const reduced = useReducedMotion();
  const mid = useMedia("(min-width: 768px)");
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState<Partial<Record<LayerId, { x: number; y: number }>>>({});
  const [active, setActive] = useState<LayerId | null>(null);
  const near = useInView(sectionRef, "0px");
  const scrolled = mid && !reduced;

  const layer = (id: LayerId, z: number): CSSProperties => ({
    transform: `translateZ(calc(var(--e) * ${z * DEPTH}px))`,
    transformStyle: "preserve-3d",
    outline:
      active === id
        ? "2px solid var(--primary)"
        : id === "card"
          ? undefined
          : "1px dashed color-mix(in oklab, var(--foreground) calc(var(--e) * 40%), transparent)",
    outlineOffset: 3,
    borderRadius: "var(--control-radius, 6px)",
  });

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const measure = () => {
      const next: Partial<Record<LayerId, { x: number; y: number }>> = {};
      for (const l of LAYERS) {
        const el = l.id === "card" ? card : card.querySelector<HTMLElement>(`[data-slot="${l.id}"]`);
        if (el) next[l.id] = l.id === "card" ? { x: 0, y: 0 } : within(el, card);
      }
      setSpots(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const section = sectionRef.current;
    if (!scene || !section) return;
    const set = (e: number) => {
      scene.style.setProperty("--e", e.toFixed(4));
      scene.style.setProperty("--rx", `${(50 * e).toFixed(2)}deg`);
      scene.style.setProperty("--rz", `${(-32 * e).toFixed(2)}deg`);
    };
    if (!scrolled) {
      set(0.6);
      return;
    }
    if (!near) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      const e = 1 - smooth(0.25, 0.8, p);
      if (Math.abs(e - last) < 0.0005) return;
      last = e;
      set(e);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [near, scrolled]);

  return (
    <section ref={sectionRef} aria-labelledby="anatomy-title" className="relative border-b border-line md:h-[230svh]">
      <div className="mx-auto grid max-w-[88rem] items-center gap-12 px-4 py-20 md:sticky md:top-14 md:h-[calc(100svh-3.5rem)] md:grid-cols-[minmax(0,28rem)_1fr] md:px-10 md:py-0">
        <div>
          <h2
            id="anatomy-title"
            className="text-4xl leading-[1.02] font-semibold tracking-tight type-display text-balance md:text-5xl"
          >
            Built from parts you can replace.
          </h2>
          <p className="mt-5 max-w-[28rem] leading-relaxed text-muted-foreground text-pretty">
            A card is seven components, not one. Each part takes a{" "}
            <code className="font-mono text-foreground">className</code>, passes its props through and names itself with
            a <code className="font-mono text-foreground">data-slot</code>. Keep the header, swap the footer, put a
            chart where the content was.
          </p>
          <ol
            aria-label="The parts of the card"
            className="mt-7 overflow-x-auto rounded-(--card-radius) border border-line bg-muted/40 py-3 font-mono text-[12.5px] leading-[1.75]"
          >
            {LAYERS.map((l, i) => (
              <li key={l.id}>
                <button
                  type="button"
                  onPointerEnter={() => setActive(l.id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(l.id)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 text-left whitespace-pre text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none",
                    active === l.id && "bg-accent text-foreground",
                  )}
                >
                  <span>{"  ".repeat(l.indent) + l.line}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "ml-auto grid size-[18px] shrink-0 place-items-center rounded-full border font-sans text-[10px] tabular-nums",
                      active === l.id ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                    )}
                  >
                    {i + 1}
                  </span>
                </button>
                {CLOSE[l.id]?.map((c) => (
                  <div key={c} className="px-4 whitespace-pre text-muted-foreground/70" aria-hidden>
                    {"  ".repeat(c === "</Card>" ? 0 : 1) + c}
                  </div>
                ))}
              </li>
            ))}
          </ol>
        </div>

        <div
          ref={sceneRef}
          className="relative flex min-h-[420px] items-center justify-center"
          style={{ perspective: 1700, "--e": "1", "--rx": "50deg", "--rz": "-32deg" } as CSSProperties}
        >
          <div
            className="relative w-[min(25rem,76vw)] [transform-style:preserve-3d]"
            style={{ transform: "rotateX(var(--rx)) rotateZ(var(--rz))" }}
          >
            <Card ref={cardRef} className="relative [transform-style:preserve-3d]" style={layer("card", 0)}>
              <CardHeader style={layer("card-header", 1)}>
                <CardTitle style={layer("card-title", 1)}>Release 2.4</CardTitle>
                <CardDescription>Ships Thursday to 1,240 workspaces.</CardDescription>
                <CardAction style={layer("card-action", 2)}>
                  <Badge>Ready</Badge>
                </CardAction>
              </CardHeader>
              <CardContent style={layer("card-content", 1)} className="grid gap-2">
                <div className="flex justify-between text-sm">
                  <span>Checks</span>
                  <span className="text-muted-foreground tabular-nums">18 of 21</span>
                </div>
                <Progress value={86} aria-label="Checks passed" style={layer("progress", 1)} />
              </CardContent>
              <CardFooter style={layer("card-footer", 1)} className="gap-2">
                <Button style={layer("button", 1)}>Publish</Button>
                <Button variant="ghost">Preview</Button>
              </CardFooter>

              {LAYERS.map((l, i) => {
                const at = spots[l.id];
                if (!at) return null;
                return (
                  <span
                    key={l.id}
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute grid size-6 place-items-center rounded-full border text-[11px] font-medium tabular-nums shadow-sm transition-colors",
                      active === l.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line-strong bg-background text-foreground",
                    )}
                    style={{
                      left: at.x,
                      top: at.y,
                      transform: `translate(-50%, -50%) translateZ(calc(var(--e) * ${l.z * DEPTH}px + 2px))`,
                    }}
                  >
                    {i + 1}
                  </span>
                );
              })}
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
