import { Label } from "@/registry/base/ui/label";
import { Switch } from "@/registry/base/ui/switch";

const SETTINGS = [
  { id: "sw-airplane", label: "Airplane mode", hint: "Turns off Wi-Fi, Bluetooth and cellular.", on: false },
  { id: "sw-sync", label: "Sync over Wi-Fi only", hint: "Large files wait until you are on a network.", on: true },
  { id: "sw-beta", label: "Beta features", hint: "Managed by your administrator.", on: true, disabled: true },
] as const;

export default function SwitchDemo() {
  return (
    <div className="grid w-full max-w-sm gap-5">
      {SETTINGS.map((s) => (
        <div key={s.id} className="flex items-start justify-between gap-4">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={s.id}>{s.label}</Label>
            <p id={`${s.id}-hint`} className="text-sm text-pretty text-muted-foreground">
              {s.hint}
            </p>
          </div>
          <Switch
            className="-mt-[3px]"
            id={s.id}
            defaultChecked={s.on}
            disabled={"disabled" in s}
            aria-describedby={`${s.id}-hint`}
          />
        </div>
      ))}
    </div>
  );
}
