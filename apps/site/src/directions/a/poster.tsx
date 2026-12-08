/**
 * The vault without WebGL: the first aisle drawn in CSS perspective with real
 * Bibz surfaces, so it wears the active style too. Shown while the scene
 * loads, and instead of it when WebGL is unavailable.
 */
import { cn } from "@/registry/core/lib/utils";
import type { Aisle } from "./vault-layout";

export function Poster({ aisle, className }: { aisle: Aisle | undefined; className?: string }) {
  const items = aisle?.items.slice(0, 12) ?? [];
  const walls = [items.slice(0, 6), items.slice(6, 12)];
  return (
    <div aria-hidden className={cn("absolute inset-0 overflow-hidden bg-background [perspective:900px]", className)}>
      <div className="absolute inset-0 [transform-style:preserve-3d]">
        {walls.map((wall, side) => (
          <div
            key={side}
            className={cn(
              "absolute top-1/2 grid w-[56vw] grid-cols-3 gap-4 [transform-style:preserve-3d]",
              side === 0
                ? "left-0 origin-left [transform:translate3d(6vw,-50%,0)_rotateY(64deg)]"
                : "right-0 origin-right [transform:translate3d(-6vw,-50%,0)_rotateY(-64deg)]",
            )}
          >
            {wall.map((e) => (
              <div
                key={e.name}
                className="aspect-[1.6] rounded-(--card-radius) border border-line bg-card p-4 surface-card shadow-(--card-shadow)"
              >
                <div className="text-xs text-muted-foreground">@bibz/{e.name}</div>
                <div className="mt-1 text-lg font-semibold type-display">{e.title ?? e.name}</div>
              </div>
            ))}
          </div>
        ))}
        {aisle && (
          <div className="absolute top-[16%] left-[64%] w-56 rounded-(--card-radius) border border-line bg-card p-5 surface-card shadow-(--card-shadow)">
            <div className="text-2xl font-semibold type-display">{aisle.name}</div>
            <div className="mt-6 text-sm text-muted-foreground">{aisle.items.length} components</div>
          </div>
        )}
      </div>
    </div>
  );
}
