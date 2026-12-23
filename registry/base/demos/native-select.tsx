import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";

export default function NativeSelectDemo() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel htmlFor="native-status">Status</FieldLabel>
      <NativeSelect id="native-status" defaultValue="todo" className="w-full" aria-describedby="native-status-hint">
        <NativeSelectOption value="todo">To do</NativeSelectOption>
        <NativeSelectOption value="doing">In progress</NativeSelectOption>
        <NativeSelectOption value="done">Done</NativeSelectOption>
      </NativeSelect>
      <FieldDescription id="native-status-hint">Uses the device picker on phones.</FieldDescription>
    </Field>
  );
}

export const variants = {
  States: () => (
    <div className="grid w-56 gap-3">
      <NativeSelect aria-label="Country" aria-invalid defaultValue="" className="w-full">
        <NativeSelectOption value="">Choose a country</NativeSelectOption>
        <NativeSelectOption value="pt">Portugal</NativeSelectOption>
      </NativeSelect>
      <NativeSelect aria-label="Language" disabled className="w-full">
        <NativeSelectOption>Set by your workspace</NativeSelectOption>
      </NativeSelect>
    </div>
  ),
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
