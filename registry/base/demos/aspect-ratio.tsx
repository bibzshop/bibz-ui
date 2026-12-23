import { AspectRatio } from "@/registry/base/ui/aspect-ratio";

/** Inline pictures, so the demo needs no network. */
function scene(sky: [string, string], sun: string, hills: [string, string], x = 300) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="640" height="480" fill="url(#s)"/><circle cx="${x}" cy="210" r="46" fill="${sun}"/><path d="M0 330Q150 250 320 310T640 270V480H0Z" fill="${hills[0]}"/><path d="M0 390Q190 320 380 390T640 360V480H0Z" fill="${hills[1]}"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const DUSK = scene(["#3b3a6b", "#f3a683"], "#ffe3b8", ["#7a4a6d", "#3d2a4f"]);

function Frame({ ratio, caption }: { ratio: number; caption: string }) {
  return (
    <figure className="w-96 max-w-full space-y-2">
      <AspectRatio ratio={ratio}>
        <img
          src={DUSK}
          alt="Hills at dusk, the sun low in the sky"
          className="size-full rounded-(--card-radius) object-cover outline outline-1 -outline-offset-1 outline-foreground/10"
        />
      </AspectRatio>
      <figcaption className="text-xs text-muted-foreground text-pretty tabular-nums">{caption}</figcaption>
    </figure>
  );
}

export default function AspectRatioDemo() {
  return <Frame ratio={16 / 9} caption="16 / 9, cover image" />;
}

export const variants = {
  Square: () => <Frame ratio={1} caption="1 / 1, profile crop" />,
  Classic: () => <Frame ratio={4 / 3} caption="4 / 3, product photo" />,
  Cinema: () => <Frame ratio={21 / 9} caption="21 / 9, hero banner" />,
};

export const props = [{ name: "ratio", type: "number", default: "1", description: "Width over height." }];
