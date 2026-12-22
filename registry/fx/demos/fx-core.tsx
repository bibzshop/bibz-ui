import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { EFFECT_MASKS, type EffectShape } from "@/registry/fx/lib/fx-core/shapes";

/** The seven masks every effect shares, on a plain accent dot screen. */
export default function FxCoreDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
      {(Object.keys(EFFECT_MASKS) as EffectShape[]).map((shape) => (
        <div
          key={shape}
          className="relative h-24 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised"
        >
          <FxLayer
            shape={shape}
            opacity={0.9}
            style={{
              backgroundImage: "radial-gradient(circle at center, var(--primary) 0 34%, transparent 38%)",
              backgroundSize: "5px 5px",
            }}
          />
          <span className="absolute top-2 left-2 rounded-(--card-radius) border border-line bg-surface-raised px-1.5 py-0.5 font-mono text-xs">
            {shape}
          </span>
        </div>
      ))}
    </div>
  );
}

export const layout = "padded";
