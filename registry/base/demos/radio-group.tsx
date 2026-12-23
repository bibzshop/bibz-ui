import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/registry/base/ui/field";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";

const options = [
  { value: "comfortable", label: "Comfortable", hint: "Air between rows, for reading." },
  { value: "default", label: "Balanced", hint: "What most screens need." },
  { value: "compact", label: "Compact", hint: "Twice as many rows, for scanning." },
];

export default function RadioGroupDemo() {
  return (
    <FieldSet className="w-full max-w-sm">
      <FieldLegend variant="label">Density</FieldLegend>
      <RadioGroup defaultValue="default" aria-label="Density" className="gap-4">
        {options.map((o) => (
          <Field key={o.value} orientation="horizontal">
            <RadioGroupItem value={o.value} id={`radio-${o.value}`} aria-describedby={`radio-${o.value}-hint`} />
            <FieldContent>
              <FieldLabel htmlFor={`radio-${o.value}`}>{o.label}</FieldLabel>
              <FieldDescription id={`radio-${o.value}-hint`}>{o.hint}</FieldDescription>
            </FieldContent>
          </Field>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

export const variants = {
  "In a row": () => (
    <FieldSet>
      <FieldLegend variant="label">Currency</FieldLegend>
      <RadioGroup defaultValue="eur" aria-label="Currency" className="flex flex-wrap gap-x-6 gap-y-3">
        {["EUR", "USD", "GBP"].map((code) => (
          <Field key={code} orientation="horizontal" className="w-auto">
            <RadioGroupItem value={code.toLowerCase()} id={`radio-${code}`} />
            <FieldLabel htmlFor={`radio-${code}`} className="font-normal">
              {code}
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </FieldSet>
  ),
  States: () => (
    <div className="grid w-full max-w-sm gap-6">
      <FieldSet>
        <FieldLegend variant="label">Seat</FieldLegend>
        <RadioGroup aria-label="Seat" aria-describedby="radio-seat-error" className="gap-3">
          {["Window", "Aisle"].map((seat) => (
            <Field key={seat} orientation="horizontal">
              <RadioGroupItem value={seat} id={`radio-${seat}`} aria-invalid />
              <FieldLabel htmlFor={`radio-${seat}`} className="font-normal">
                {seat}
              </FieldLabel>
            </Field>
          ))}
        </RadioGroup>
        <FieldError id="radio-seat-error">Choose a seat to go on.</FieldError>
      </FieldSet>
      <RadioGroup defaultValue="paper" disabled aria-label="Ticket" className="gap-3">
        {[
          ["paper", "Paper ticket"],
          ["phone", "On the phone"],
        ].map(([value = "", label]) => (
          <Field key={value} orientation="horizontal" data-disabled>
            <RadioGroupItem value={value} id={`radio-${value}`} />
            <FieldLabel htmlFor={`radio-${value}`} className="font-normal">
              {label}
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </div>
  ),
};
