import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

export default function LabelDemo() {
  return (
    <div className="grid w-full max-w-sm gap-5">
      <div className="grid gap-2">
        <Label htmlFor="label-name">
          Full name <span className="font-normal text-muted-foreground">(required)</span>
        </Label>
        <Input id="label-name" placeholder="Ada Lovelace" />
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="label-terms" />
        <Label htmlFor="label-terms">Accept terms and conditions</Label>
      </div>
    </div>
  );
}
