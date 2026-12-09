import { Slider } from "@/registry/base/ui/slider";

export default function SliderDemo() {
  return <Slider defaultValue={[50]} max={100} step={1} className="w-72" aria-label="Volume" />;
}

export const variants = {
  Range: () => <Slider defaultValue={[25, 75]} max={100} step={5} className="w-72" aria-label="Price range" />,
};
