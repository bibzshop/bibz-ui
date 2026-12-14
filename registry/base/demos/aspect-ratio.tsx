import { AspectRatio } from "@/registry/base/ui/aspect-ratio";

function Frame({ ratio, label, caption }: { ratio: number; label: string; caption: string }) {
  return (
    <figure className="w-full max-w-96 space-y-2">
      <AspectRatio
        ratio={ratio}
        className="overflow-hidden rounded-(--card-radius) bg-linear-to-br from-primary/80 via-primary/40 to-accent"
      >
        <div className="flex size-full items-end justify-between p-3 text-xs font-medium text-primary-foreground tabular-nums">
          <span className="rounded-full bg-black/35 px-2 py-0.5">{label}</span>
        </div>
      </AspectRatio>
      <figcaption className="text-sm text-muted-foreground text-pretty">{caption}</figcaption>
    </figure>
  );
}

export default function AspectRatioDemo() {
  return <Frame ratio={16 / 9} label="16 / 9" caption="Cover image: Lisbon rooftops at dusk." />;
}

export const variants = {
  Square: () => <Frame ratio={1} label="1 / 1" caption="Avatar crop for the speaker profile." />,
  Classic: () => <Frame ratio={4 / 3} label="4 / 3" caption="Product photo, studio lighting." />,
  Cinema: () => <Frame ratio={21 / 9} label="21 / 9" caption="Hero banner for the spring campaign." />,
};

export const props = [{ name: "ratio", type: "number", default: "1" }];
