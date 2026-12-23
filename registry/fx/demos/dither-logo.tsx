import { DitherLogo } from "@/registry/fx/ui/dither-logo";

export default function DitherLogoDemo() {
  return (
    <div className="flex flex-col items-center gap-5">
      <DitherLogo text="BIBZ" pitch={11} />
      <DitherLogo text="READY 100%" pitch={3} />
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
