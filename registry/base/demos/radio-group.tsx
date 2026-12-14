import { Label } from "@/registry/base/ui/label";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";

const options = [
  { value: "default", label: "Default", hint: "Balanced spacing for most screens." },
  { value: "comfortable", label: "Comfortable", hint: "More air between rows." },
  { value: "compact", label: "Compact", hint: "Fit more on screen." },
];

export default function RadioGroupDemo() {
  return (
    <fieldset className="grid w-full max-w-sm gap-3">
      <legend className="mb-1 text-sm font-medium">Density</legend>
      <RadioGroup defaultValue="comfortable" aria-label="Density">
        {options.map((o) => (
          <div key={o.value} className="flex items-start gap-3">
            <RadioGroupItem
              value={o.value}
              id={`radio-${o.value}`}
              aria-describedby={`radio-${o.value}-hint`}
              className="mt-px"
            />
            <div className="grid gap-1.5">
              <Label htmlFor={`radio-${o.value}`}>{o.label}</Label>
              <p id={`radio-${o.value}-hint`} className="text-sm text-muted-foreground">
                {o.hint}
              </p>
            </div>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
}
