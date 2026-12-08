/**
 * One Lucide icon that follows the chosen set.
 *
 * Adapted from Maestro (`packages/ui/src/icons/swappable.tsx`): Lucide props
 * (size, color, strokeWidth, className…) are translated for the other sets.
 * A name the set has no equivalent for keeps its Lucide drawing.
 */
import type { LucideIcon, LucideProps } from "lucide-react";
import type { ElementType } from "react";
import { type IconAppearance, type IconStroke, useIconAppearance } from "./store";

const LUCIDE_STROKE = 2;
const STROKE_FACTOR: Record<IconStroke, number> = { light: 0.75, regular: 1, bold: 1.25 };

export function strokeWidthOf(requested: number | string | undefined, stroke: IconStroke): number {
  const base = Number(requested ?? LUCIDE_STROKE);
  return (Number.isFinite(base) ? base : LUCIDE_STROKE) * STROKE_FACTOR[stroke];
}

function phosphorWeight(appearance: IconAppearance): "light" | "regular" | "bold" | "duotone" {
  return appearance.duotone ? "duotone" : appearance.stroke;
}

export type IconProps = LucideProps;
export type IconComponent = LucideIcon;

export function swappable(name: string, Base: LucideIcon): IconComponent {
  function SwappableIcon(props: LucideProps) {
    const appearance = useIconAppearance();
    const Replacement: ElementType | undefined = appearance.icons?.[name];
    if (Replacement === undefined) {
      if (appearance.stroke === "regular") return <Base {...props} />;
      return <Base {...props} strokeWidth={strokeWidthOf(props.strokeWidth, appearance.stroke)} />;
    }
    const { size, strokeWidth, absoluteStrokeWidth: _absolute, color, ...rest } = props;
    const colorProp = color === undefined ? {} : { color };
    switch (appearance.set) {
      case "tabler":
        return (
          <Replacement
            {...rest}
            {...colorProp}
            size={size ?? 24}
            stroke={strokeWidthOf(strokeWidth, appearance.stroke)}
          />
        );
      case "phosphor":
        return <Replacement {...rest} {...colorProp} size={size ?? 24} weight={phosphorWeight(appearance)} />;
      case "hugeicons":
        return (
          <Replacement
            {...rest}
            {...colorProp}
            size={size ?? 24}
            strokeWidth={strokeWidthOf(strokeWidth, appearance.stroke)}
          />
        );
      default:
        // Remix: filled glyphs, no stroke to adjust.
        return <Replacement {...rest} {...colorProp} size={size ?? 24} />;
    }
  }
  SwappableIcon.displayName = name;
  return SwappableIcon as unknown as IconComponent;
}
