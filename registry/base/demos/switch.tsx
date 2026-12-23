import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Switch } from "@/registry/base/ui/switch";

const SETTINGS = [
  { id: "sw-airplane", label: "Airplane mode", hint: "Turns off Wi-Fi, Bluetooth and cellular.", on: false },
  { id: "sw-sync", label: "Sync over Wi-Fi only", hint: "Large files wait until you are on a network.", on: true },
  { id: "sw-beta", label: "Beta features", hint: "Managed by your administrator.", on: true, disabled: true },
] as const;

export default function SwitchDemo() {
  return (
    <FieldGroup className="w-full max-w-sm gap-5">
      {SETTINGS.map((s) => {
        const disabled = "disabled" in s;
        return (
          <Field key={s.id} orientation="horizontal" data-disabled={disabled || undefined}>
            <FieldContent>
              <FieldLabel htmlFor={s.id}>{s.label}</FieldLabel>
              <FieldDescription id={`${s.id}-hint`}>{s.hint}</FieldDescription>
            </FieldContent>
            <Switch id={s.id} defaultChecked={s.on} disabled={disabled} aria-describedby={`${s.id}-hint`} />
          </Field>
        );
      })}
    </FieldGroup>
  );
}

export const variants = {
  "Before its label": () => (
    <div className="grid gap-5">
      <Field orientation="horizontal">
        <Switch id="sw-snap" defaultChecked />
        <FieldLabel htmlFor="sw-snap">Snap to grid</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Switch id="sw-rulers" />
        <FieldLabel htmlFor="sw-rulers">Rulers</FieldLabel>
      </Field>
    </div>
  ),
};
