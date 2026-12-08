import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";

export default function NativeSelectDemo() {
  return (
    <NativeSelect aria-label="Status" defaultValue="todo" className="w-48">
      <NativeSelectOption value="todo">To do</NativeSelectOption>
      <NativeSelectOption value="doing">In progress</NativeSelectOption>
      <NativeSelectOption value="done">Done</NativeSelectOption>
    </NativeSelect>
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

export const props = [{ name: "size", type: '"default" | "sm"', default: '"default"' }];
