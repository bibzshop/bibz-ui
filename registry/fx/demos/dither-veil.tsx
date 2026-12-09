import { KeyRound, Shield } from "@/registry/core/lib/icons";
import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

const API_KEY = "bz_live_9f4e2a8c1d7b6034e8a9c5f1b2d47e6a";
const SIGNING_SECRET = "whsec_7a3c9e1f04d8b2a6c5e1f9d3a7b4c2e8";

export default function DitherVeilDemo() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <KeyRound className="size-3.5" />
          <span>Production API key · auto-locks after 8s</span>
        </div>
        <DitherVeil value={API_KEY} autoLockMs={8000}>
          {API_KEY}
        </DitherVeil>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Shield className="size-3.5" />
          <span>Webhook signing secret · hold to reveal</span>
        </div>
        <DitherVeil value={SIGNING_SECRET} mode="hold">
          <DitherVeilContent className="font-mono text-xs text-foreground">{SIGNING_SECRET}</DitherVeilContent>
          <div className="flex shrink-0 items-center gap-1 pr-0.5">
            <DitherVeilTrigger className="w-auto gap-1.5 px-2.5 text-xs font-medium">Hold</DitherVeilTrigger>
            <DitherVeilCopy />
          </div>
        </DitherVeil>
      </div>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Hold to reveal": () => (
    <div className="w-full max-w-md">
      <DitherVeil value={SIGNING_SECRET} mode="hold">
        {SIGNING_SECRET}
      </DitherVeil>
    </div>
  ),
  "Account balance": () => (
    <div className="w-full max-w-sm">
      <DitherVeil value="€142,890.40" autoLockMs={5000}>
        <div className="flex w-full items-center justify-between gap-3 px-1">
          <div className="min-w-0 flex-1">
            <div className="px-3 pt-1 text-[11px] uppercase tracking-wider text-muted-foreground">Treasury balance</div>
            <DitherVeilContent className="font-mono text-xl font-semibold tabular-nums text-foreground">
              €142,890.40
            </DitherVeilContent>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <DitherVeilTrigger />
            <DitherVeilCopy />
          </div>
        </div>
      </DitherVeil>
    </div>
  ),
  "Static matrix": () => (
    <div className="w-full max-w-md">
      <DitherVeil value={API_KEY} animated={false} cellSize={5} autoLockMs={0}>
        {API_KEY}
      </DitherVeil>
    </div>
  ),
};

export const props = [
  { name: "value", type: "string", description: "Sensitive value copied by DitherVeilCopy and shown in simple mode." },
  {
    name: "mode",
    type: '"toggle" | "hold"',
    default: '"toggle"',
    description: "Click to toggle visibility or hold pointer/key to peek.",
  },
  {
    name: "autoLockMs",
    type: "number",
    default: "8000",
    description: "Milliseconds before an unlocked secret automatically re-veils (0 disables).",
  },
  { name: "animated", type: "boolean", default: "true", description: "Subtle shimmer on the 8×8 Bayer dither field." },
  { name: "cellSize", type: "number", default: "4", description: "Dot pitch in CSS pixels." },
  { name: "revealed", type: "boolean", description: "Controlled revealed state." },
  { name: "defaultRevealed", type: "boolean", default: "false", description: "Initial uncontrolled revealed state." },
  { name: "onRevealedChange", type: "(revealed: boolean) => void", description: "Called when reveal state changes." },
];
