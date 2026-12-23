import { DUNES, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { ThemeScope } from "@/registry/core/lib/theme-provider";
import { Tilt, TiltGlare } from "@/registry/motion/ui/tilt";

export default function TiltDemo() {
  return (
    <div className="p-6">
      <Tilt asChild max={14} scale={1.04} perspective={800}>
        <article className="relative w-72 rounded-(--card-radius) shadow-(--card-shadow) sm:w-80">
          <Picture src={STAIRS} alt="Concrete stairs in raking light" ratio="4 / 5" />
          <TiltGlare />
          {/* Off the surface: the closer to you, the more it moves. */}
          <ThemeScope
            theme={{ mode: "dark" }}
            className="absolute inset-0 flex flex-col justify-between rounded-[inherit] bg-transparent bg-linear-to-t from-background/85 via-background/10 via-55% to-background/45 p-6 transform-3d"
          >
            <p className="translate-z-10 text-sm">Until 12 January</p>
            <div className="translate-z-16">
              <h3 className="text-4xl text-balance type-display">An hour of sun</h3>
              <p className="mt-2 text-sm">Kolumba, room 13</p>
            </div>
          </ThemeScope>
        </article>
      </Tilt>
    </div>
  );
}

export const variants = {
  "A quiet one": () => (
    <Tilt max={5} scale={1.01} className="w-full max-w-md rounded-(--card-radius)">
      <Picture src={DUNES} alt="Dunes in the evening" ratio="16 / 9" />
    </Tilt>
  ),
};

export const props = [
  { name: "max", type: "number", default: "10", description: "Degrees at the edges." },
  { name: "scale", type: "number", default: "1.03", description: "Scale while hovered." },
  {
    name: "glare",
    type: "boolean",
    default: "true",
    description: "A white sheen following the pointer (`--tilt-glare`).",
  },
  { name: "perspective", type: "number", default: "900", description: "px." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Tilt the child; place `<TiltGlare />` inside it yourself.",
  },
];
