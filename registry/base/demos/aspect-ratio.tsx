import { DUNES } from "@/registry/base/demos/shared/photos";
import { AspectRatio } from "@/registry/base/ui/aspect-ratio";
import { Picture } from "@/registry/base/ui/picture";

function Frame({ ratio, caption }: { ratio: number; caption: string }) {
  return (
    <figure className="w-96 max-w-full space-y-2">
      <AspectRatio ratio={ratio}>
        <Picture
          src={DUNES}
          alt="Dunes at the end of the day, one side lit, one in shade"
          className="size-full"
          imageClassName="h-full"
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
