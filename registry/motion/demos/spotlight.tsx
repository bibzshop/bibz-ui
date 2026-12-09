import { Spotlight } from "@/registry/motion/ui/spotlight";

const cards = [
  { title: "Fast", text: "Transforms and opacity only." },
  { title: "Themed", text: "The light is the accent of the active palette." },
  { title: "Accessible", text: "Decoration only, never information." },
];

export default function SpotlightDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <Spotlight key={c.title} className="rounded-(--card-radius) border border-line bg-surface-raised p-6">
          <h3 className="font-semibold text-foreground">{c.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
        </Spotlight>
      ))}
    </div>
  );
}

export const variants = {
  "Large, no border": () => (
    <Spotlight
      size={500}
      intensity={0.35}
      border={false}
      className="grid h-56 w-full max-w-xl place-items-center rounded-(--card-radius) bg-muted"
    >
      <span className="text-2xl font-semibold text-foreground">Hover me</span>
    </Spotlight>
  ),
};

export const props = [
  { name: "size", type: "number", default: "280", description: "px, the light's radius." },
  { name: "intensity", type: "number", default: "0.22", description: "Strength of the accent light, 0–1." },
  { name: "border", type: "boolean", default: "true", description: "Light the edge where the pointer passes." },
  { name: "asChild", type: "boolean", default: "false" },
];
