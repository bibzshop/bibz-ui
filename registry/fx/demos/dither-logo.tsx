import { DitherLogo } from "@/registry/fx/ui/dither-logo";

export default function DitherLogoDemo() {
  return (
    <div className="flex max-w-md flex-col items-center gap-4 text-center">
      <DitherLogo text="BIBZ UI" pitch={6} />
      <p className="text-pretty text-sm text-muted-foreground">
        A wordmark set in dots, shaded with the theme's own ink and accent.
      </p>
    </div>
  );
}

export const variants = {
  Small: () => <DitherLogo text="READY 100%" pitch={3} />,
  "No dither": () => <DitherLogo text="BIBZ" pitch={6} dither={false} />,
};

export const props = [
  {
    name: "text",
    type: "string",
    default: '"BIBZ"',
    description: "Capitals, digits, punctuation; accents are folded.",
  },
  { name: "pitch", type: "number", default: "3", description: "CSS px per dot." },
  { name: "dither", type: "boolean", default: "true", description: "Dithered fade or every dot full." },
  { name: "label", type: "string", default: "text", description: "Accessible name." },
];
