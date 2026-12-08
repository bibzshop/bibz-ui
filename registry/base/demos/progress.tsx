import { Progress } from "@/registry/base/ui/progress";

export default function ProgressDemo() {
  return <Progress value={66} className="w-72" />;
}

export const props = [{ name: "value", type: "number", description: "From 0 to 100." }];
