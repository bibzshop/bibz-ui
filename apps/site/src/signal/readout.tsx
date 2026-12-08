import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { useFieldRegime } from "./field";
import { lookOf, REGIMES } from "./looks";

/** The instrument in the top bar: what the field is doing right now. */
export function Readout({ className }: { className?: string }) {
  const { theme } = useTheme();
  const regime = useFieldRegime();
  return (
    <p className={cn("min-w-0 truncate text-muted-foreground", className)}>
      field <span className="text-foreground">{REGIMES[regime] ?? REGIMES[0]}</span>
      <span className="px-2 text-line-strong">/</span>
      marks <span className="text-foreground">{lookOf(theme.skin).marks}</span>
    </p>
  );
}
