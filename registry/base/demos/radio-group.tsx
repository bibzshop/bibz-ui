import { Label } from "@/registry/base/ui/label";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";

const options = [
  { value: "default", label: "Default" },
  { value: "comfortable", label: "Comfortable" },
  { value: "compact", label: "Compact" },
];

export default function RadioGroupDemo() {
  return (
    <RadioGroup defaultValue="comfortable" aria-label="Density">
      {options.map((o) => (
        <div key={o.value} className="flex items-center gap-3">
          <RadioGroupItem value={o.value} id={`radio-${o.value}`} />
          <Label htmlFor={`radio-${o.value}`}>{o.label}</Label>
        </div>
      ))}
    </RadioGroup>
  );
}
