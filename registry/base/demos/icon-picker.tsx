import * as React from "react";

import {
  IconPicker,
  IconPickerColors,
  IconPickerGrid,
  IconPickerIcon,
  IconPickerSearch,
  type IconPickerValue,
} from "@/registry/base/ui/icon-picker";
import { Popover } from "@/registry/base/ui/popover";

export default function IconPickerDemo() {
  const [value, setValue] = React.useState<IconPickerValue>({ icon: "rocket", color: "oklch(0.66 0.16 250)" });
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div ref={stage} className="flex h-[27rem] w-full items-start justify-center">
      <div className="grid w-full max-w-sm gap-2">
        <span className="text-sm leading-none font-medium">Project icon</span>
        <div className="flex items-center gap-3">
          <IconPicker open={open} onOpenChange={setOpen} value={value} onValueChange={setValue} />
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <IconPickerIcon icon={value.icon} color={value.color} />
            <span className="truncate">Launch plan</span>
          </span>
        </div>
        <p className="text-sm text-muted-foreground">Shown next to the project in the sidebar.</p>
      </div>
    </div>
  );
}

export const variants = {
  "Inline, no colours": () => {
    const [value, setValue] = React.useState<IconPickerValue>({ icon: "coffee", color: null });
    return (
      <div className="grid w-72 gap-2.5 rounded-(--card-radius) border border-line p-3">
        <IconPicker value={value} onValueChange={setValue} colors={[]} closeOnPick={false}>
          <IconPickerSearch />
          <IconPickerGrid className="max-h-48" />
        </IconPicker>
      </div>
    );
  },
  "Colours only": () => (
    <div className="w-64">
      <IconPicker defaultValue={{ icon: "star", color: null }}>
        <Popover>
          <IconPickerColors />
        </Popover>
      </IconPicker>
    </div>
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "{ icon: string | null; color: string | null }" },
  { name: "icons", type: "{ name, items: { id, icon, keywords? }[] }[]", default: "ICON_PICKER_CATEGORIES" },
  { name: "colors", type: "string[]", description: "Hex or oklch() swatches; [] hides the row." },
  { name: "columns", type: "number", default: "7" },
  {
    name: "closeOnPick",
    type: "boolean",
    default: "true",
    description: "An icon closes the popover; a colour does not.",
  },
  { name: "open / onOpenChange", type: "boolean / (open) => void" },
  { name: "labels", type: "Partial<IconPickerLabels>" },
  { name: "<IconPickerIcon icon color />", type: "component", description: "Renders a stored value." },
];
