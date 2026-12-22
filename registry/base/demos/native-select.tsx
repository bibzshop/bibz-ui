import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";

export default function NativeSelectDemo() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Label htmlFor="native-status">Status</Label>
      <NativeSelect id="native-status" defaultValue="todo" className="w-full" aria-describedby="native-status-hint">
        <NativeSelectOption value="todo">To do</NativeSelectOption>
        <NativeSelectOption value="doing">In progress</NativeSelectOption>
        <NativeSelectOption value="done">Done</NativeSelectOption>
      </NativeSelect>
      <p id="native-status-hint" className="text-sm text-muted-foreground">
        Uses the device picker on phones.
      </p>
    </div>
  );
}

export const variants = {
  Groups: () => (
    <NativeSelect aria-label="Department" size="sm" className="w-56">
      <NativeSelectOptGroup label="Engineering">
        <NativeSelectOption value="front">Frontend</NativeSelectOption>
        <NativeSelectOption value="back">Backend</NativeSelectOption>
      </NativeSelectOptGroup>
      <NativeSelectOptGroup label="Design">
        <NativeSelectOption value="ui">UI</NativeSelectOption>
        <NativeSelectOption value="ux">UX</NativeSelectOption>
      </NativeSelectOptGroup>
    </NativeSelect>
  ),
};

export const props = [{ name: "size", type: '"sm" | "default" | "lg"', default: '"default"' }];
