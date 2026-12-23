import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/registry/base/ui/select";
import { CircleCheck, CircleDashed, CircleDot, Eye, Lock, Pencil } from "@/registry/core/lib/icons";

export default function SelectDemo() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel htmlFor="select-region">Region</FieldLabel>
      <Select defaultValue="cdg">
        <SelectTrigger id="select-region" className="w-full" aria-describedby="select-region-hint">
          <SelectValue placeholder="Choose a region" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Europe</SelectLabel>
            <SelectItem value="cdg">Paris</SelectItem>
            <SelectItem value="fra">Frankfurt</SelectItem>
            <SelectItem value="arn">Stockholm</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Americas</SelectLabel>
            <SelectItem value="iad">Washington</SelectItem>
            <SelectItem value="gru">São Paulo</SelectItem>
            <SelectItem value="sfo" disabled>
              San Francisco, full
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <FieldDescription id="select-region-hint">Where your data is kept. It cannot move later.</FieldDescription>
    </Field>
  );
}

const STATUS = [
  { value: "todo", label: "To do", icon: <CircleDashed /> },
  { value: "doing", label: "In progress", icon: <CircleDot /> },
  { value: "done", label: "Done", icon: <CircleCheck /> },
];

const ACCESS = [
  { value: "view", label: "Can view", icon: <Eye /> },
  { value: "edit", label: "Can edit", icon: <Pencil /> },
  { value: "none", label: "No access", icon: <Lock /> },
];

const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

export const variants = {
  "With icons": () => (
    <div className="flex flex-wrap gap-3">
      {[
        { label: "Status", items: STATUS, value: "doing" },
        { label: "Access", items: ACCESS, value: "edit" },
      ].map((list) => (
        <Select key={list.label} defaultValue={list.value}>
          <SelectTrigger aria-label={list.label} className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {list.items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.icon}
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  ),
  "A long list": () => (
    <Select defaultValue="09:00">
      <SelectTrigger aria-label="Start time" className="w-32 tabular-nums">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {HOURS.map((hour) => (
          <SelectItem key={hour} value={hour} className="tabular-nums">
            {hour}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Select key={size}>
          <SelectTrigger size={size} className="w-32" aria-label={`Paper, ${size}`}>
            <SelectValue placeholder="Paper" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a4">A4</SelectItem>
            <SelectItem value="a3">A3</SelectItem>
            <SelectItem value="letter">Letter</SelectItem>
          </SelectContent>
        </Select>
      ))}
    </div>
  ),
  States: () => (
    <div className="grid w-full max-w-xs gap-6">
      <Field data-invalid>
        <FieldLabel htmlFor="select-owner">Owner</FieldLabel>
        <Select>
          <SelectTrigger id="select-owner" aria-invalid aria-describedby="select-owner-error" className="w-full">
            <SelectValue placeholder="Nobody yet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ada">Ada Lovelace</SelectItem>
            <SelectItem value="grace">Grace Hopper</SelectItem>
          </SelectContent>
        </Select>
        <FieldError id="select-owner-error">Every project needs an owner.</FieldError>
      </Field>
      <Field data-disabled>
        <FieldLabel htmlFor="select-plan">Plan</FieldLabel>
        <Select defaultValue="team" disabled>
          <SelectTrigger id="select-plan" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="team">Team, billed yearly</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  ),
};

export const props = [
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "On SelectTrigger." },
];
