import { AspectRatio } from "@/registry/base/ui/aspect-ratio";

export default function AspectRatioDemo() {
  return (
    <div className="w-full max-w-80">
      <AspectRatio
        ratio={16 / 9}
        className="flex items-center justify-center rounded-(--card-radius) bg-muted text-sm text-muted-foreground"
      >
        16 / 9
      </AspectRatio>
    </div>
  );
}

export const props = [{ name: "ratio", type: "number", default: "1" }];
