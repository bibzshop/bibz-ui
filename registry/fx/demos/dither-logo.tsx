import { DitherLogo } from "@/registry/fx/ui/dither-logo";

export default function DitherLogoDemo() {
  return (
    <div className="flex flex-col items-center gap-10">
      <DitherLogo text="NORD" pitch={18} />
      <p className="text-muted-foreground">Sound for small rooms, since 1974</p>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "In a header": () => <DitherLogo text="READY 100%" pitch={3} />,
  "Every dot full": () => <DitherLogo text="BIBZ" pitch={8} dither={false} />,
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
