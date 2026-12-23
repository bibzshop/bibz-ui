import { EFFECT_MASKS, type EffectShape } from "@/registry/fx/lib/fx-core/shapes";
import { Dither } from "@/registry/fx/ui/dither";

/** The seven masks every effect shares: where in its box it may show. */
export default function FxCoreDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
      {(Object.keys(EFFECT_MASKS) as EffectShape[]).map((shape) => (
        <figure key={shape} className="min-w-0">
          <div className="relative h-28 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised">
            <Dither shape={shape} mode="dot" cellSize={5} opacity={1} field="waves" />
          </div>
          <figcaption className="mt-2 text-sm text-muted-foreground">{shape}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export const layout = "padded";
