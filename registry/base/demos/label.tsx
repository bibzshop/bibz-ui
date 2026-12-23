import { Checkbox } from "@/registry/base/ui/checkbox";
import { Field, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

export default function LabelDemo() {
  return (
    <div className="grid w-full max-w-sm gap-5">
      <div className="grid gap-2">
        <Label htmlFor="label-name">Name on the invoice</Label>
        <Input id="label-name" placeholder="Atelier Lumen" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="label-vat" className="justify-between">
          VAT number <span className="font-normal text-muted-foreground">Optional</span>
        </Label>
        <Input id="label-vat" placeholder="PT 509 442 013" />
      </div>
      <Field orientation="horizontal">
        <Checkbox id="label-terms" />
        <FieldLabel htmlFor="label-terms">Send a copy to my accountant</FieldLabel>
      </Field>
    </div>
  );
}
