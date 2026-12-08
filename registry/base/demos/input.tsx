import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

export default function InputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Label htmlFor="input-email">Email</Label>
      <Input id="input-email" type="email" placeholder="you@example.com" />
    </div>
  );
}

export const variants = {
  Disabled: () => <Input disabled placeholder="Disabled" className="max-w-sm" />,
  Invalid: () => <Input aria-invalid defaultValue="not an email" className="max-w-sm" />,
  File: () => <Input type="file" className="max-w-sm" />,
};
